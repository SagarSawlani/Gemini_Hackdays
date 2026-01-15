
from dotenv import load_dotenv
from elevenlabs.client import ElevenLabs
from elevenlabs.play import play
import os
key = os.getenv("ELEVENLABS_API_KEY")
print("KEY:", key)

BASE_DIR = os.path.dirname(os.path.dirname(__file__))   # hacksync2026/
load_dotenv(os.path.join(BASE_DIR, ".env"))

elevenlabs = ElevenLabs(
  api_key=os.getenv("ELEVENLABS_API_KEY"),
)

audio = elevenlabs.text_to_speech.convert(
    text="Yes, We're going to win this Hackathon",
    voice_id="JBFqnCBsd6RMkjVDRZzb",
    model_id="eleven_multilingual_v2",
    output_format="mp3_44100_128",
)

print(type(audio))

play(audio)

