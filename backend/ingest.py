import os
import uuid
import sys
import fitz
from qdrant_client.http import models

try:
    from mistralai import Mistral
    has_new_sdk = True
except ImportError:
    has_new_sdk = False
    try:
        from mistralai.client import MistralClient
        from mistralai.models.chat_completion import ChatMessage
    except ImportError:
        pass

class MistralAdapter:
    def __init__(self, api_key):
        self.api_key = api_key
        if has_new_sdk:
            self.client = Mistral(api_key=api_key)
        else:
            self.client = MistralClient(api_key=api_key)
            
    @property
    def embeddings(self):
        class EmbeddingsAdapter:
            def __init__(self, parent):
                self.parent = parent
            def create(self, model, inputs, **kwargs):
                if has_new_sdk:
                    return self.parent.client.embeddings.create(model=model, inputs=inputs, **kwargs)
                else:
                    return self.parent.client.embeddings(model=model, input=inputs, **kwargs)
        return EmbeddingsAdapter(self)

    @property
    def chat(self):
        class ChatAdapter:
            def __init__(self, parent):
                self.parent = parent
            def complete(self, model, messages, **kwargs):
                if has_new_sdk:
                    return self.parent.client.chat.complete(model=model, messages=messages, **kwargs)
                else:
                    old_messages = [
                        ChatMessage(role=msg["role"], content=msg["content"])
                        for msg in messages
                    ]
                    return self.parent.client.chat(model=model, messages=old_messages, **kwargs)
        return ChatAdapter(self)

from dotenv import load_dotenv

# Load env variables from .env if present
load_dotenv()

# Initialize Mistral Client
mistral_api_key = os.environ.get("MISTRAL_API_KEY")
try:
    if mistral_api_key:
        mistral_client = MistralAdapter(api_key=mistral_api_key)
    else:
        print("Warning: MISTRAL_API_KEY is not set.")
        mistral_client = None
except Exception as e:
    print(f"Warning: Failed to initialize Mistral client. Error: {e}")
    mistral_client = None

# Use the shared Qdrant client to avoid local storage lock conflicts
from backend.db import qdrant_client, COLLECTION_NAME

def setup_collection():
    """Ensure the Qdrant collection exists with appropriate config."""
    # Check if collection already exists
    collections = qdrant_client.get_collections().collections
    exists = any(c.name == COLLECTION_NAME for c in collections)
    
    if exists:
        print(f"Collection '{COLLECTION_NAME}' already exists. Re-creating to clear old index...")
        qdrant_client.delete_collection(COLLECTION_NAME)
        
    qdrant_client.create_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=models.VectorParams(
            size=1024,  # Mistral mistral-embed produces 1024-dim vectors
            distance=models.Distance.COSINE
        )
    )
    print(f"Collection '{COLLECTION_NAME}' created successfully.")

def chunk_text(text, chunk_size=750, overlap=150):
    """Split text into chunks with a sliding window."""
    chunks = []
    if not text:
        return chunks
        
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start += (chunk_size - overlap)
    return chunks

def process_pdf(file_path):
    """Extract page-by-page text from PDF and chunk it."""
    doc = fitz.open(file_path)
    filename = os.path.basename(file_path)
    all_chunks = []
    
    for page_idx in range(len(doc)):
        page_num = page_idx + 1
        page = doc[page_idx]
        page_text = page.get_text() or ""
        page_text = page_text.strip()
        
        if not page_text:
            continue
            
        page_chunks = chunk_text(page_text)
        for chunk in page_chunks:
            all_chunks.append({
                "document_name": filename,
                "page_number": page_num,
                "text": chunk.strip()
            })
            
    doc.close()
    return all_chunks

def process_txt(file_path):
    """Process a standard text file."""
    with open(file_path, "r", encoding="utf-8") as f:
        text = f.read()
    
    filename = os.path.basename(file_path)
    chunks = chunk_text(text)
    return [
        {
            "document_name": filename,
            "page_number": 1,
            "text": chunk.strip()
        }
        for chunk in chunks
    ]

import time

def get_embedding(text):
    """Call Mistral's embedding API with retry logic."""
    if not mistral_client:
        raise ValueError("Mistral API client is not configured. Please set MISTRAL_API_KEY environment variable.")
        
    max_retries = 5
    backoff = 1.0
    for attempt in range(max_retries):
        try:
            response = mistral_client.embeddings.create(
                model="mistral-embed",
                inputs=[text]
            )
            return response.data[0].embedding
        except Exception as e:
            if "429" in str(e) or "rate_limited" in str(e) or "rate limit" in str(e).lower():
                if attempt < max_retries - 1:
                    print(f"Rate limit hit. Retrying in {backoff} seconds...")
                    time.sleep(backoff)
                    backoff *= 2.0
                    continue
            raise e

def ingest_document(file_path):
    """Process, embed, and store a document in Qdrant."""
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        return False
        
    ext = os.path.splitext(file_path)[1].lower()
    print(f"Parsing {file_path}...")
    
    if ext == ".pdf":
        chunks = process_pdf(file_path)
    elif ext in [".txt", ".md"]:
        chunks = process_txt(file_path)
    else:
        print(f"Unsupported file format: {ext}")
        return False
        
    if not chunks:
        print(f"No text extracted from {file_path}")
        return False
        
    print(f"Generated {len(chunks)} text chunks. Generating embeddings and uploading to Qdrant...")
    
    points = []
    for idx, chunk in enumerate(chunks):
        try:
            # Get embedding for chunk text
            vector = get_embedding(chunk["text"])
            
            # Prepare point for Qdrant
            point_id = str(uuid.uuid4())
            points.append(
                models.PointStruct(
                    id=point_id,
                    vector=vector,
                    payload=chunk
                )
            )
            
            # Print periodic progress
            if (idx + 1) % 10 == 0:
                print(f"Embedded {idx + 1}/{len(chunks)} chunks...")
                
        except Exception as e:
            print(f"Error embedding chunk {idx} of {chunk['document_name']}: {e}")
            
    if points:
        qdrant_client.upsert(
            collection_name=COLLECTION_NAME,
            points=points
        )
        print(f"Successfully indexed '{os.path.basename(file_path)}' ({len(points)} chunks).")
        return True
    return False

def run_ingestion():
    """Scan documents folder and ingest all files."""
    if not mistral_client:
        print("CRITICAL: MISTRAL_API_KEY environment variable is not set. Ingestion cannot proceed.")
        sys.exit(1)
        
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    docs_dir = os.path.join(project_root, "documents")
    
    if not os.path.exists(docs_dir):
        print(f"Documents directory '{docs_dir}' does not exist. Creating it...")
        os.makedirs(docs_dir, exist_ok=True)
        print("Please place PDF or TXT documents inside the 'documents/' directory.")
        return
        
    setup_collection()
    
    files = [f for f in os.listdir(docs_dir) if f.lower().endswith(('.pdf', '.txt', '.md'))]
    if not files:
        print(f"No documents found in {docs_dir}. Generating mock files first...")
        # Try to run generate_mock_docs from within script
        try:
            from generate_mock_docs import create_insurance_policy, create_banking_terms
            create_insurance_policy(os.path.join(docs_dir, "Acme_Premium_Insurance_Policy.pdf"))
            create_banking_terms(os.path.join(docs_dir, "Apex_Bank_Savings_Terms.pdf"))
            files = [f for f in os.listdir(docs_dir) if f.lower().endswith(('.pdf', '.txt', '.md'))]
            print(f"Generated mock documents: {files}")
        except Exception as e:
            print(f"Failed to generate mock documents programmatically: {e}")
            return
            
    success_count = 0
    for file in files:
        file_path = os.path.join(docs_dir, file)
        if ingest_document(file_path):
            success_count += 1
            
    print(f"\nIngestion completed. Successfully indexed {success_count}/{len(files)} files.")

if __name__ == "__main__":
    run_ingestion()
