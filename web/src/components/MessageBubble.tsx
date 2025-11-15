export default function MessageBubble({ role, text }: { role: string; text: string }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`p-2 px-4 rounded-2xl ${isUser ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-900"} max-w-[75%]`}>
        {text}
      </div>
    </div>
  );
}

