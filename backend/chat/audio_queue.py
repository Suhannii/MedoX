import socket
import sqlite3
import uuid
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

from .models import SBARReport
from .services import append_to_google_sheet, schedule_follow_up

DB_PATH = Path("/var/lib/medox/audio_queue.db")
AUDIO_DIR = Path("/var/lib/medox/audio_files")
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH.parent.mkdir(parents=True, exist_ok=True)


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("""
        CREATE TABLE IF NOT EXISTS audio_queue (
            id TEXT PRIMARY KEY,
            file_path TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',  -- pending | processing | done | failed
            attempts INTEGER NOT NULL DEFAULT 0,
            last_error TEXT NOT NULL DEFAULT '',
            sbar_report_id INTEGER,
            created_at TEXT NOT NULL,
            processed_at TEXT
        )
    """)
    return conn


def has_network(host: str = "generativelanguage.googleapis.com", port: int = 443, timeout: float = 3.0) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def enqueue_audio(uploaded_file) -> str:
    job_id = uuid.uuid4().hex
    dest = AUDIO_DIR / f"{job_id}.wav"
    with open(dest, "wb") as f:
        for chunk in uploaded_file.chunks():
            f.write(chunk)

    now_iso = datetime.now(timezone.utc).isoformat()
    with closing(get_conn()) as conn:
        with conn:
            conn.execute(
                "INSERT INTO audio_queue (id, file_path, created_at) VALUES (?, ?, ?)",
                (job_id, str(dest), now_iso),
            )
    return job_id


def claim_next() -> dict | None:
    with closing(get_conn()) as conn:
        conn.execute("BEGIN IMMEDIATE")
        try:
            row = conn.execute(
                "SELECT * FROM audio_queue WHERE status = 'pending' ORDER BY created_at ASC LIMIT 1"
            ).fetchone()
            if not row:
                conn.commit()
                return None
            conn.execute(
                "UPDATE audio_queue SET status = 'processing', attempts = attempts + 1 WHERE id = ?",
                (row["id"],),
            )
            conn.commit()
            return dict(row)
        except Exception:
            conn.rollback()
            raise


def mark_status(job_id: str, status: str, error: str = "", sbar_report_id: int | None = None) -> None:
    processed_at = datetime.now(timezone.utc).isoformat() if status == "done" else None
    with closing(get_conn()) as conn:
        with conn:
            conn.execute(
                """
                UPDATE audio_queue
                SET status = ?, last_error = ?, sbar_report_id = COALESCE(?, sbar_report_id), processed_at = ?
                WHERE id = ?
                """,
                (status, error, sbar_report_id, processed_at, job_id),
            )


def process_queued_audio(job: dict, transcribe_fn, sbar_fn) -> tuple[bool, SBARReport | None]:
    job_id = job["id"]
    file_path = job["file_path"]

    if not has_network():
        mark_status(job_id, "pending", "Offline: waiting for network")
        return False, None

    with open(file_path, "rb") as audio_fp:
        transcript = transcribe_fn(audio_fp)

    if not transcript:
        mark_status(job_id, "failed", "Empty transcription")
        return False, None

    reply_json = sbar_fn(transcript)
    if not reply_json:
        mark_status(job_id, "pending", "SBAR generation returned None; retrying later")
        return False, None

    patient_name = reply_json.get("patient_name", "Unknown")
    diagnosis = reply_json.get("diagnosis", "N/A")
    report = SBARReport.objects.create(
        transcription=transcript,
        ai_response=reply_json,
        patient_name=patient_name,
    )

    vitals = str(reply_json.get("vitals", "N/A"))
    symptoms_raw = reply_json.get("symptoms", [])
    symptoms = ", ".join(symptoms_raw) if isinstance(symptoms_raw, list) else str(symptoms_raw or "N/A")
    plan = reply_json.get("plan", "N/A")
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    try:
        append_to_google_sheet([now_str, patient_name, vitals, symptoms, diagnosis, plan])
    except Exception as e:
        print(f"Failed to append to sheets: {e}")

    try:
        follow_up_days = int(reply_json.get("follow_up_days", 0))
        if follow_up_days > 0:
            schedule_follow_up(patient_name, diagnosis, follow_up_days)
    except Exception as e:
        print(f"Failed to schedule calendar event: {e}")

    mark_status(job_id, "done", "", sbar_report_id=report.id)
    return True, report


def drain_audio_queue(transcribe_fn, sbar_fn, max_attempts: int = 5) -> dict:
    processed = 0
    deferred = 0

    while has_network():
        job = claim_next()
        if not job:
            break
        if job["attempts"] >= max_attempts:
            mark_status(job["id"], "failed", "Max retry attempts exceeded")
            continue

        ok, _ = process_queued_audio(job, transcribe_fn, sbar_fn)
        if ok:
            processed += 1
        else:
            deferred += 1
            break

    return {"processed": processed, "deferred": deferred}
