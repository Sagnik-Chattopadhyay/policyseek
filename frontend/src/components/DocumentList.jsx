import React, { useState, useRef } from "react";

export default function DocumentList({ 
  documents, 
  onDelete, 
  onUploadSuccess, 
  variant = "library" 
}) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => {
    setDragging(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragging(false);
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      await uploadFile(files[0]);
    }
  };

  const handleFileSelect = async (e) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await uploadFile(files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const uploadFile = async (file) => {
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "txt", "md"].includes(ext)) {
      setError("Only PDF, TXT or MD files supported.");
      setTimeout(() => setError(null), 4000);
      return;
    }

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Upload failed.");
      }

      onUploadSuccess(data.filename);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to upload document.");
      setTimeout(() => setError(null), 5000);
    } finally {
      setUploading(false);
    }
  };

  // Render Sidebar Variant
  if (variant === "sidebar") {
    return (
      <div className="w-72 bg-surface-container-low border-r border-outline-variant flex flex-col h-full">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
          accept=".pdf,.txt,.md"
        />

        {/* Sidebar Header */}
        <div className="p-4 border-b border-outline-variant flex justify-between items-center bg-surface">
          <h2 className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Active Files</h2>
          <span className="text-[10px] bg-primary-container text-on-primary-container px-2 py-0.5 font-bold">
            {documents.length} {documents.length === 1 ? "SOURCE" : "SOURCES"}
          </span>
        </div>

        {/* Scrollable list */}
        <div className="flex-grow overflow-y-auto custom-scrollbar">
          {documents.length === 0 ? (
            <div className="p-6 text-center text-xs text-on-surface-variant opacity-60">
              No files indexed yet. Click "Upload" to add files.
            </div>
          ) : (
            documents.map((doc, idx) => {
              const ext = doc.split('.').pop().toLowerCase();
              return (
                <div 
                  key={idx} 
                  className="p-4 border-b border-outline-variant flex items-start gap-3 hover:bg-surface-container-high transition-colors group relative"
                >
                  <span className={`material-symbols-outlined ${ext === 'pdf' ? 'text-primary' : 'text-tertiary'}`} style={{ fontSize: "20px" }}>
                    {ext === 'pdf' ? 'description' : 'article'}
                  </span>
                  <div className="flex-grow min-w-0">
                    <p className="text-sm font-medium truncate pr-6 text-on-surface" title={doc}>
                      {doc}
                    </p>
                    <p className="text-[10px] text-on-surface-variant mt-1 italic">Active context</p>
                  </div>
                  <button 
                    onClick={() => onDelete(doc)}
                    className="absolute right-4 top-4 opacity-0 group-hover:opacity-100 material-symbols-outlined text-error hover:scale-110 transition-all" 
                    style={{ fontSize: "18px" }}
                  >
                    delete
                  </button>
                </div>
              );
            })
          )}

          {/* Quick upload trigger */}
          <div 
            onClick={triggerFileSelect}
            className="p-8 flex flex-col items-center justify-center text-center opacity-40 hover:opacity-75 transition-opacity cursor-pointer border-t border-b border-dashed border-outline-variant m-4"
          >
            <span className="material-symbols-outlined mb-2" style={{ fontSize: "36px" }}>cloud_upload</span>
            <p className="text-[11px] font-medium">Click to upload more files</p>
          </div>
          
          {error && (
            <div className="px-4 py-2 text-error text-xs text-center font-medium bg-error-container/30">
              {error}
            </div>
          )}
          {uploading && (
            <div className="px-4 py-2 text-primary text-xs text-center font-medium bg-primary-container/20 animate-pulse">
              Indexing file...
            </div>
          )}
        </div>

        {/* Token capacity metrics */}
        <div className="p-4 bg-surface-container-high border-t border-outline-variant mt-auto">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] font-bold">TOKENS REMAINING</span>
            <span className="text-[10px] font-bold">84%</span>
          </div>
          <div className="w-full h-1 bg-outline-variant">
            <div className="bg-primary h-full w-[84%]"></div>
          </div>
        </div>
      </div>
    );
  }

  // Render Full Library Page Variant
  return (
    <div className="p-6 md:p-10 space-y-8 max-w-7xl mx-auto w-full">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        multiple
        accept=".pdf,.txt,.md"
      />

      {/* Welcome/Stats Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-32px font-light text-on-surface mb-2">Team Library</h2>
          <p className="text-on-surface-variant text-sm max-w-xl">
            Central repository for all documents used for RAG indexing. Managed shared knowledge base for enterprise-wide queries.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="bg-surface-container px-4 py-2 border-l-4 border-primary min-w-[120px]">
            <p className="text-[10px] uppercase font-semibold text-on-surface-variant">Total Docs</p>
            <p className="text-xl font-medium">{documents.length}</p>
          </div>
          <div className="bg-surface-container px-4 py-2 border-l-4 border-tertiary min-w-[120px]">
            <p className="text-[10px] uppercase font-semibold text-on-surface-variant">Indexed</p>
            <p className="text-xl font-medium">{documents.length}</p>
          </div>
        </div>
      </div>

      {/* Upload Area */}
      <div 
        id="drop-zone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
        className={`border-2 border-dashed border-outline-variant bg-surface-container-low p-10 text-center transition-all duration-200 cursor-pointer hover:border-primary ${
          dragging ? "bg-primary-container/20 border-primary" : ""
        }`}
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-primary-container text-primary flex items-center justify-center mb-2">
            <span className="material-symbols-outlined text-4xl">cloud_upload</span>
          </div>
          <div>
            <p className="text-lg font-medium text-on-surface">
              {uploading ? "Indexing your document..." : "Drag and drop files here"}
            </p>
            <p className="text-sm text-on-surface-variant mb-6">or click to browse files on your computer</p>
          </div>
          <div className="flex gap-3">
            <button className="bg-primary text-on-primary px-8 py-3 text-sm font-medium hover:bg-opacity-90 active:scale-95 transition-all">
              {uploading ? "Uploading..." : "Browse Files"}
            </button>
          </div>
          <p className="text-xs text-outline mt-2">PDF, TXT, or Markdown up to 50MB each.</p>
          {error && (
            <div className="mt-2 text-error text-xs font-semibold bg-error-container px-3 py-1 rounded">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Document List Table */}
      <div className="bg-surface border border-outline-variant p-4">
        <div className="flex justify-between items-center py-2 border-b border-outline-variant mb-4">
          <h3 className="text-base font-semibold">Document Repository</h3>
          <div className="flex gap-2">
            <button className="p-2 hover:bg-surface-container text-on-surface-variant"><span className="material-symbols-outlined text-sm">filter_list</span></button>
            <button className="p-2 hover:bg-surface-container text-on-surface-variant"><span className="material-symbols-outlined text-sm">download</span></button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant">
                <th className="px-4 py-3 text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider w-1/2">File Name</th>
                <th className="px-4 py-3 text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-[12px] font-semibold text-on-surface-variant uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-4 py-8 text-center text-on-surface-variant">
                    No documents uploaded yet. Browse or drop files above to populate the library.
                  </td>
                </tr>
              ) : (
                documents.map((doc, idx) => {
                  const ext = doc.split('.').pop().toUpperCase();
                  return (
                    <tr key={idx} className="border-b border-outline-variant hover:bg-surface-container transition-colors group">
                      <td className="px-4 py-4 flex items-center gap-3">
                        <span className="material-symbols-outlined text-primary">description</span>
                        <span className="font-medium text-on-surface truncate">{doc}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="px-2 py-0.5 bg-surface-container-highest text-[10px] font-bold">
                          {ext}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2 text-tertiary">
                          <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                            check_circle
                          </span>
                          <span className="text-xs font-semibold">Indexed</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <button 
                          onClick={() => onDelete(doc)}
                          className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-all rounded"
                        >
                          <span className="material-symbols-outlined text-sm">close</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        <div className="py-4 px-4 flex justify-between items-center text-xs text-on-surface-variant border-t border-outline-variant mt-4">
          <span>Showing {documents.length} of {documents.length} documents</span>
          <div className="flex gap-1">
            <button className="w-8 h-8 flex items-center justify-center bg-surface-container-low hover:bg-surface-container-high" disabled>
              <span className="material-symbols-outlined text-sm">chevron_left</span>
            </button>
            <button className="w-8 h-8 flex items-center justify-center bg-primary text-on-primary font-bold">1</button>
            <button className="w-8 h-8 flex items-center justify-center bg-surface-container-low hover:bg-surface-container-high" disabled>
              <span className="material-symbols-outlined text-sm">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bento Grid Section (Contextual Insights) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-surface-container-low p-6 flex flex-col justify-between border-l-2 border-primary">
          <div>
            <h4 className="font-semibold mb-2">Indexing Performance</h4>
            <p className="text-sm text-on-surface-variant">
              Vector indexing processes are running at optimal performance. Text embedding conversions are done automatically in real-time.
            </p>
          </div>
          <div className="mt-8 h-32 flex items-end gap-1">
            <div className="w-full bg-primary-container h-[40%]"></div>
            <div className="w-full bg-primary-container h-[55%]"></div>
            <div className="w-full bg-primary-container h-[70%]"></div>
            <div className="w-full bg-primary-container h-[65%]"></div>
            <div className="w-full bg-primary-container h-[85%]"></div>
            <div className="w-full bg-primary-container h-[75%]"></div>
            <div className="w-full bg-primary-container h-[95%]"></div>
            <div className="w-full bg-primary-container h-[90%]"></div>
          </div>
        </div>
        
        <div className="bg-on-surface p-6 text-inverse-on-surface flex flex-col justify-between">
          <div>
            <span className="material-symbols-outlined text-primary text-3xl mb-4">auto_awesome</span>
            <h4 className="font-semibold mb-2">Smart Insights</h4>
            <p className="text-sm text-surface-container-highest mb-6">
              Documents are converted to 1024-dimensional vectors using Mistral AI embeddings, enabling context-aware semantic search.
            </p>
          </div>
          <button className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline self-start">
            Review Details
            <span class="material-symbols-outlined text-sm">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
}
