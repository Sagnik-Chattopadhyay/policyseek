import os
import shutil
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from qdrant_client.http import models

# Import from local modules
from backend.rag import ask_question
from backend.ingest import ingest_document
from backend.db import qdrant_client, COLLECTION_NAME

app = FastAPI(title="Enterprise Document Q&A System API")

# Enable CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str

@app.post("/api/chat")
async def chat(request: ChatRequest):
    """Executes the RAG pipeline for a user question."""
    if not request.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    return ask_question(request.message)

@app.get("/api/documents")
async def list_documents():
    """Retrieves list of unique document names indexed in Qdrant."""
    try:
        # Check if collection exists
        collections = qdrant_client.get_collections().collections
        exists = any(c.name == COLLECTION_NAME for c in collections)
        if not exists:
            return {"documents": []}

        # Scroll points to gather unique document names from payloads
        points = qdrant_client.scroll(
            collection_name=COLLECTION_NAME,
            limit=100,
            with_payload=True,
            with_vectors=False
        )[0]
        
        docs = []
        seen = set()
        for p in points:
            if p.payload and "document_name" in p.payload:
                doc = p.payload["document_name"]
                if doc not in seen:
                    seen.add(doc)
                    docs.append(doc)
                    
        return {"documents": docs}
    except Exception as e:
        return {"documents": [], "error": str(e)}

@app.post("/api/upload")
async def upload_document(file: UploadFile = File(...)):
    """Uploads, chunks, embeds, and indexes a PDF/TXT document."""
    # Validate extension
    filename = file.filename
    ext = os.path.splitext(filename)[1].lower()
    if ext not in [".pdf", ".txt", ".md"]:
        raise HTTPException(status_code=400, detail="Only PDF, TXT, or MD files are supported")
        
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    docs_dir = os.path.join(project_root, "documents")
    os.makedirs(docs_dir, exist_ok=True)
    
    file_path = os.path.join(docs_dir, filename)
    
    # Save the file locally
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file locally: {str(e)}")
        
    # Process and index the document
    try:
        success = ingest_document(file_path)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to parse or index document content")
            
        return {"success": True, "filename": filename, "message": "Document indexed successfully"}
    except Exception as e:
        # Clean up file on failure
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/documents/{filename}")
async def delete_document(filename: str):
    """Deletes a document from the Qdrant vector index."""
    try:
        # Delete from Qdrant by filtering on document_name
        qdrant_client.delete(
            collection_name=COLLECTION_NAME,
            points_selector=models.Filter(
                must=[
                    models.FieldCondition(
                        key="document_name",
                        match=models.MatchValue(value=filename)
                    )
                ]
            )
        )
        
        # Clean up local file in documents/ if exists
        project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        file_path = os.path.join(project_root, "documents", filename)
        if os.path.exists(file_path):
            os.remove(file_path)
            
        return {"success": True, "message": f"Document '{filename}' deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete document: {str(e)}")

# Mount Vite frontend static assets if available
project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
frontend_dist = os.path.join(project_root, "frontend", "dist")

if os.path.exists(frontend_dist):
    app.mount("/assets", StaticFiles(directory=os.path.join(frontend_dist, "assets")), name="assets")
    
    @app.get("/")
    async def serve_index():
        return FileResponse(os.path.join(frontend_dist, "index.html"))
        
    @app.get("/{catchall:path}")
    async def serve_catchall(catchall: str):
        # Fallback to SPA index.html for page refreshes
        index_path = os.path.join(frontend_dist, "index.html")
        if os.path.exists(index_path):
            return FileResponse(index_path)
        raise HTTPException(status_code=404, detail="Page not found")
else:
    @app.get("/")
    async def home_fallback():
        return {"status": "running", "message": "API is online. Please build React frontend under frontend/ to access the UI."}
