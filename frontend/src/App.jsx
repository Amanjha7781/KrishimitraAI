import { useState, useRef } from "react";
import axios from "axios";
import React from "react";
import "./App.css"; 

export default function App() {
  const [form, setForm] = useState({
    nitrogen: 0,
    phosphorus: 0,
    potassium: 0,
    ph: 7,
    rainfall: 0,
    city: "Mumbai",
    previous_crop: "Wheat",
    language: "English",
  });

  const [result, setResult] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [chatMode, setChatMode] = useState("voice"); // "voice" or "text"
  const [textMessage, setTextMessage] = useState("");
  const recognitionRef = useRef(null);

  // ---------------- Handle Input ----------------
  const handleChange = (e) => {
    let value = e.target.value;
    if (["nitrogen", "phosphorus", "potassium", "ph", "rainfall"].includes(e.target.name)) {
      value = value === "" ? 0 : parseFloat(value);
    }
    setForm({ ...form, [e.target.name]: value });
  };

  // ---------------- Recommendation ----------------
  const recommendCrop = async () => {
    try {
      const res = await axios.get("http://10.218.229.71:8000/recommend_crop/", {
        params: form,
      });
      setResult(res.data);
    } catch (err) {
      console.error(err);
      alert("Error fetching recommendation");
    }
  };

  // ---------------- Chat ----------------
  const sendChat = async (message) => {
    if (!message.trim()) return;
    try {
      const res = await axios.post("http://10.218.229.71:8000/chat/", {
        message: message,
        language: form.language,
      });
      const reply = res.data.answer || "No reply";

      setChatHistory((prev) => [
        ...prev,
        { role: "user", text: message },
        { role: "ai", text: reply },
      ]);

      speak(reply, form.language);
    } catch (err) {
      console.error(err);
      alert("Error fetching chat response");
    }
  };

  // ---------------- Text-to-Speech ----------------
  const speak = (text, langPref) => {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang =
      langPref === "Hindi" ? "hi-IN" : langPref === "Marathi" ? "mr-IN" : "en-US";

    utterance.onend = () => {
      if (listening && chatMode === "voice") {
        startListening();
      }
    };

    speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      speechSynthesis.cancel();
    }
  };

  // ---------------- Voice Recognition ----------------
  const startListening = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition not supported in this browser!");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang =
      form.language === "Hindi" ? "hi-IN" : form.language === "Marathi" ? "mr-IN" : "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    let silenceTimer = null;
    let transcriptBuffer = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          transcriptBuffer += transcript + " ";
        } else {
          interim += transcript;
        }
      }

      setInterimTranscript(interim);

      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(async () => {
        if (transcriptBuffer.trim()) {
          setChatHistory((prev) => [...prev, { role: "user", text: transcriptBuffer.trim() }]);
          await sendChat(transcriptBuffer.trim());
          transcriptBuffer = "";
          setInterimTranscript("");
        }
      }, 2000);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error", event);
      recognition.stop();
      setListening(false);
    };

    recognition.onend = () => {
      if (listening && chatMode === "voice") recognition.start();
    };

    recognition.start();
    recognitionRef.current = recognition;
    setListening(true);
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setListening(false);
    setInterimTranscript("");
  };

  // ---------------- UI ----------------
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-100 to-green-200 flex flex-col items-center p-6 space-y-6">
      <h1 className="text-5xl font-extrabold text-green-900 drop-shadow-md">  KrishiMitra</h1>

      {/* Input Form */}
      <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-6 text-green-800 border-b pb-2 text-left">
          Soil & Weather Data Input
        </h2>

        <div className="grid grid-cols-2 gap-6">
          {[
            { name: "nitrogen", label: "Nitrogen (mg/kg)" },
            { name: "phosphorus", label: "Phosphorus (mg/kg)" },
            { name: "potassium", label: "Potassium (mg/kg)" },
            { name: "ph", label: "Soil pH" },
            { name: "rainfall", label: "Rainfall (mm)" },
          ].map((field) => (
            <div key={field.name} className="flex flex-col items-start">
              <label className="text-sm font-medium text-gray-600 mb-1">{field.label}</label>
              <input
                type="number"
                step="any"
                name={field.name}
                value={form[field.name]}
                onChange={handleChange}
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>
          ))}

          <div className="flex flex-col items-start">
            <label className="text-sm font-medium text-gray-600 mb-1">City</label>
            <input
              type="text"
              name="city"
              value={form.city}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div className="flex flex-col items-start">
            <label className="text-sm font-medium text-gray-600 mb-1">Previous Crop</label>
            <input
              type="text"
              name="previous_crop"
              value={form.previous_crop}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>

          <div className="flex flex-col items-start col-span-2">
            <label className="text-sm font-medium text-gray-600 mb-1">Preferred Language</label>
            <select
              name="language"
              value={form.language}
              onChange={handleChange}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-green-500"
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी</option>
              <option value="Marathi">मराठी</option>
            </select>
          </div>
        </div>

        <button
          onClick={recommendCrop}
          className="mt-6 w-full bg-green-600 hover:bg-green-700 text-white font-semibold p-3 rounded-xl text-lg shadow-md transition-all border-2 border-black"
        >
          🌾 Get Recommendation
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="p-6 bg-white shadow-2xl rounded-2xl w-full max-w-2xl text-left">
          <h2 className="text-2xl font-bold mb-4 text-green-800 border-b pb-2">Results</h2>
          <p><strong>🌿 Recommended Crop:</strong> {result.recommended_crop || "N/A"}</p>
          <p className="mt-2"><strong>Why Recommended:</strong> {result.why_recommended || "N/A"}</p>

          {result.fertilizer_advice?.length > 0 && (
            <>
              <h3 className="mt-4 font-semibold text-green-700">🧪 Fertilizer Advice</h3>
              <ul className="list-disc list-inside text-gray-700">
                {result.fertilizer_advice.map((advice, idx) => (
                  <li key={idx}>{advice}</li>
                ))}
              </ul>
            </>
          )}

          {result.market_demand?.length > 0 && (
            <>
              <h3 className="mt-4 font-semibold text-green-700">📈 Market Demand</h3>
              <ul className="list-disc list-inside text-gray-700">
                {result.market_demand.map((demand, idx) => (
                  <li key={idx}>{demand}</li>
                ))}
              </ul>
            </>
          )}

          {result.price_trends?.length > 0 && (
            <>
              <h3 className="mt-4 font-semibold text-green-700">💰 Price Trends</h3>
              <ul className="list-disc list-inside text-gray-700">
                {result.price_trends.map((price, idx) => (
                  <li key={idx}>{price}</li>
                ))}
              </ul>
            </>
          )}

          {result.weather_used && (
            <>
              <h3 className="mt-4 font-semibold text-green-700">🌦 Weather Data</h3>
              <p><strong>Temperature:</strong> {result.weather_used.temperature || "N/A"}</p>
              <p><strong>Humidity:</strong> {result.weather_used.humidity || "N/A"}</p>
              <p><strong>Rainfall:</strong> {result.weather_used.rainfall || "N/A"}</p>
            </>
          )}
        </div>
      )}

      {/* Chat Section */}
      <div className="p-6 bg-white shadow-2xl rounded-2xl w-full max-w-2xl text-left">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-green-800 border-b pb-2">💬 Chat</h2>
          <button
            onClick={() => setChatMode(chatMode === "voice" ? "text" : "voice")}
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-1 rounded-lg shadow-md"
          >
            Switch to {chatMode === "voice" ? "Text Chat" : "Voice Chat"}
          </button>
        </div>

        {/* Voice Chat */}
        {chatMode === "voice" && (
          <>
            <div className="flex gap-4 mb-4">
              {!listening ? (
                <button
                  onClick={startListening}
                  className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow-md border-2 border-black"
                >
                  🎤 Start Voice Chat
                </button>
              ) : (
                <button
                  onClick={stopListening}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg shadow-md border-2 border-black"
                >
                  ⏹ Stop Voice Chat
                </button>
              )}

              <button
                onClick={stopSpeaking}
                className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded-lg shadow-md border-2 border-black"
              >
                🔇 Stop Speech
              </button>
            </div>

            {interimTranscript && (
              <div className="italic text-gray-600 mb-2">
                🎙️ Listening: <span className="font-semibold">{interimTranscript}</span>
              </div>
            )}
          </>
        )}

        {/* Text Chat */}
        {chatMode === "text" && (
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={textMessage}
              onChange={(e) => setTextMessage(e.target.value)}
              className="flex-1 p-2 border rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Type your question..."
            />
            <button
              onClick={async () => {
                await sendChat(textMessage);
                setTextMessage("");
              }}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow-md"
            >
              Send
            </button>
          </div>
        )}

        {/* Chat History */}
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {chatHistory.map((msg, i) => (
            <div
              key={i}
              className={`p-2 rounded-lg ${
                msg.role === "user" ? "bg-green-100 text-left" : "bg-blue-100 text-left"
              }`}
            >
              <strong>{msg.role === "user" ? "👩‍🌾 Farmer" : "🤖 KrishiMitra"}:</strong> {msg.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
