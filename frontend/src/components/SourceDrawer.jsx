import React from "react";

export default function SourceDrawer({ citation, citationIndex, onClose }) {
  if (!citation) return null;

  // Render file icon based on extension
  const getFileIcon = (filename) => {
    const ext = filename.split('.').pop().toLowerCase();
    if (ext === 'pdf') {
      return (
        <div className="p-2 bg-red-50 text-error rounded">
          <span className="material-symbols-outlined">description</span>
        </div>
      );
    }
    return (
      <div className="p-2 bg-blue-50 text-primary rounded">
        <span className="material-symbols-outlined">article</span>
      </div>
    );
  };

  const handleCopyHighlight = () => {
    navigator.clipboard.writeText(citation.text);
    alert("Highlighted content copied to clipboard!");
  };

  return (
    <>
      {/* Background Dimming Overlay */}
      <div 
        className="fixed inset-0 bg-black/30 z-40 transition-opacity duration-300"
        onClick={onClose}
      />
      
      {/* Drawer */}
      <aside className="fixed right-0 top-0 bottom-0 w-full md:w-[480px] h-full bg-surface border-l border-outline-variant shadow-2xl z-50 flex flex-col animate-[slide-in-from-right_0.3s_ease-out]">
        {/* Drawer Header */}
        <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface">
          <div className="flex items-center gap-2">
            <span className="bg-primary text-on-primary text-[10px] px-2 py-0.5 rounded font-bold">
              {citationIndex !== undefined ? citationIndex : "1"}
            </span>
            <span className="font-semibold text-sm">Citation Source</span>
          </div>
          <button 
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface transition-colors flex items-center"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Document Header Info */}
          <div className="p-6 bg-surface-container-low">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                {getFileIcon(citation.document_name)}
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm text-on-surface truncate max-w-[220px]">
                    {citation.document_name}
                  </h3>
                  <p className="text-xs text-on-surface-variant">Last verified content</p>
                </div>
              </div>
              <button 
                onClick={() => alert(`Opening full document: ${citation.document_name}`)}
                className="text-primary text-xs font-medium hover:underline flex items-center gap-1 shrink-0"
              >
                Open Full <span className="material-symbols-outlined text-sm">open_in_new</span>
              </button>
            </div>
          </div>

          {/* Document Context Preview */}
          <div className="p-6 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
                  Context on Page {citation.page_number}
                </span>
                <span className="text-[10px] text-on-surface-variant bg-surface-container-high px-2 py-0.5 font-semibold">
                  RELEVANCE: {(citation.score * 100).toFixed(0)}%
                </span>
              </div>
              
              <div className="relative bg-surface-container-lowest p-6 border border-outline-variant shadow-sm text-sm leading-relaxed text-on-surface">
                {/* Decorative PDF background line */}
                <div className="absolute inset-x-0 top-0 h-1 bg-primary/20"></div>
                
                <p className="mb-4 opacity-50 italic text-xs">... preceding section details ...</p>
                
                <p className="p-3 bg-primary-container/30 border-l-4 border-primary italic">
                  "<span className="citation-highlight font-medium">{citation.text}</span>"
                </p>
                
                <p className="mt-4 opacity-50 italic text-xs">... subsequent section details ...</p>
                
                {/* Pagination Indicator */}
                <div className="mt-8 flex justify-center">
                  <div className="flex items-center gap-4 text-on-surface-variant">
                    <button className="p-1 hover:bg-surface-container rounded flex items-center">
                      <span className="material-symbols-outlined">chevron_left</span>
                    </button>
                    <span className="text-xs font-medium">Page {citation.page_number}</span>
                    <button className="p-1 hover:bg-surface-container rounded flex items-center">
                      <span className="material-symbols-outlined">chevron_right</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Source Details Bento */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-surface-container rounded">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-1">Source Type</p>
                <p className="text-sm font-medium uppercase">{citation.document_name.split('.').pop()}</p>
              </div>
              <div className="p-4 bg-surface-container rounded">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-1">Owner</p>
                <p className="text-sm font-medium">System Index</p>
              </div>
              <div className="p-4 bg-surface-container rounded col-span-2">
                <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-1">Relevant Metadata Tags</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="px-2 py-0.5 bg-surface-container-highest text-[10px] rounded">#rag_index</span>
                  <span className="px-2 py-0.5 bg-surface-container-highest text-[10px] rounded">#grounded_data</span>
                  <span className="px-2 py-0.5 bg-surface-container-highest text-[10px] rounded">#mistral_embed</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-outline-variant bg-surface-container-low flex gap-3">
          <button 
            onClick={handleCopyHighlight}
            className="flex-1 py-2 px-4 bg-primary text-on-primary text-sm font-medium hover:bg-opacity-90 transition-opacity"
          >
            Copy Highlight
          </button>
          <button 
            onClick={() => alert(`Downloading: ${citation.document_name}`)}
            className="flex-1 py-2 px-4 border border-outline text-on-surface text-sm font-medium hover:bg-surface-container transition-colors"
          >
            Download Source
          </button>
        </div>
      </aside>
    </>
  );
}
