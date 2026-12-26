from django.db import models
from django.utils import timezone

class MedicalRecord(models.Model):
    created_at = models.DateTimeField(default=timezone.now)
    raw_input = models.TextField()
    ai_response = models.JSONField(default=dict) 
    patient_summary = models.TextField(blank=True, null=True)
    chief_complaint = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"SOAP Note - {self.created_at.strftime('%Y-%m-%d %H:%M')}"

class SBARReport(models.Model):
    created_at = models.DateTimeField(default=timezone.now)
    transcription = models.TextField()
    ai_response = models.JSONField(default=dict)
    patient_name = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return f"SBAR - {self.patient_name or 'Unknown'} - {self.created_at.strftime('%Y-%m-%d')}"

class QueuedAudio(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        DONE = "done", "Done"
        FAILED = "failed", "Failed"

    audio_file = models.FileField(upload_to="audio_queue/")
    status = models.CharField(
        max_length=16, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    attempts = models.PositiveIntegerField(default=0)
    last_error = models.TextField(blank=True, default="")
    sbar_report = models.ForeignKey(
        "SBARReport", null=True, blank=True, on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]
