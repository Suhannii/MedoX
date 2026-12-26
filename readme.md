# MedoX 🩺

**Offline-resilient AI voice scribe and epidemic tracker for rural healthcare**

Built for the GNEC Hackathon · UN SDG 3: Good Health and Well-being (Target 3.c)

## The problem

Auxiliary Nurse Midwives (ANMs) serving rural communities lose patient time to manual, repetitive paper registers. Many digital tools assume a keyboard, a stable connection and English.

## What MedoX does

A nurse speaks about a patient. MedoX turns the recording into a structured record and updates the connected registers.

- **Voice Scribe:** speech to a structured SBAR record (name, vitals, symptoms, diagnosis, plan, follow-up).
- **Offline queue:** data is kept locally until it can be sent. The backend saves audio on disk and processes it first-in, first-out when internet returns.
- **Automatic sync:** patient register in Google Sheets and follow-ups in Google Calendar.
- **AI assistant:** streaming clinical Q&A and image analysis.
- **Records and dashboard:** patient history, with a district view in Looker Studio.
- **Tasks and inventory:** follow-up list and PHC medicine stock.

## Screenshots

![Home, Voice Scribe and AI assistant](./SS/home.jpg)
![Patient records](./SS/records.jpg)
![Tasks and inventory](./SS/tasks.jpg)

## Architecture

```mermaid
flowchart TD
    A[Mobile app] -->|POST /audio/| B[Audio queue<br>audio_queue.db]
    B -->|when online| C[Faster-Whisper large-v3]
    C --> D[Gemini 2.5 Flash<br>SBAR JSON]
    D --> E[(db.sqlite3)]
    D --> F[Google Sheets]
    D --> G[Google Calendar]
    F --> H[Looker Studio]
    A -->|POST /med/| I[Chat and image analysis<br>Gemini 2.5 Flash]
```

| Endpoint | Purpose |
|---|---|
| `POST /audio/` | Save and queue a recording (`202 Accepted` when offline) |
| `POST /med/` | Streaming chat and image analysis |
| `GET, POST /inventory/` | Stock sync with Google Sheets |
| `GET, POST /tasks/` | Task sync with Google Calendar |
| `GET /records/` | SBAR history |

## Tech stack

- **App:** React Native (Expo)
- **Backend:** Django, Python 3.13, SQLite
- **Speech-to-text:** faster-whisper large-v3 (CUDA, float16, VAD, automatic language detection)
- **AI:** Gemini 2.5 Flash; MedGemma 27b via [featherless.ai](https://featherless.ai) as a drop-in model option
- **Integrations:** Google Sheets, Google Calendar, Looker Studio

## Getting started

Requires Windows with an NVIDIA GPU (CUDA 12), Python 3.13 and Node.js.

### Backend

```bash
git clone https://github.com/Suhannii/MedoX.git
cd MedoX
python -m venv env
env\Scripts\activate
pip install -r requirements.txt
python -m pip install nvidia-cublas-cu12 nvidia-cudnn-cu12
```

Create `.env` in the backend root:

```
GEMINI=your_gemini_api_key
FEATHERLESS=your_featherless_api_key
HF_HUB_DISABLE_SYMLINKS_WARNING=1
```

Place your Google service account credentials where `services.py` expects them, then run:

```bash
cd backend
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

MedoX registers the NVIDIA DLL paths automatically on Windows.

### App

Find your PC's IPv4 address with `ipconfig` and set it in the frontend:

```js
const API_BASE = "http://<YOUR_IPV4_ADDRESS>:8000/audio/";
```

To test across networks, run `cloudflared tunnel --url http://localhost:8000` or `ngrok http 8000`.

## Keep out of Git

```
env/
.env
*.sqlite3
audio_queue.db
audio_files/
__pycache__/
*service_account*.json
```

## Disclaimer

MedoX is a hackathon prototype. A qualified health worker must check every AI-generated record and suggestion before acting on it.