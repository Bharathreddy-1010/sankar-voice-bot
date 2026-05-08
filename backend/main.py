from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from gtts import gTTS
from pydub import AudioSegment
from groq import Groq
from dotenv import load_dotenv
import os
import json
from datetime import datetime
import base64

# --- SECURE API SETUP ---
load_dotenv()
client = Groq()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

LOG_FILE = "logs/chat_history.json"

# This defines the data structure for text messages
class TextRequest(BaseModel):
    text: str

def log_conversation(user_text, bot_text):
    os.makedirs("logs", exist_ok=True)
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "user_said": user_text,
        "bot_replied": bot_text
    }
    history = []
    if os.path.exists(LOG_FILE):
        with open(LOG_FILE, "r") as f:
            try: history = json.load(f)
            except: pass
            
    history.append(log_entry)
    with open(LOG_FILE, "w") as f:
        json.dump(history, f, indent=4)

# We moved the AI logic into its own function so BOTH text and audio can use it!
def process_ai_and_voice(user_text):
    print("Thinking (via Llama 3.1)...")
    try:
        chat_completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are 'Sankar', a helpful voice assistant. The user will speak to you in Hindi or English. You must reply concisely in 1 or 2 short sentences. CRITICAL RULE: You MUST write your entire response using ONLY the English alphabet (Roman script). ABSOLUTELY DO NOT use Devanagari script. If the user speaks Hindi, reply in Hinglish (e.g., 'Namaste, main aapki kaise madad kar sakta hoon?'). If English, reply in English. Do not acknowledge any other languages."
                },
                {
                    "role": "user",
                    "content": user_text
                }
            ],
            model="llama-3.1-8b-instant", 
        )
        bot_text = chat_completion.choices[0].message.content.strip()
        print(f"Bot replied (Romanized): {bot_text}")
    except Exception as e:
        print(f"Groq Llama Error: {e}")
        bot_text = "Sorry, my brain is having a little trouble right now."

    # Generate Audio for the text response
    tts = gTTS(text=bot_text, lang='hi')
    tts_path = f"temp_response_{datetime.now().timestamp()}.mp3"
    tts.save(tts_path)
    
    with open(tts_path, "rb") as audio_file:
        encoded_audio = base64.b64encode(audio_file.read()).decode('utf-8')
        
    if os.path.exists(tts_path): os.remove(tts_path)
    
    return bot_text, encoded_audio

# Endpoint 1: Voice Input
@app.post("/api/chat")
async def chat_endpoint(audio: UploadFile = File(...)):
    temp_webm = f"temp_{audio.filename}"
    temp_wav = "temp_audio.wav"
    
    with open(temp_webm, "wb") as buffer:
        buffer.write(await audio.read())
        
    try:
        sound = AudioSegment.from_file(temp_webm)
        sound.export(temp_wav, format="wav")
    except Exception as e:
        print(f"Audio conversion error: {e}")

    user_text = ""
    try:
        with open(temp_wav, "rb") as audio_file:
            transcription = client.audio.transcriptions.create(
                file=("temp_audio.wav", audio_file.read()),
                model="whisper-large-v3-turbo",
            )
        user_text = transcription.text.strip()
        print(f"User said (Voice): {user_text}")
    except Exception as e:
        print(f"Groq Whisper Error: {e}")

    for file in [temp_webm, temp_wav]:
        if os.path.exists(file): os.remove(file)

    if user_text == "" or "Ég lána" in user_text:
        return {"user_text": "", "bot_text": "Sorry, main sun nahi paya.", "audio_base64": ""}

    bot_text, encoded_audio = process_ai_and_voice(user_text)
    log_conversation(user_text, bot_text)
    
    return {"user_text": user_text, "bot_text": bot_text, "audio_base64": encoded_audio}

# Endpoint 2: Text Input
@app.post("/api/text")
async def text_endpoint(req: TextRequest):
    user_text = req.text.strip()
    print(f"User said (Text): {user_text}")
    
    bot_text, encoded_audio = process_ai_and_voice(user_text)
    log_conversation(user_text, bot_text)
    
    return {"user_text": user_text, "bot_text": bot_text, "audio_base64": encoded_audio}
# Serve the React Frontend
app.mount("/", StaticFiles(directory="../frontend/dist", html=True), name="frontend")
