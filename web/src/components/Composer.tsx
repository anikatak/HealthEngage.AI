import { useState } from "react";

export default function Composer({ onSend, disabled }: { onSend: (text: string) => void; disabled?: boolean }) {
  const [input, setInput] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (input.trim()) {
          onSend(input);
          setInput("");
        }
      }}
      className="flex items-center gap-2"
    >
      <input
        className="flex-1 border border-gray-300 rounded-lg p-2"
        placeholder="Type your message..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={disabled}
      />
      <button type="submit" disabled={disabled} className="bg-blue-600 text-white px-4 py-2 rounded-lg disabled:opacity-50">
        Send
      </button>
    </form>
  );
}

