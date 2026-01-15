
# from dotenv import load_dotenv
# from elevenlabs.client import ElevenLabs
# from elevenlabs.play import play
# import os
# key = os.getenv("ELEVENLABS_API_KEY")
# print("KEY:", key)

# BASE_DIR = os.path.dirname(os.path.dirname(__file__))   # hacksync2026/
# load_dotenv(os.path.join(BASE_DIR, ".env"))

# elevenlabs = ElevenLabs(
#   api_key=os.getenv("ELEVENLABS_API_KEY"),
# )

# audio = elevenlabs.text_to_speech.convert(
#     text="Yes, We're going to win this Hackathon",
#     voice_id="JBFqnCBsd6RMkjVDRZzb",
#     model_id="eleven_multilingual_v2",
#     output_format="mp3_44100_128",
# )

# print(type(audio))

# play(audio)

from fastapi import APIRouter
from pydantic import BaseModel
from fastapi.responses import Response
import os
from elevenlabs.client import ElevenLabs

router = APIRouter()

elevenlabs = ElevenLabs(api_key=os.getenv("ELEVENLABS_API_KEY"))

class TTSInput(BaseModel):
    text: str
    voice_id: str = "JBFqnCBsd6RMkjVDRZzb"
    model_id: str = "eleven_multilingual_v2"


@router.post("/tts")
def tts(input: TTSInput):
    audio = elevenlabs.text_to_speech.convert(
        text=input.text,
        voice_id=input.voice_id,
        model_id=input.model_id,
        output_format="mp3_44100_128"
    )

    # audio is bytes-like iterable; convert to bytes
    audio_bytes = b"".join(audio)
    return Response(content=audio_bytes, media_type="audio/mpeg")

def tts_bytes(text, voice_id,model_id):
    audio = elevenlabs.text_to_speech.convert(
        text=text,
        voice_id=voice_id,
        model_id=model_id,
        output_format="mp3_44100_128"
    )

    # audio is bytes-like iterable; convert to bytes
    audio_bytes = b"".join(audio)
    return audio_bytes