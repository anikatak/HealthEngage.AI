import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { motion } from "framer-motion";

export default function Chat() {
  const [messages, setMessages] = useState<{ role: string; content: string }[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState<any>(null);
  const [isComplete, setIsComplete] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const sessionId = useRef(
    new URLSearchParams(window.location.search).get("sessionId") || 
    (() => {
      const newId = crypto.randomUUID();
      // Update URL to persist session ID
      const url = new URL(window.location.href);
      url.searchParams.set("sessionId", newId);
      window.history.replaceState({}, "", url);
      return newId;
    })()
  );

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  useEffect(scrollToBottom, [messages]);

  useEffect(() => {
    console.log("Using sessionId:", sessionId.current);
    console.log("Session ID will persist across messages");
    
    axios
      .get(`${import.meta.env.VITE_API_BASE_URL}/chat/${sessionId.current}`)
      .then((res) => {
        if (Array.isArray(res.data)) setMessages(res.data);
        else setMessages([]);
      })
      .catch(() => setMessages([]));

    axios
      .get(`${import.meta.env.VITE_API_BASE_URL}/chat/${sessionId.current}/summary`)
      .then((res) => {
        if (res.data?.summary) {
          setSummary(res.data.summary);
          setIsComplete(true);
        }
      })
      .catch(() => {});
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || isLoading || isComplete) return;
    const userMessage = { role: "user", content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/chat`, {
        sessionId: sessionId.current,
        content: input,
      });

      if (res.data?.role && res.data?.content) {
        setMessages((prev) => [...prev, { role: res.data.role, content: res.data.content }]);
        if (res.data.isComplete && res.data.summary) {
          setIsComplete(true);
          setSummary(res.data.summary);
        }
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-100">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-white/70 backdrop-blur-md border-r border-green-200 shadow-sm p-6">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-3 h-3 bg-green-400 rounded-full"></div>
          <h1 className="text-xl font-semibold text-green-700 tracking-tight">Comet Intake</h1>
        </div>

        <nav className="flex flex-col space-y-5 text-gray-700">
          <a href="#" className="text-green-600 font-semibold">
            Chat Assistant
          </a>
          <a href="#" className="hover:text-green-600 transition">
            Patient Records
          </a>
          <a href="#" className="hover:text-green-600 transition">
            Analytics
          </a>
          <a href="#" className="hover:text-green-600 transition">
            Settings
          </a>
        </nav>

        <div className="mt-auto text-xs text-gray-400 pt-6 border-t border-gray-100">
          © 2025 Comet Health
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <header className="border-b border-green-200 bg-white/70 backdrop-blur-md px-8 py-4 flex justify-between items-center shadow-sm">
          <h1 className="text-xl font-semibold text-green-800">AI Medical Intake Assistant</h1>
          <span className="text-sm text-gray-500">
            {isComplete ? "✓ Intake Complete" : "Please Contact a Doctor for Immediate Assistance"}
          </span>
        </header>

        {/* Chat Window */}
        <div className="flex-1 overflow-y-auto px-6 py-8">
          <div className="max-w-3xl mx-auto space-y-5">
            {messages.length === 0 ? (
              <div className="text-center py-20 text-gray-600">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                  💬
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Welcome to your AI intake session
                </h3>
                <p className="text-gray-600 max-w-md mx-auto">
                  Please begin by entering your name, age and the reason for your visit.
                </p>
              </div>
            ) : (
              <>
                {messages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-start ${
                      m.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    {m.role !== "user" && (
                      <div className="w-8 h-8 bg-emerald-200 rounded-full flex items-center justify-center text-emerald-800 mr-3 text-sm font-bold shadow-sm">
                        AI
                      </div>
                    )}
                    <div
                      className={`max-w-[75%] rounded-2xl px-5 py-3 transition-shadow ${
                        m.role === "user"
                          ? "bg-green-100 text-gray-900"
                          : "bg-white text-gray-800 border border-teal-100 shadow-[0_0_12px_-2px_rgba(13,148,136,0.15)]"
                      }`}
                    >
                      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </p>
                    </div>
                    {m.role === "user" && (
                      <div className="w-8 h-8 bg-green-300 rounded-full flex items-center justify-center ml-3 text-white text-sm font-bold shadow-sm">
                        U
                      </div>
                    )}
                  </motion.div>
                ))}

                {/* ✨ Clean Narrative Summary Display */}
                {isComplete && summary && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative bg-gradient-to-br from-white to-emerald-50 border border-emerald-200 rounded-3xl shadow-xl px-10 py-8 mt-6 overflow-hidden"
                  >
                    <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-100/40 rounded-bl-full blur-3xl"></div>

                    <div className="flex items-center gap-3 mb-6 relative z-10">
                      <div className="p-3 bg-emerald-100 text-emerald-700 rounded-2xl text-2xl shadow-inner">
                        🩺
                      </div>
                      <h2 className="text-3xl font-extrabold text-emerald-800 tracking-tight">
                        Clinical Summary
                      </h2>
                    </div>

                    <div className="relative z-10">
                      <div className="bg-white/70 backdrop-blur-sm border border-emerald-100 rounded-2xl p-8 shadow-inner">
                        <p className="text-[15.5px] leading-[1.8] text-gray-800">
                          {typeof summary === 'string' ? summary : JSON.stringify(summary)}
                        </p>
                      </div>

                      <footer className="pt-6 mt-4 text-sm text-gray-600 border-t border-emerald-200">
                        <p>
                          <span className="font-semibold text-emerald-700">Prepared for:</span>{" "}
                          Dr. Smith &nbsp; | &nbsp;
                          <span className="font-semibold text-emerald-700">Date:</span>{" "}
                          {new Date().toLocaleDateString()}
                        </p>
                        <p className="italic mt-1">
                          Generated by Comet AI Intake Assistant
                        </p>
                      </footer>
                    </div>
                  </motion.div>
                )}
              </>
            )}
            {isLoading && !isComplete && !summary && (
              <div className="flex justify-start">
                <div className="bg-white border border-teal-100 rounded-2xl px-5 py-3 shadow-[0_0_12px_-2px_rgba(13,148,136,0.15)]">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse"></div>
                    <div
                      className="w-2 h-2 bg-teal-400 rounded-full animate-pulse"
                      style={{ animationDelay: "150ms" }}
                    ></div>
                    <div
                      className="w-2 h-2 bg-teal-400 rounded-full animate-pulse"
                      style={{ animationDelay: "300ms" }}
                    ></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Bar */}
        <footer className="border-t border-green-200 bg-white/80 backdrop-blur-md px-8 py-4 shadow-inner">
          <div className="max-w-3xl mx-auto flex gap-3 items-end">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder={isComplete ? "Intake complete" : "Type your response..."}
              className="flex-1 border border-green-300 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-400 bg-green-50 resize-none"
              rows={1}
              disabled={isLoading || isComplete}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || isLoading || isComplete}
              className="bg-emerald-500 text-white px-5 py-3 rounded-xl hover:bg-emerald-600 disabled:opacity-50 transition font-medium shadow-md"
            >
              Send
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}