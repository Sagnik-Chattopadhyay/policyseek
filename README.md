# Enterprise Document Q&A Assistant

A RAG (Retrieval-Augmented Generation) assistant that answers natural-language
questions about enterprise documents — sample insurance policies and banking
terms — with inline citations back to the source document and section.

Built as a single-service deployment: FastAPI serves both the API and the
built React frontend, so it runs as one Render web service on the free tier.

## Architecture

- **Backend**: FastAPI (Python) — `/api/ask` endpoint runs retrieval + generation
- **Embeddings + LLM**: Gemini API (`text-embedding-004` + `gemini-2.0-flash`) — no local model weights, keeps RAM usage low
- **Vector store**: Qdrant Cloud (free tier) — external, so data survives Render's ephemeral disk and instance sleep/wake cycles
- **Frontend**: React + Vite, built to static files and served by FastAPI

## Prerequisites

1. A [Google AI Studio](https://aistudio.google.com/) API key (`GEMINI_API_KEY`)
2. A free [Qdrant Cloud](https://cloud.qdrant.io/) cluster — grab its URL and API key

## Local setup

```bash
# Backend
cd backend
pip install -r requirements.txt
export GEMINI_API_KEY=your_key
export QDRANT_URL=your_qdrant_url
export QDRANT_API_KEY=your_qdrant_key

# One-time: embed the sample documents into Qdrant
python ingest.py

# Run the API
uvicorn main:app --reload --port 8000
```

```bash
# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` — the Vite dev server proxies `/api` calls to
the FastAPI backend on port 8000.

## Deploying to Render (single service)

1. Push this repo to GitHub.
2. On Render: **New → Web Service**, connect the repo. Render will detect `render.yaml` automatically.
3. In the Render dashboard, set the environment variables: `GEMINI_API_KEY`, `QDRANT_URL`, `QDRANT_API_KEY`.
4. After the first deploy, run `python backend/ingest.py` once (locally, pointed at your Qdrant Cloud instance) to populate the vector store — it only needs to be done once since Qdrant Cloud is external and persistent.
5. Visit the Render URL — FastAPI serves the built frontend directly, so there's only one URL for the whole app.

**Note on free tier behavior**: Render's free web services sleep after 15
minutes of inactivity. The first request after idling may take 20–30 seconds
to wake the instance — this is expected, not a bug.

## Sample documents

Two mock documents are included in `documents/`:
- `Acme_Premium_Insurance_Policy.txt` — home insurance policy with numbered clauses
- `Apex_Bank_Savings_Terms.txt` — savings account terms and conditions

Both are entirely fictional, generated to demonstrate section-level citation
and retrieval rather than sourced from any real company.

## Example questions to try

- "What is the grace period for a missed insurance premium payment?"
- "How much can I withdraw daily with a Platinum Debit Card?"
- "Is flood damage covered under the standard home insurance policy?"
- "What happens if my savings account has no transactions for 12 months?"
