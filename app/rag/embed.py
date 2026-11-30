import os
import re
import threading
from pathlib import Path
from typing import Any, Dict, List, Optional

import chromadb
from chromadb.config import Settings

from app.config import (
    CHROMA_DIR,
    EMBEDDING_BACKEND,
    EMBEDDING_MODEL_DIR,
    HF_HUB_OFFLINE,
)

_embed_lock = threading.Lock()
_embed_model = None
_chroma_client = None


def get_chroma_client():
    global _chroma_client
    if _chroma_client is None:
        with _embed_lock:
            if _chroma_client is None:
                CHROMA_DIR.mkdir(parents=True, exist_ok=True)
                _chroma_client = chromadb.PersistentClient(
                    path=str(CHROMA_DIR),
                    settings=Settings(anonymized_telemetry=False, allow_reset=True),
                )
    return _chroma_client


def get_embedding_model():
    """Lazy loader for sentence-transformers embedding model."""
    global _embed_model
    if _embed_model is None:
        with _embed_lock:
            if _embed_model is None:
                model_name = "BAAI/bge-small-en-v1.5"
                if EMBEDDING_MODEL_DIR and Path(EMBEDDING_MODEL_DIR).exists():
                    model_path = EMBEDDING_MODEL_DIR
                else:
                    model_path = model_name
                from sentence_transformers import SentenceTransformer
                _embed_model = SentenceTransformer(model_path)
    return _embed_model


def contextualize_legal_text(text: str, is_query: bool = False) -> str:
    """
    Contextual legal embedding transformation.
    Binds compound multi-word Indian legal collocations (e.g. 'traffic chalan')
    into unified contextual semantic entities, disambiguating them from
    divergent domains (e.g. human trafficking in Art 23, or land revenue chalans).
    """
    if not text:
        return ""
    low = text.lower()

    # 1. Road Traffic Challan / Motor Vehicle violations
    is_traffic_challan = bool(re.search(
        r"\b(traffic\s*(?:chalan|challan|e-?challan|fine|ticket|penalty|police|violation)|e-?challan|speeding\s*challan|helmet\s*challan|signal\s*jumping|red\s*light\s*challan|driving\s*license\s*challan)\b",
        low,
    ))
    if is_traffic_challan:
        ctx = "[Domain: Motor Vehicles Act 1988 | Road Traffic Enforcement | Vehicle E-Challan Penalty | Compounding of Traffic Offences; Exclude: Human Trafficking, Land Revenue]"
        if is_query:
            return f"Represent this Indian legal query: {ctx} {text} motor vehicle road traffic violation e-challan fine"
        return f"{ctx} {text}"

    # 2. Human Trafficking / Forced Labour (Article 23)
    is_human_trafficking = bool(re.search(
        r"\b(human\s*trafficking|trafficking\s*in\s*persons|trafficking\s*in\s*human|traffic\s*in\s*human|begar|forced\s*labour|immoral\s*traffic|bonded\s*labour)\b",
        low,
    ))
    if is_human_trafficking:
        ctx = "[Domain: Article 23 Constitution of India | Fundamental Rights | Prohibition of Traffic in Human Beings and Forced Labour; Exclude: Motor Vehicle Road Traffic]"
        if is_query:
            return f"Represent this Indian legal query: {ctx} {text} constitutional prohibition of human trafficking and forced labour begar"
        return f"{ctx} {text}"

    # 3. Land / Property / Treasury Challan
    is_land_challan = bool(re.search(
        r"\b(land\s*(?:chalan|challan)|revenue\s*(?:chalan|challan)|treasury\s*(?:chalan|challan)|property\s*tax\s*(?:chalan|challan)|mutation\s*(?:chalan|challan)|challan\s*form)\b",
        low,
    ))
    if is_land_challan:
        ctx = "[Domain: Land Revenue Administration | Property Registration Treasury Challan | Mutation Fee Deposit; Exclude: Traffic Police Vehicle Penalty]"
        if is_query:
            return f"Represent this Indian legal query: {ctx} {text} land revenue treasury deposit challan mutation receipt"
        return f"{ctx} {text}"

    # 4. Residential Tenancy & Security Deposit
    is_tenancy_deposit = bool(re.search(
        r"\b(security\s*deposit|rental\s*deposit|landlord\s*deposit|rent\s*deposit|tenant\s*eviction)\b",
        low,
    ))
    if is_tenancy_deposit:
        ctx = "[Domain: Residential Tenancy | Transfer of Property Act 1882 | Consumer Protection Act | Security Deposit Refund]"
        if is_query:
            return f"Represent this Indian legal query: {ctx} {text} residential tenancy agreement security deposit refund"
        return f"{ctx} {text}"

    # Default representation
    if is_query:
        return f"Represent this Indian legal query for retrieving verified constitutional articles and court precedents: {text}"
    return text


def embed_texts(texts: List[str], is_query: bool = False) -> List[List[float]]:
    """Encodes texts into normalized vectors using contextual legal transformation."""
    if not texts:
        return []
    model = get_embedding_model()
    processed_texts = [contextualize_legal_text(t, is_query=is_query) for t in texts]
    vectors = model.encode(processed_texts, normalize_embeddings=True, show_progress_bar=False)
    return vectors.tolist()


def get_or_create_collection(name: str):
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=name,
        metadata={"hnsw:space": "cosine"},
    )


def index_lawyer_profile(
    lawyer_id: str,
    full_name: str,
    bar_enrollment_no: str,
    state_bar_council: str,
    primary_practice_area: str,
    primary_court: str,
    contact_phone: str = "",
    email: str = "",
    bio: str = "",
) -> None:
    collection = get_or_create_collection("lawyers_db")
    doc_text = (
        f"Advocate {full_name}. Bar Enrollment: {bar_enrollment_no}. State Bar: {state_bar_council}. "
        f"Practice Area: {primary_practice_area}. Court: {primary_court}. Bio: {bio}"
    )
    vector = embed_texts([doc_text], is_query=False)[0]
    collection.upsert(
        ids=[lawyer_id],
        embeddings=[vector],
        documents=[doc_text],
        metadatas=[{
            "lawyer_id": lawyer_id,
            "full_name": full_name,
            "bar_enrollment_no": bar_enrollment_no,
            "state_bar_council": state_bar_council,
            "primary_practice_area": primary_practice_area,
            "primary_court": primary_court,
            "contact_phone": contact_phone,
            "email": email,
        }],
    )


def search_lawyers_vector(query: str, limit: int = 10) -> List[Dict[str, Any]]:
    collection = get_or_create_collection("lawyers_db")
    if collection.count() == 0:
        return []
    query_vector = embed_texts([query], is_query=True)[0]
    res = collection.query(
        query_embeddings=[query_vector],
        n_results=min(limit, collection.count()),
        include=["metadatas", "distances", "documents"],
    )
    results = []
    if res and res["ids"] and len(res["ids"][0]) > 0:
        for i, lid in enumerate(res["ids"][0]):
            meta = res["metadatas"][0][i] if res["metadatas"] else {}
            dist = res["distances"][0][i] if res["distances"] else 1.0
            score = max(0.0, min(1.0, 1.0 - dist))
            results.append({
                "lawyer_id": lid,
                "score": round(score, 3),
                **meta,
            })
    return results
