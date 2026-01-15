import asyncio
from fastapi import WebSocket, APIRouter, UploadFile, File
import numpy as np
from faster_whisper import WhisperModel

router = APIRouter()

SAMPLE_RATE = 16000
BUFFER_SECONDS = 2.0  # run whisper every 2s
MIN_SAMPLES = int(SAMPLE_RATE * BUFFER_SECONDS)

# ✅ CPU friendly model
# tiny  = fastest
# base  = good balance
# small = better but slower
model = WhisperModel("base", device="cpu", compute_type="int8")


def transcribe_float32(audio: np.ndarray) -> str:
    """
    audio: float32 mono [-1,1] at 16kHz
    returns transcript text
    """
    segments, info = model.transcribe(audio, language="en")
    return "".join([s.text for s in segments]).strip()


@router.websocket("/stt-stream")
async def stt_stream(ws: WebSocket):
    await ws.accept()

    # We'll store audio as float32 in a python list then convert to np array
    audio_samples = []
    last_text = ""

    from starlette.websockets import WebSocketDisconnect
    try:
        while True:
            # frontend sends raw PCM16
            pcm_bytes = await ws.receive_bytes()

            # bytes -> int16 -> float32
            pcm = np.frombuffer(pcm_bytes, dtype=np.int16).astype(np.float32) / 32768.0
            audio_samples.extend(pcm.tolist())

            # whenever buffer gets >= 2 sec, transcribe
            if len(audio_samples) >= MIN_SAMPLES:
                audio_np = np.array(audio_samples, dtype=np.float32)

                # run whisper in background thread so websocket stays responsive
                text = await asyncio.to_thread(transcribe_float32, audio_np)
                print(text)

                if text and text != last_text:
                    last_text = text
                    try:
                        await ws.send_json({"text": text, "is_final": False})
                    except WebSocketDisconnect:
                        print("WebSocket disconnected during send (partial)")
                        break

                # keep last 0.5 sec overlap (prevents cutting words)
                keep = int(SAMPLE_RATE * 0.5)
                audio_samples = audio_samples[-keep:]

    except WebSocketDisconnect:
        print("WebSocket disconnected")
    except Exception as e:
        print(f"Error in stt_stream: {e}")
    finally:
        # connection closed: final transcript
        if audio_samples:
            audio_np = np.array(audio_samples, dtype=np.float32)
            final_text = await asyncio.to_thread(transcribe_float32, audio_np)
            try:
                await ws.send_json({"text": final_text, "is_final": True})
            except Exception:
                pass
        try:
            await ws.close()
        except Exception:
            pass
