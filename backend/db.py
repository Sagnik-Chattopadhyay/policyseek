import os
from qdrant_client import QdrantClient
from dotenv import load_dotenv

load_dotenv()

COLLECTION_NAME = os.environ.get("QDRANT_COLLECTION", "enterprise_documents")

qdrant_url = os.environ.get("QDRANT_URL")
qdrant_api_key = os.environ.get("QDRANT_API_KEY")

if qdrant_url:
    qdrant_client = QdrantClient(url=qdrant_url, api_key=qdrant_api_key)
else:
    db_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "qdrant_db")
    qdrant_client = QdrantClient(path=db_path)
