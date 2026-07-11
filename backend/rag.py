import os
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

# Load env variables
load_dotenv()

# Initialize Mistral Client
mistral_api_key = os.environ.get("MISTRAL_API_KEY")
try:
    if mistral_api_key:
        mistral_client = MistralAdapter(api_key=mistral_api_key)
    else:
        mistral_client = None
except Exception as e:
    mistral_client = None

# Use the shared Qdrant client to avoid local storage lock conflicts
from backend.db import qdrant_client, COLLECTION_NAME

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
                    time.sleep(backoff)
                    backoff *= 2.0
                    continue
            raise e

def retrieve_context(query, limit=4):
    """Retrieve top matches from Qdrant using vector similarity."""
    # 1. Check if collection exists and has points
    try:
        collections = qdrant_client.get_collections().collections
        exists = any(c.name == COLLECTION_NAME for c in collections)
        if not exists:
            return []
    except Exception:
        return []
        
    # 2. Get embedding for the query
    query_vector = get_embedding(query)
    
    # 3. Search Qdrant
    search_results = qdrant_client.query_points(
        collection_name=COLLECTION_NAME,
        query=query_vector,
        limit=limit
    )
    
    # 4. Format outputs
    contexts = []
    for hit in search_results.points:
        contexts.append({
            "text": hit.payload.get("text"),
            "document_name": hit.payload.get("document_name"),
            "page_number": hit.payload.get("page_number"),
            "score": hit.score
        })
    return contexts

def generate_grounded_answer(query, context_chunks):
    """Formulate a response with citations using Mistral."""
    if not mistral_client:
        return "Mistral API client not initialized. Set MISTRAL_API_KEY to enable.", []
        
    if not context_chunks:
        return "I don't have any uploaded documents to search from. Please upload documents in the sidebar first.", []

    # Format the sources list for the system prompt
    sources_text = ""
    for idx, chunk in enumerate(context_chunks):
        sources_text += f"[{idx + 1}] Document: {chunk['document_name']}, Page: {chunk['page_number']}\n"
        sources_text += f"Content: {chunk['text']}\n\n"

    # Define the system instruction
    system_instruction = (
        "You are an expert enterprise document assistant. Your task is to answer the user's question "
        "using ONLY the provided document sources. \n"
        "Your answers must be completely factual, accurate, and grounded strictly in the provided sources. "
        "For each statement or fact you mention, you MUST cite the source by appending its bracketed number, "
        "e.g., [1] or [2], at the end of the sentence or clause. Do not cite if the source does not support the statement.\n"
        "If the provided sources do not contain enough information to answer the question, state: "
        "'I cannot find sufficient information in the loaded documents to answer this question.' "
        "Do not make up facts or extrapolate outside of what is explicitly stated in the sources."
    )

    # Prepare prompt contents
    prompt = f"Sources:\n{sources_text}\nUser Question: {query}\n\nAnswer:"

    # Call Mistral API
    response = mistral_client.chat.complete(
        model="mistral-small-latest",
        messages=[
            {"role": "system", "content": system_instruction},
            {"role": "user", "content": prompt}
        ],
        temperature=0.2
    )

    # Compile the citations actually returned or matches retrieved
    return response.choices[0].message.content, context_chunks

def ask_question(query):
    """Main entrypoint combining retrieval and generation."""
    try:
        contexts = retrieve_context(query)
        answer, citations = generate_grounded_answer(query, contexts)
        return {
            "answer": answer,
            "citations": citations
        }
    except Exception as e:
        return {
            "answer": f"An error occurred while processing your request: {str(e)}",
            "citations": []
        }

if __name__ == "__main__":
    # Test query
    import sys
    test_query = "What is the deductible for Acme insurance?"
    if len(sys.argv) > 1:
        test_query = " ".join(sys.argv[1:])
        
    print(f"Testing RAG with query: '{test_query}'...")
    res = ask_question(test_query)
    print("\nAnswer:")
    print(res["answer"])
    print("\nCitations:")
    for idx, c in enumerate(res["citations"]):
        print(f"[{idx+1}] {c['document_name']} (Page {c['page_number']}) - Score: {c['score']:.4f}")
