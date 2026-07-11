import React, { useRef, useEffect } from "react";

export default function ChatWindow({ messages, loading, onSelectCitation }) {
  const bottomRef = useRef(null);

  // Auto-scroll to the bottom when messages or loading state changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const parseMessageText = (text, citations) => {
    if (!text) return "";

    // Regex to match **bold** text or bracketed citations like [1]
    const regex = /(\*\*[^*]+\*\*|\[\d+\])/g;
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      // Bold text formatting
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-on-surface">
            {part.slice(2, -2)}
          </strong>
        );
      }
      
      // Inline citation tag rendering
      const citMatch = part.match(/^\[(\d+)\]$/);
      if (citMatch && citations && citations.length > 0) {
        const citIndex = parseInt(citMatch[1], 10) - 1;
        if (citIndex >= 0 && citIndex < citations.length) {
          const citation = citations[citIndex];
          return (
            <span
              key={idx}
              className="citation text-primary font-bold cursor-pointer hover:underline text-[10px] align-super select-none"
              onClick={() => onSelectCitation(citation, citIndex + 1)}
            >
              [{citIndex + 1}]
            </span>
          );
        }
      }

      return part;
    });
  };

  const handleCopyText = (text) => {
    navigator.clipboard.writeText(text);
    alert("Message copied to clipboard!");
  };

  return (
    <div className="flex-grow overflow-y-auto custom-scrollbar p-6 lg:p-12 space-y-8 bg-surface-container-lowest">
      {messages.map((msg, index) => {
        const isUser = msg.role === "user";

        return (
          <div key={index} className={`flex gap-4 max-w-3xl ${isUser ? "" : ""}`}>
            {/* Avatar */}
            {isUser ? (
              <div className="w-8 h-8 bg-surface-container-highest shrink-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-on-surface-variant text-base">person</span>
              </div>
            ) : (
              <div className="w-8 h-8 bg-primary shrink-0 flex items-center justify-center">
                <span className="material-symbols-outlined text-white text-base" style={{ fontVariationSettings: "'FILL' 1" }}>
                  smart_toy
                </span>
              </div>
            )}

            {/* Bubble */}
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <span className={`text-xs font-bold ${isUser ? "text-on-surface-variant" : "text-primary"}`}>
                {isUser ? "You" : "PolicySeek Assistant"}
              </span>

              <div className={`p-4 border border-outline-variant ${isUser ? "bg-surface-container" : "bg-surface shadow-sm space-y-4"}`}>
                <div className="text-sm leading-relaxed text-on-surface whitespace-pre-wrap">
                  {parseMessageText(msg.text, msg.citations)}
                </div>

                {/* Citations Footer Box */}
                {!isUser && msg.citations && msg.citations.length > 0 && (
                  <div className="bg-surface-container-low p-3 mt-4 border-l-4 border-primary">
                    <p className="text-xs font-bold mb-2 flex items-center gap-1">
                      <span className="material-symbols-outlined text-primary" style={{ fontSize: "14px" }}>link</span>
                      CITATIONS ({msg.citations.length})
                    </p>
                    <div className="space-y-1.5">
                      {msg.citations.map((citation, citIdx) => (
                        <p 
                          key={citIdx} 
                          className="text-[11px] text-on-surface-variant hover:text-primary transition-colors cursor-pointer flex items-center gap-1"
                          onClick={() => onSelectCitation(citation, citIdx + 1)}
                        >
                          <span className="font-bold text-primary">[{citIdx + 1}]</span>
                          <span className="truncate underline">{citation.document_name}</span>
                          <span className="opacity-65">• Page {citation.page_number} (Relevance: {(citation.score * 100).toFixed(0)}%)</span>
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action panel */}
                {!isUser && (
                  <div className="flex gap-2 pt-2 border-t border-outline-variant/30">
                    <button 
                      onClick={() => handleCopyText(msg.text)}
                      className="text-[10px] font-bold uppercase tracking-widest border border-outline-variant px-3 py-1 hover:bg-surface-container transition-colors"
                    >
                      Copy
                    </button>
                    <button 
                      onClick={() => alert("Regenerating response...")}
                      className="text-[10px] font-bold uppercase tracking-widest border border-outline-variant px-3 py-1 hover:bg-surface-container transition-colors"
                    >
                      Regenerate
                    </button>
                    <button 
                      onClick={() => alert("Report sent to administrator.")}
                      className="text-[10px] font-bold uppercase tracking-widest border border-outline-variant px-3 py-1 hover:bg-surface-container transition-colors"
                    >
                      Report Error
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {/* Typing loader state */}
      {loading && (
        <div className="flex gap-4 items-center animate-pulse">
          <div className="w-8 h-8 bg-primary shrink-0 flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-base">smart_toy</span>
          </div>
          <div className="flex items-center gap-1.5 bg-surface-container border border-outline-variant p-3">
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce"></div>
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:0.2s]"></div>
            <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:0.4s]"></div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
