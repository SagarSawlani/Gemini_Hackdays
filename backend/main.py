import sys
import os
from dotenv import load_dotenv

# Load/Verify env vars
load_dotenv(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env"))

# Add the parent directory to sys.path to allow imports from ai_backend
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, WebSocket, Body
from fastapi.middleware.cors import CORSMiddleware
from stt import router as stt_router
from tts import router as tts_router
from ai_backend.speech_chat import router as speech_chat_router
from ai_backend.rag import router as rag_router

app = FastAPI(title="MIRAGE Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # for hackathon; restrict in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(stt_router)
app.include_router(tts_router)
app.include_router(speech_chat_router)
app.include_router(rag_router)
  

from fastapi.responses import StreamingResponse
from ai_backend.facing_screen import VideoCamera

# Global camera instance
try:
    camera = VideoCamera()
except Exception as e:
    print(f"Warning: Could not initialize camera: {e}")
    camera = None

def gen(camera):
    import time
    while True:
        if camera:
            frame = camera.get_frame()
            if frame:
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n\r\n')
                time.sleep(0.04) # Limit stream to ~25 FPS
            else:
                 # Should not happen as get_frame initializes a placeholder
                 time.sleep(0.1)
        else:
             error_frame = VideoCamera.get_empty_frame("No Camera Found")
             yield (b'--frame\r\n'
                    b'Content-Type: image/jpeg\r\n\r\n' + error_frame + b'\r\n\r\n')
             time.sleep(1)

@app.get("/video_feed")
def video_feed():
    return StreamingResponse(gen(camera), media_type="multipart/x-mixed-replace; boundary=frame")

@app.get("/attention_status")
def attention_status():
    if not camera:
        return {"status": "NO_FACE"}
    return {"status": camera.get_status()}

@app.get("/")
def root():
    return {"status": "ok"}