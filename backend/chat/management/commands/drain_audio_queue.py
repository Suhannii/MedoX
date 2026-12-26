import time
from django.core.management.base import BaseCommand
from audio_queue import drain_audio_queue, has_network
from views import generate_sbar_from_note, transcribe_audio


class Command(BaseCommand):
    help = "Drain pending QueuedAudio recordings FIFO once network is available"

    def add_arguments(self, parser):
        parser.add_argument("--loop", action="store_true")
        parser.add_argument("--interval", type=int, default=15)

    def handle(self, *args, **options):
        while True:
            if has_network():
                result = drain_audio_queue(transcribe_fn=transcribe_audio, sbar_fn=generate_sbar_from_note)
                self.stdout.write(f"Drained: {result}")
            if not options["loop"]:
                break
            time.sleep(options["interval"])
