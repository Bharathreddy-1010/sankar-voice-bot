import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Trash2, Send } from 'lucide-react';
import WaveformVisualizer from './WaveformVisualizer';

export default function App() {
  const [appStatus, setAppStatus] = useState('idle'); 
  const [liveTranscript, setLiveTranscript] = useState("");
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState(""); // New state for the text box
  
  const chatEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, liveTranscript]);

  // --- TEXT LOGIC ---
  const sendTextMessage = async (e) => {
    e.preventDefault(); // Prevents page reload on enter key
    if (!inputText.trim() || appStatus !== 'idle') return;

    const userText = inputText;
    setInputText(""); // Clear the box immediately
    setAppStatus('processing');
    setLiveTranscript("Thinking...");

    try {
      const response = await fetch("/api/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: userText }),
      });

      if (!response.ok) throw new Error("Server error");
      const data = await response.json();
      
      setMessages(prev => [
        ...prev, 
        { sender: 'user', text: data.user_text },
        { sender: 'bot', text: data.bot_text }
      ]);
      setLiveTranscript("");
      playAudioResponse(data.audio_base64);

    } catch (error) {
      console.error("Error communicating with backend:", error);
      setLiveTranscript("Error connecting to server.");
      setTimeout(() => setAppStatus('idle'), 2000);
    }
  };

  // --- VOICE LOGIC ---
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = sendAudioToBackend;
      mediaRecorder.start();
      setAppStatus('listening');
      setLiveTranscript("Listening... (Tap square to stop)");
    } catch (err) {
      console.error("Microphone access denied:", err);
      alert("Please allow microphone access to use the voice bot.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && appStatus === 'listening') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const sendAudioToBackend = async () => {
    setAppStatus('processing');
    setLiveTranscript("Transcribing & Thinking...");

    const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
    const formData = new FormData();
    formData.append("audio", audioBlob, "recording.webm");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) throw new Error("Server error");
      const data = await response.json();
      
      if(data.user_text) {
        setMessages(prev => [
          ...prev, 
          { sender: 'user', text: data.user_text },
          { sender: 'bot', text: data.bot_text }
        ]);
      }
      setLiveTranscript("");
      playAudioResponse(data.audio_base64);

    } catch (error) {
      console.error("Error communicating with backend:", error);
      setLiveTranscript("Error connecting to server.");
      setTimeout(() => setAppStatus('idle'), 2000);
    }
  };

  const playAudioResponse = (base64Audio) => {
    if (!base64Audio) {
        setAppStatus('idle');
        return;
    }
    setAppStatus('speaking');
    const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
    audio.play();
    audio.onended = () => setAppStatus('idle');
  };

  const toggleInteraction = () => {
    if (appStatus === 'idle') startRecording();
    else if (appStatus === 'listening') stopRecording();
  };

  const clearChat = () => setMessages([]);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans selection:bg-blue-500/30">
      <header className="bg-gray-900/50 backdrop-blur-md border-b border-gray-800 p-4 sticky top-0 z-10">
        <h1 className="text-lg font-medium text-center text-gray-200">Sankar Voice Bot</h1>
        <p className="text-center text-xs text-gray-500 font-mono mt-1">HINDI + ENGLISH MODE</p>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto p-4 overflow-y-auto flex flex-col space-y-6 pb-56 pt-6">
        {messages.length === 0 && appStatus === 'idle' && (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <p>Type a message or tap the mic to say "Namaste"</p>
          </div>
        )}

        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-5 py-3 shadow-sm backdrop-blur-sm ${
                msg.sender === 'user' 
                  ? 'bg-blue-600/90 text-white rounded-tr-none' 
                  : 'bg-gray-800/80 text-gray-200 border border-gray-700 rounded-tl-none'
              }`}>
              <div className="flex items-center gap-3">
                <p className="text-base leading-relaxed tracking-wide">{msg.text}</p>
                {msg.sender === 'bot' && (
                  <button className="p-1.5 bg-gray-700/50 hover:bg-gray-600 rounded-full transition-colors group">
                    <Play size={14} className="text-blue-400 group-hover:text-blue-300" fill="currentColor" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {liveTranscript && (
          <div className="flex justify-end">
            <div className="max-w-[80%] bg-gray-800/50 text-gray-400 border border-gray-700/50 rounded-2xl rounded-tr-none px-5 py-3 flex items-center gap-2">
              <p className="text-base italic">{liveTranscript}</p>
              {appStatus === 'processing' && (
                <span className="flex gap-1 ml-2">
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </span>
              )}
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </main>

      {/* Multi-modal Bottom Interface */}
      <div className="fixed bottom-0 w-full bg-gradient-to-t from-gray-950 via-gray-950 to-transparent pt-20 pb-8">
        <div className="max-w-3xl mx-auto px-6 flex flex-col items-center gap-4">
          
          <div className="w-48 h-16 opacity-80 flex items-end justify-center">
            <WaveformVisualizer status={appStatus} />
          </div>

          {/* Unified Input Pill */}
          <div className="flex items-center w-full bg-gray-900/90 p-2 rounded-full border border-gray-800 shadow-xl backdrop-blur-md">
            
            <button onClick={clearChat} className="p-3 text-gray-500 hover:text-red-400 hover:bg-gray-800 rounded-full transition-all" title="Clear Chat">
              <Trash2 size={20} />
            </button>

            {/* Text Input Form */}
            <form onSubmit={sendTextMessage} className="flex-1 flex items-center mx-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a message..."
                disabled={appStatus !== 'idle'}
                className="w-full bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none px-2"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || appStatus !== 'idle'}
                className={`p-2 rounded-full transition-colors ${inputText.trim() ? 'text-blue-500 hover:bg-gray-800' : 'text-gray-600'}`}
              >
                <Send size={20} />
              </button>
            </form>

            <div className="w-px h-8 bg-gray-700 mx-1"></div>

            {/* Voice Button */}
            <button
              onClick={toggleInteraction}
              className={`p-3.5 ml-1 rounded-full transition-all duration-300 flex items-center justify-center ${
                appStatus === 'idle' 
                  ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.3)]' 
                  : 'bg-red-500 text-white hover:bg-red-400 shadow-[0_0_20px_rgba(239,68,68,0.4)]'
              }`}
            >
              {appStatus === 'idle' ? (
                <Mic size={22} strokeWidth={2.5} />
              ) : (
                <Square size={22} fill="currentColor" className="animate-pulse" />
              )}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}