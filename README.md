# 🎙️ Sankar Voice Bot (AI Assistant)

A lightning-fast, multi-modal full-stack voice assistant powered by **Groq**. Sankar allows users to interact via real-time speech or text, and responds audibly in natural Hinglish or English using Llama 3.1 and Whisper AI.

## ✨ Features
* **Multi-Modal Interface:** Seamlessly switch between voice recording and text input within a unified UI.
* **Bilingual Intelligence:** Automatically detects Hindi or English audio and responds accurately.
* **Instantaneous AI:** Leverages Groq's blazing-fast inference engine for near-zero latency responses.
* **Romanized Output Control:** Strictly enforces Hinglish (Roman alphabet) outputs via custom prompt engineering, ensuring maximum readability.
* **Audio Cleanup:** Cleans browser WebM audio and processes it into clean WAV files for maximum transcription accuracy.

## 🛠️ Tech Stack
**Frontend:**
* React (Vite)
* Tailwind CSS (Styling & UI)
* Lucide React (Icons)
* Web MediaRecorder API

**Backend:**
* Python (FastAPI)
* Groq SDK (Llama-3.1-8b-instant & Whisper-large-v3-turbo)
* gTTS (Google Text-to-Speech)
* Pydub (Audio formatting)
* Uvicorn (ASGI server)

---
