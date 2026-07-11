import React, { useState, useEffect } from "react";
import DocumentList from "./components/DocumentList";
import ChatWindow from "./components/ChatWindow";
import SourceDrawer from "./components/SourceDrawer";

const SAMPLE_QUESTIONS = [
  "What is the grace period for a missed insurance premium payment?",
  "How is the premium calculated for a family floater policy under HDFC ERGO’s my:Optima Secure, and what discount applies to additional members?",
  "What is the standard waiting period for pre-existing diseases (PED) in HDFC ERGO’s my:Optima Secure policy, and under what conditions can this period be reduced?",
  "What is the geographical coverage of the Optima Secure Global and Optima Secure Global Plus plans under HDFC ERGO’s my:Optima Secure, and how does it differ from other plans like Optima Suraksha or Optima Lite?"
];

export default function App() {
  const [activeTab, setActiveTab] = useState("chat"); // 'chat' | 'library'
  const [darkMode, setDarkMode] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I am your Enterprise Document Q&A Assistant. Ask me any question regarding your insurance policies or banking terms and conditions. I will search the document corpus and answer you with direct citations.",
      citations: []
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState(null);
  const [selectedCitationIndex, setSelectedCitationIndex] = useState(1);

  // Fetch indexed documents list on mount
  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await fetch("/api/documents");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  };

  const handleUploadSuccess = (newFilename) => {
    fetchDocuments();
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        text: `Successfully uploaded and indexed **${newFilename}**. You can now ask questions about its content.`,
        citations: []
      }
    ]);
  };

  const handleDeleteDocument = async (filename) => {
    if (!window.confirm(`Are you sure you want to remove "${filename}" from the vector database?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(filename)}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d !== filename));
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: `Document **${filename}** has been successfully removed from the vector database index.`,
            citations: []
          }
        ]);
      } else {
        const data = await res.json();
        alert(`Error: ${data.detail || "Failed to delete document"}`);
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete document due to network error.");
    }
  };

  const handleSend = async (textToSend) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    // Append user message
    setMessages((prev) => [...prev, { role: "user", text: query }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Failed to process RAG chat request.");
      }

      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.answer,
          citations: data.citations || []
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `An error occurred: **${err.message}**. Please check that your Mistral API Key and Qdrant connection are configured properly.`,
          citations: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCitation = (citation, index) => {
    setSelectedCitation(citation);
    setSelectedCitationIndex(index);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className={`text-on-surface flex h-screen w-full overflow-hidden font-body ${darkMode ? "dark bg-background" : "bg-background"}`}>
      {/* SideNavBar */}
      <aside className="hidden md:flex flex-col h-screen sticky top-0 bg-surface border-r border-outline-variant w-64 flex-shrink-0">
        {/* Brand Header */}
        <div className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-8 h-8 bg-primary flex items-center justify-center text-on-primary">
              <span className="material-symbols-outlined text-sm font-bold">hub</span>
            </div>
            <div>
              <h1 className="text-lg font-headline font-semibold text-on-surface leading-tight">PolicySeek</h1>
              <p className="text-[10px] uppercase tracking-wider text-on-surface-variant font-bold">Enterprise Search</p>
            </div>
          </div>
          
          <button 
            onClick={() => setActiveTab("library")}
            className="w-full bg-primary text-on-primary py-3 px-4 flex items-center justify-between hover:bg-opacity-90 active:bg-primary-container transition-all font-medium text-sm group"
          >
            Upload Document
            <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform">add</span>
          </button>
        </div>

        {/* Navigation Sidebar Link list */}
        <nav className="flex-1 space-y-1">
          {/* Chat Tab Link */}
          <div 
            onClick={() => setActiveTab("chat")}
            className={`flex items-center gap-3 p-4 cursor-pointer transition-colors ${
              activeTab === "chat" 
                ? "text-primary font-semibold border-l-4 border-primary bg-surface-container"
                : "text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            <span className="material-symbols-outlined">chat_bubble</span>
            <span className="text-sm">Chat</span>
          </div>
          
          {/* Documents Tab Link */}
          <div 
            onClick={() => setActiveTab("library")}
            className={`flex items-center gap-3 p-4 cursor-pointer transition-colors ${
              activeTab === "library" 
                ? "text-primary font-semibold border-l-4 border-primary bg-surface-container"
                : "text-on-surface-variant hover:bg-surface-container-high"
            }`}
          >
            <span className="material-symbols-outlined">folder_open</span>
            <span className="text-sm">Documents</span>
          </div>

          {/* Dark Mode Toggle */}
          <div 
            onClick={() => setDarkMode(!darkMode)}
            className="text-on-surface-variant hover:bg-surface-container-high p-4 flex items-center justify-between cursor-pointer select-none transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined">
                {darkMode ? "dark_mode" : "light_mode"}
              </span>
              <span className="text-sm">{darkMode ? "Dark Mode" : "Light Mode"}</span>
            </div>
            <div className={`w-8 h-4 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${darkMode ? "bg-primary" : "bg-outline-variant"}`}>
              <div className={`w-3 h-3 bg-white rounded-full transition-transform duration-200 ease-in-out transform ${darkMode ? "translate-x-4" : "translate-x-0"}`} />
            </div>
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col min-w-0 bg-surface-container-lowest relative">
        {/* TopAppBar */}
        <header className="flex justify-between items-center w-full px-6 h-12 sticky top-0 z-30 bg-surface border-b border-outline-variant shrink-0">
          <div className="flex items-center gap-8">
            <span className="text-xl font-headline font-bold text-on-surface">PolicySeek</span>
            <nav className="hidden sm:flex gap-6 text-sm font-medium h-full items-center">
              <span className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer py-3 border-b-2 border-transparent hover:border-primary">Sources</span>
              <span className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer py-3 border-b-2 border-transparent hover:border-primary">Metadata</span>
              <span className="text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer py-3 border-b-2 border-transparent hover:border-primary">Export</span>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden lg:block">
              <input 
                className="bg-surface-container border-none h-8 w-64 text-xs pl-8 pr-3 focus:ring-1 focus:ring-primary" 
                placeholder="Search across documents..." 
                type="text"
                onChange={(e) => console.log("Global search:", e.target.value)}
              />
              <span className="material-symbols-outlined absolute left-2 top-2 text-on-surface-variant text-xs select-none">search</span>
            </div>
            <div className="flex items-center gap-2">
              <button className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-1 flex items-center">notifications</button>
              <button className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors p-1 flex items-center">help_outline</button>
            </div>
          </div>
        </header>

        {/* Tab content workspace */}
        <div className="flex-grow flex overflow-hidden relative">
          {activeTab === "chat" ? (
            <div className="flex-grow flex overflow-hidden w-full">
              {/* Document Manager Sidebar (Left of chat) */}
              <DocumentList 
                documents={documents}
                onDelete={handleDeleteDocument}
                onUploadSuccess={handleUploadSuccess}
                variant="sidebar"
              />

              {/* Chat Content Panel */}
              <div className="flex-grow flex flex-col relative min-w-0 h-full">
                {/* Chat History Panel */}
                <ChatWindow
                  messages={messages}
                  loading={loading}
                  onSelectCitation={handleSelectCitation}
                />

                {/* Suggestion Chips */}
                {!loading && messages.length <= 1 && (
                  <div className="flex flex-wrap gap-2 p-4 lg:px-12 bg-surface-container-lowest max-w-3xl mx-auto w-full">
                    {SAMPLE_QUESTIONS.map((q, idx) => (
                      <button
                        key={idx}
                        className="text-xs text-on-surface border border-outline-variant bg-surface px-3 py-1.5 hover:bg-surface-container-high transition-colors text-left"
                        onClick={() => handleSend(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}

                {/* Input Area */}
                <div className="p-6 lg:px-12 pb-8 border-t border-outline-variant bg-surface shrink-0">
                  <div className="max-w-3xl mx-auto">
                    <div className="relative border-b border-primary bg-surface-container p-1 group focus-within:ring-1 focus-within:ring-primary transition-all">
                      <textarea
                        className="w-full bg-transparent border-none focus:ring-0 text-sm resize-none py-3 px-2 custom-scrollbar outline-none"
                        id="main-chat-input"
                        placeholder="Ask a question about the active files..."
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                        style={{ minHeight: "48px", maxHeight: "200px" }}
                      />
                      <div className="flex items-center justify-between px-2 pb-2">
                        <div className="flex gap-2">
                          <button onClick={() => alert("File attachment coming soon.")} className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors flex items-center" style={{ fontSize: "20px" }}>attach_file</button>
                          <button onClick={() => alert("Voice input coming soon.")} className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors flex items-center" style={{ fontSize: "20px" }}>mic</button>
                          <button onClick={() => alert("Image attachment coming soon.")} className="material-symbols-outlined text-on-surface-variant hover:text-primary transition-colors flex items-center" style={{ fontSize: "20px" }}>image</button>
                        </div>
                        <button 
                          onClick={() => handleSend()}
                          disabled={loading || !input.trim()}
                          className={`w-8 h-8 flex items-center justify-center transition-all rounded ${
                            input.trim() ? "bg-primary text-white hover:bg-opacity-90" : "bg-surface-container-high text-on-surface-variant/40"
                          }`}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>send</span>
                        </button>
                      </div>
                    </div>
                    <p className="text-[10px] text-on-surface-variant text-center mt-3 uppercase tracking-tighter font-medium">
                      PolicySeek may provide inaccurate information. Verify sources via citations.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Context Panel */}
              <div className="w-85 border-l border-outline-variant bg-surface hidden xl:flex flex-col h-full shrink-0">
                <div className="p-4 border-b border-outline-variant bg-surface-container-low shrink-0">
                  <h3 className="text-xs font-bold uppercase">Quick Stats</h3>
                </div>
                
                <div className="p-6 space-y-6 overflow-y-auto flex-grow custom-scrollbar">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">Workspace Utilization</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="border border-outline-variant p-3 text-center bg-surface">
                        <span className="block text-xl font-bold">{messages.filter(m => m.role === 'user').length}</span>
                        <span className="text-[10px] uppercase text-on-surface-variant">Queries</span>
                      </div>
                      <div className="border border-outline-variant p-3 text-center bg-surface">
                        <span className="block text-xl font-bold">98%</span>
                        <span className="text-[10px] uppercase text-on-surface-variant">Accuracy</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-on-surface-variant uppercase">Common Topics</p>
                    <div className="flex flex-wrap gap-2">
                      <span className="bg-surface-container text-[10px] px-2 py-1 border border-outline-variant">Health Benefits</span>
                      <span className="bg-surface-container text-[10px] px-2 py-1 border border-outline-variant">IT Support</span>
                      <span className="bg-surface-container text-[10px] px-2 py-1 border border-outline-variant">Payroll</span>
                      <span className="bg-surface-container text-[10px] px-2 py-1 border border-outline-variant">Onboarding</span>
                    </div>
                  </div>

                  <div className="border border-primary-container bg-primary-container/10 p-4">
                    <p className="text-xs font-semibold text-primary mb-2">Did you know?</p>
                    <p className="text-[11px] leading-relaxed text-on-surface">
                      You can ask Mistral specifically about missed premiums or ATM daily card limits.
                    </p>
                  </div>
                </div>

                <div className="mt-auto p-4 flex flex-col gap-2 shrink-0 border-t border-outline-variant">
                  <div className="h-32 w-full bg-surface-container relative overflow-hidden group border border-outline-variant">
                    <div className="absolute inset-0 bg-primary/10 bg-gradient-to-t from-on-surface/80 to-transparent p-4 flex items-end">
                      <span className="text-white text-[10px] font-bold">SYSTEM STATUS: OPTIMAL</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            // Full Library Workspace Tab
            <div className="flex-grow overflow-y-auto custom-scrollbar bg-surface w-full h-full">
              <DocumentList 
                documents={documents}
                onDelete={handleDeleteDocument}
                onUploadSuccess={handleUploadSuccess}
                variant="library"
              />
            </div>
          )}
        </div>
      </div>

      {/* Slide-out Source Details Panel */}
      <SourceDrawer
        citation={selectedCitation}
        citationIndex={selectedCitationIndex}
        onClose={() => setSelectedCitation(null)}
      />
    </div>
  );
}
