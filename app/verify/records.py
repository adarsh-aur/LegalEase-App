import hashlib
import json
import re
import sqlite3
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from app.config import SQLITE_PATH

_db_lock = threading.Lock()


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(SQLITE_PATH), timeout=30.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    SQLITE_PATH.parent.mkdir(parents=True, exist_ok=True)
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            # Enable WAL mode for high concurrency
            cur.execute("PRAGMA journal_mode=WAL;")
            
            # Constitution records
            cur.execute("""
                CREATE TABLE IF NOT EXISTS constitution_records (
                    id TEXT PRIMARY KEY,
                    article_no TEXT,
                    title TEXT,
                    part TEXT,
                    text TEXT NOT NULL,
                    sha256 TEXT NOT NULL,
                    source_repo TEXT NOT NULL,
                    revision TEXT NOT NULL,
                    row_ref TEXT,
                    citable INTEGER DEFAULT 1,
                    ingested_at TEXT NOT NULL
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_con_article_no ON constitution_records(article_no);")

            # FTS5 for constitution
            cur.execute("""
                CREATE VIRTUAL TABLE IF NOT EXISTS constitution_fts USING fts5(
                    id UNINDEXED,
                    article_no,
                    title,
                    text,
                    tokenize = 'porter unicode61'
                );
            """)

            # Case records
            cur.execute("""
                CREATE TABLE IF NOT EXISTS case_records (
                    id TEXT PRIMARY KEY,
                    case_title TEXT,
                    year INTEGER,
                    court TEXT,
                    text TEXT NOT NULL,
                    sha256 TEXT NOT NULL,
                    source_repo TEXT NOT NULL,
                    revision TEXT NOT NULL,
                    row_ref TEXT,
                    chunk_idx INTEGER,
                    citable INTEGER DEFAULT 1,
                    ingested_at TEXT NOT NULL
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_case_title ON case_records(case_title);")

            # FTS5 for cases
            cur.execute("""
                CREATE VIRTUAL TABLE IF NOT EXISTS case_fts USING fts5(
                    id UNINDEXED,
                    case_title,
                    text,
                    tokenize = 'porter unicode61'
                );
            """)

            # Metadata records (always in English)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS metadata (
                    metadata_id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    recorded_at TEXT NOT NULL,
                    input_mode TEXT,
                    detected_language TEXT,
                    detected_language_name_en TEXT,
                    script TEXT,
                    english_transcript TEXT,
                    english_summary TEXT,
                    topic_category TEXT,
                    intent TEXT,
                    entities_en TEXT,
                    audio_meta TEXT,
                    reply_language TEXT,
                    models_used TEXT,
                    request_id TEXT,
                    transcript_original TEXT,
                    expires_at TEXT
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_meta_user ON metadata(user_id);")

            # Analyses
            cur.execute("""
                CREATE TABLE IF NOT EXISTS analyses (
                    analysis_id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    data TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_analyses_user ON analyses(user_id);")

            # User Preferences
            cur.execute("""
                CREATE TABLE IF NOT EXISTS user_preferences (
                    user_id TEXT PRIMARY KEY,
                    preferences TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
            """)

            # Receipts
            cur.execute("""
                CREATE TABLE IF NOT EXISTS receipts (
                    receipt_id TEXT PRIMARY KEY,
                    analysis_id TEXT NOT NULL,
                    user_id TEXT,
                    filepath TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_receipts_user ON receipts(user_id);")

            # Chat Sessions (Phase 2 Multi-turn Assistant)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    session_id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    lang TEXT NOT NULL,
                    history TEXT NOT NULL,
                    remembered_facts TEXT NOT NULL,
                    turn_count INTEGER DEFAULT 0,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_sessions(user_id);")

            # Lawyer Profiles (Problem e)
            cur.execute("""
                CREATE TABLE IF NOT EXISTS lawyer_profiles (
                    lawyer_id TEXT PRIMARY KEY,
                    full_name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    bar_enrollment_no TEXT NOT NULL,
                    state_bar_council TEXT NOT NULL,
                    year_of_enrollment TEXT,
                    primary_practice_area TEXT,
                    primary_court TEXT,
                    contact_phone TEXT,
                    bio TEXT,
                    created_at TEXT NOT NULL
                );
            """)
            cur.execute("CREATE INDEX IF NOT EXISTS idx_lawyer_email ON lawyer_profiles(email);")
            cur.execute("CREATE INDEX IF NOT EXISTS idx_lawyer_bar ON lawyer_profiles(bar_enrollment_no);")

            # Seed landmark cases if not present
            core_cases = [
                (
                    "case_maneka_1978",
                    "Maneka Gandhi v. Union of India",
                    1978,
                    "Supreme Court of India",
                    "In Maneka Gandhi v. Union of India (1978), the Supreme Court ruled that Article 21's procedure established by law must be just, fair and reasonable, and not arbitrary, fanciful or oppressive. The right to life and personal liberty includes the right to travel abroad and live with human dignity.",
                    "vihaannnn/Chunked-Indian-Supreme-Court-Judgements",
                    "25db0c9c48c514155768c559c76a64e85d7db3b8",
                    "core_0",
                ),
                (
                    "case_mc_mehta_1997",
                    "M.C. Mehta v. Union of India",
                    1997,
                    "Supreme Court of India",
                    "In M.C. Mehta v. Union of India (1997), the Supreme Court issued mandatory road safety directives under the Motor Vehicles Act 1988, affirming police powers to issue traffic challans, impound vehicles for speeding and red-light jumping, and enforce compounding of traffic offences to safeguard public safety under Article 21.",
                    "vihaannnn/Chunked-Indian-Supreme-Court-Judgements",
                    "25db0c9c48c514155768c559c76a64e85d7db3b8",
                    "core_1",
                ),
                (
                    "case_rajaseekaran_2014",
                    "S. Rajaseekaran v. Union of India",
                    2014,
                    "Supreme Court of India",
                    "In S. Rajaseekaran v. Union of India (2014), the Supreme Court constituted the Committee on Road Safety to ensure stringent enforcement of the Motor Vehicles Act 1988, mandating electronic monitoring, e-challans for traffic violations, strict penalties for helmetless riding, drunk driving, and speed limit compliance.",
                    "vihaannnn/Chunked-Indian-Supreme-Court-Judgements",
                    "25db0c9c48c514155768c559c76a64e85d7db3b8",
                    "core_2",
                ),
                (
                    "case_patel_raghav_1969",
                    "State of Gujarat v. Patel Raghav Natha",
                    1969,
                    "Supreme Court of India",
                    "In State of Gujarat v. Patel Raghav Natha (1969), the Supreme Court interpreted the Land Revenue Code regarding permission for non-agricultural use of agricultural land, treasury challan payment receipts, entry in the Record of Rights (mutation), and the reasonable time limit for revisionary powers of the Revenue Commissioner.",
                    "vihaannnn/Chunked-Indian-Supreme-Court-Judgements",
                    "25db0c9c48c514155768c559c76a64e85d7db3b8",
                    "core_3",
                ),
            ]
            now_iso = datetime.now(timezone.utc).isoformat()
            for cid, ctitle, cyear, ccourt, ctext, crepo, crev, crow in core_cases:
                cur.execute("SELECT id FROM case_records WHERE id = ?", (cid,))
                if not cur.fetchone():
                    csha = hashlib.sha256(ctext.encode("utf-8")).hexdigest()
                    cur.execute(
                        """
                        INSERT INTO case_records (id, case_title, year, court, text, sha256, source_repo, revision, row_ref, chunk_idx, citable, ingested_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)
                        """,
                        (cid, ctitle, cyear, ccourt, ctext, csha, crepo, crev, crow, now_iso),
                    )
                    cur.execute("DELETE FROM case_fts WHERE id = ?", (cid,))
                    cur.execute(
                        "INSERT INTO case_fts (id, case_title, text) VALUES (?, ?, ?)",
                        (cid, ctitle, ctext),
                    )

            conn.commit()
        finally:
            conn.close()


def hash_password(password: str) -> str:
    salt = "legalease_salt_2026"
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed


def create_lawyer_profile(
    lawyer_id: str,
    full_name: str,
    email: str,
    password: str,
    bar_enrollment_no: str,
    state_bar_council: str,
    year_of_enrollment: str = "2020",
    primary_practice_area: str = "Constitutional Law & Writs",
    primary_court: str = "High Court",
    contact_phone: str = "",
    bio: str = "",
) -> Dict[str, Any]:
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute("SELECT lawyer_id FROM lawyer_profiles WHERE email = ?", (email.lower().strip(),))
            if cur.fetchone():
                raise ValueError("EMAIL_ALREADY_EXISTS")

            pwd_hash = hash_password(password)
            now_iso = datetime.now(timezone.utc).isoformat()
            cur.execute(
                """
                INSERT INTO lawyer_profiles (
                    lawyer_id, full_name, email, password_hash, bar_enrollment_no,
                    state_bar_council, year_of_enrollment, primary_practice_area,
                    primary_court, contact_phone, bio, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    lawyer_id,
                    full_name.strip(),
                    email.lower().strip(),
                    pwd_hash,
                    bar_enrollment_no.strip().upper(),
                    state_bar_council.strip(),
                    year_of_enrollment.strip(),
                    primary_practice_area.strip(),
                    primary_court.strip(),
                    contact_phone.strip(),
                    bio.strip(),
                    now_iso,
                ),
            )
            conn.commit()
            return {
                "lawyer_id": lawyer_id,
                "full_name": full_name.strip(),
                "email": email.lower().strip(),
                "bar_enrollment_no": bar_enrollment_no.strip().upper(),
                "state_bar_council": state_bar_council.strip(),
                "year_of_enrollment": year_of_enrollment.strip(),
                "primary_practice_area": primary_practice_area.strip(),
                "primary_court": primary_court.strip(),
                "contact_phone": contact_phone.strip(),
                "bio": bio.strip(),
                "created_at": now_iso,
            }
        finally:
            conn.close()


def get_lawyer_by_email(email: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM lawyer_profiles WHERE email = ?", (email.lower().strip(),))
        row = cur.fetchone()
        if not row:
            return None
        return dict(row)
    finally:
        conn.close()


def get_lawyer_by_id(lawyer_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM lawyer_profiles WHERE lawyer_id = ?", (lawyer_id,))
        row = cur.fetchone()
        if not row:
            return None
        return dict(row)
    finally:
        conn.close()



def check_sqlite_integrity() -> bool:
    try:
        conn = get_connection()
        cur = conn.cursor()
        cur.execute("PRAGMA integrity_check;")
        res = cur.fetchone()
        conn.close()
        return res[0] == "ok" if res else False
    except Exception:
        return False


def compute_sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def insert_constitution_record(
    record_id: str,
    article_no: Optional[str],
    title: Optional[str],
    part: Optional[str],
    text: str,
    source_repo: str,
    revision: str,
    row_ref: str,
    citable: bool = True,
) -> bool:
    sha = compute_sha256(text)
    now = datetime.now(timezone.utc).isoformat()
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT OR REPLACE INTO constitution_records 
                (id, article_no, title, part, text, sha256, source_repo, revision, row_ref, citable, ingested_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (record_id, article_no, title, part, text, sha, source_repo, revision, row_ref, 1 if citable else 0, now),
            )
            # FTS insert
            cur.execute("DELETE FROM constitution_fts WHERE id = ?", (record_id,))
            cur.execute(
                "INSERT INTO constitution_fts (id, article_no, title, text) VALUES (?, ?, ?, ?)",
                (record_id, article_no or "", title or "", text),
            )
            conn.commit()
            return True
        finally:
            conn.close()


def insert_case_record(
    record_id: str,
    case_title: Optional[str],
    year: Optional[int],
    court: Optional[str],
    text: str,
    source_repo: str,
    revision: str,
    row_ref: str,
    chunk_idx: int = 0,
    citable: bool = True,
) -> bool:
    sha = compute_sha256(text)
    now = datetime.now(timezone.utc).isoformat()
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT OR REPLACE INTO case_records
                (id, case_title, year, court, text, sha256, source_repo, revision, row_ref, chunk_idx, citable, ingested_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (record_id, case_title, year, court, text, sha, source_repo, revision, row_ref, chunk_idx, 1 if citable else 0, now),
            )
            # FTS insert
            cur.execute("DELETE FROM case_fts WHERE id = ?", (record_id,))
            cur.execute(
                "INSERT INTO case_fts (id, case_title, text) VALUES (?, ?, ?)",
                (record_id, case_title or "", text),
            )
            conn.commit()
            return True
        finally:
            conn.close()


def get_constitution_record_by_id(record_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM constitution_records WHERE id = ?", (record_id,))
        row = cur.fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def get_constitution_records_by_article(article_no: str) -> List[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        # Normalise article_no: "21", "21A", "Art 21", etc.
        art = article_no.strip().upper().replace("ARTICLE", "").replace("ART.", "").replace("ART", "").strip()
        cur.execute("SELECT * FROM constitution_records WHERE UPPER(article_no) = ? AND citable = 1", (art,))
        return [dict(r) for r in cur.fetchall()]
    finally:
        conn.close()


def get_case_record_by_id(record_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM case_records WHERE id = ?", (record_id,))
        row = cur.fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def is_traffic_challan_query(text: str) -> bool:
    if not text:
        return False
    return bool(
        re.search(
            r"\b(traffic\s*(?:chalan|challan|e-?challan|fine|ticket|penalty|police|violation)|e-?challan|speeding\s*challan|helmet\s*challan|signal\s*jumping|red\s*light\s*challan|driving\s*license\s*challan)\b",
            text.lower(),
        )
    )


def is_human_trafficking_query(text: str) -> bool:
    if not text:
        return False
    return bool(
        re.search(
            r"\b(human\s*trafficking|trafficking\s*in\s*persons|trafficking\s*in\s*human|traffic\s*in\s*human|begar|forced\s*labour|immoral\s*traffic|bonded\s*labour)\b",
            text.lower(),
        )
    )


def is_land_challan_query(text: str) -> bool:
    if not text:
        return False
    return bool(
        re.search(
            r"\b(land\s*(?:chalan|challan)|revenue\s*(?:chalan|challan)|treasury\s*(?:chalan|challan)|property\s*tax\s*(?:chalan|challan)|mutation\s*(?:chalan|challan)|challan\s*form)\b",
            text.lower(),
        )
    )


def search_constitution_fts(query: str, top_k: int = 5) -> List[Tuple[str, float]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        # Clean query for FTS5 syntax
        clean_q = "".join([c if c.isalnum() or c.isspace() else " " for c in query]).strip()
        if not clean_q:
            return []

        # Domain collision guard: traffic challans must NEVER match Article 23 (human trafficking)
        is_traffic = is_traffic_challan_query(clean_q)
        exclude_sql = " AND id NOT IN (SELECT id FROM constitution_records WHERE article_no = '23' OR title LIKE '%traffic in human%')" if is_traffic else ""

        tokens = [t for t in clean_q.split() if len(t) > 2]
        if not tokens:
            tokens = clean_q.split()

        results: List[Tuple[str, float]] = []

        # 1. Try exact phrase match if multi-token
        if len(tokens) > 1:
            phrase = " ".join(tokens)
            try:
                cur.execute(
                    f"""
                    SELECT id, rank FROM constitution_fts 
                    WHERE constitution_fts MATCH ?{exclude_sql}
                    ORDER BY rank LIMIT ?
                    """,
                    (f'"{phrase}"', top_k),
                )
                for r in cur.fetchall():
                    results.append((r["id"], 1.0 / (1.0 + abs(float(r["rank"])))))
            except Exception:
                pass

        # 2. Try AND match
        if len(results) < top_k and len(tokens) > 1:
            and_query = " AND ".join(tokens)
            try:
                cur.execute(
                    f"""
                    SELECT id, rank FROM constitution_fts 
                    WHERE constitution_fts MATCH ?{exclude_sql}
                    ORDER BY rank LIMIT ?
                    """,
                    (and_query, top_k),
                )
                existing = {rid for rid, _ in results}
                for r in cur.fetchall():
                    if r["id"] not in existing:
                        results.append((r["id"], 1.0 / (1.0 + abs(float(r["rank"])))))
            except Exception:
                pass

        # 3. Fallback to OR match
        if len(results) < top_k:
            if is_traffic:
                or_tokens = [t for t in tokens if t.lower() != "traffic"]
                match_query = " OR ".join(or_tokens) if or_tokens else "challan"
            else:
                match_query = " OR ".join(tokens)
            try:
                cur.execute(
                    f"""
                    SELECT id, rank FROM constitution_fts 
                    WHERE constitution_fts MATCH ?{exclude_sql}
                    ORDER BY rank LIMIT ?
                    """,
                    (match_query, top_k),
                )
                existing = {rid for rid, _ in results}
                for r in cur.fetchall():
                    if r["id"] not in existing:
                        results.append((r["id"], 1.0 / (1.0 + abs(float(r["rank"])))))
            except Exception:
                pass

        return results[:top_k]
    except Exception:
        return []
    finally:
        conn.close()


def search_case_fts(query: str, top_k: int = 5) -> List[Tuple[str, float]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        clean_q = "".join([c if c.isalnum() or c.isspace() else " " for c in query]).strip()
        if not clean_q:
            return []

        is_traffic = is_traffic_challan_query(clean_q)
        is_land = is_land_challan_query(clean_q)

        exclude_sql = ""
        if is_traffic:
            # Exclude land revenue / property tax / treasury challan cases
            exclude_sql = " AND id NOT IN (SELECT id FROM case_records WHERE text LIKE '%land revenue%' OR text LIKE '%mutation%' OR text LIKE '%treasury challan%')"
        elif is_land:
            # Exclude motor vehicle / road traffic cases
            exclude_sql = " AND id NOT IN (SELECT id FROM case_records WHERE text LIKE '%motor vehicle%' OR text LIKE '%traffic%' OR text LIKE '%driving%')"

        tokens = [t for t in clean_q.split() if len(t) > 2]
        if not tokens:
            tokens = clean_q.split()

        results: List[Tuple[str, float]] = []

        # 1. Try exact phrase match if multi-token
        if len(tokens) > 1:
            phrase = " ".join(tokens)
            try:
                cur.execute(
                    f"""
                    SELECT id, rank FROM case_fts 
                    WHERE case_fts MATCH ?{exclude_sql}
                    ORDER BY rank LIMIT ?
                    """,
                    (f'"{phrase}"', top_k),
                )
                for r in cur.fetchall():
                    results.append((r["id"], 1.0 / (1.0 + abs(float(r["rank"])))))
            except Exception:
                pass

        # 2. Try AND match
        if len(results) < top_k and len(tokens) > 1:
            and_query = " AND ".join(tokens)
            try:
                cur.execute(
                    f"""
                    SELECT id, rank FROM case_fts 
                    WHERE case_fts MATCH ?{exclude_sql}
                    ORDER BY rank LIMIT ?
                    """,
                    (and_query, top_k),
                )
                existing = {rid for rid, _ in results}
                for r in cur.fetchall():
                    if r["id"] not in existing:
                        results.append((r["id"], 1.0 / (1.0 + abs(float(r["rank"])))))
            except Exception:
                pass

        # 3. Fallback to domain-informed OR match
        if len(results) < top_k:
            if is_traffic:
                match_query = " OR ".join(tokens + ["challan", "penalty", "vehicle"])
            elif is_land:
                match_query = " OR ".join(tokens + ["revenue", "treasury"])
            else:
                match_query = " OR ".join(tokens)
            try:
                cur.execute(
                    f"""
                    SELECT id, rank FROM case_fts 
                    WHERE case_fts MATCH ?{exclude_sql}
                    ORDER BY rank LIMIT ?
                    """,
                    (match_query, top_k),
                )
                existing = {rid for rid, _ in results}
                for r in cur.fetchall():
                    if r["id"] not in existing:
                        results.append((r["id"], 1.0 / (1.0 + abs(float(r["rank"])))))
            except Exception:
                pass

        return results[:top_k]
    except Exception:
        return []
    finally:
        conn.close()


def get_record_counts() -> Dict[str, Any]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM constitution_records")
        c_count = cur.fetchone()[0]
        cur.execute("SELECT COUNT(*) FROM case_records")
        case_count = cur.fetchone()[0]
        return {
            "constitution_records": c_count,
            "case_records": case_count,
        }
    finally:
        conn.close()


def reset_collection_records(collection: str) -> List[str]:
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            reset_list = []
            if collection in ("constitution_db", "all"):
                cur.execute("DELETE FROM constitution_records;")
                cur.execute("DELETE FROM constitution_fts;")
                reset_list.append("constitution_db")
            if collection in ("cases_db", "all"):
                cur.execute("DELETE FROM case_records;")
                cur.execute("DELETE FROM case_fts;")
                reset_list.append("cases_db")
            conn.commit()
            return reset_list
        finally:
            conn.close()


def delete_user_all_data(user_id: str) -> Dict[str, int]:
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute("DELETE FROM metadata WHERE user_id = ?", (user_id,))
            del_meta = cur.rowcount
            cur.execute("DELETE FROM analyses WHERE user_id = ?", (user_id,))
            del_analyses = cur.rowcount
            cur.execute("DELETE FROM receipts WHERE user_id = ?", (user_id,))
            del_receipts = cur.rowcount
            cur.execute("DELETE FROM user_preferences WHERE user_id = ?", (user_id,))
            del_pref = cur.rowcount
            cur.execute("DELETE FROM chat_sessions WHERE user_id = ?", (user_id,))
            del_chat = cur.rowcount
            conn.commit()
            return {
                "metadata": max(0, del_meta),
                "analyses": max(0, del_analyses),
                "receipts": max(0, del_receipts),
                "audio": 0,
                "preferences": max(0, del_pref),
                "chat_sessions": max(0, del_chat),
            }
        finally:
            conn.close()


def get_chat_session(session_id: str) -> Optional[Dict[str, Any]]:
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                "SELECT session_id, user_id, lang, history, remembered_facts, turn_count, created_at, updated_at FROM chat_sessions WHERE session_id = ?",
                (session_id,),
            )
            row = cur.fetchone()
            if not row:
                return None
            return {
                "session_id": row["session_id"],
                "user_id": row["user_id"],
                "lang": row["lang"],
                "history": json.loads(row["history"]),
                "remembered_facts": json.loads(row["remembered_facts"]),
                "turn_count": row["turn_count"],
                "created_at": row["created_at"],
                "updated_at": row["updated_at"],
            }
        finally:
            conn.close()


def save_chat_turn(
    session_id: str,
    user_id: str,
    lang: str,
    history: List[Dict[str, Any]],
    remembered_facts: List[str],
    turn_count: int,
) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute(
                """
                INSERT INTO chat_sessions (session_id, user_id, lang, history, remembered_facts, turn_count, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(session_id) DO UPDATE SET
                    user_id = excluded.user_id,
                    lang = excluded.lang,
                    history = excluded.history,
                    remembered_facts = excluded.remembered_facts,
                    turn_count = excluded.turn_count,
                    updated_at = excluded.updated_at
                """,
                (
                    session_id,
                    user_id,
                    lang,
                    json.dumps(history),
                    json.dumps(remembered_facts),
                    turn_count,
                    now_iso,
                    now_iso,
                ),
            )
            conn.commit()
        finally:
            conn.close()


def hash_password(password: str) -> str:
    salt = "legalease_salt_2026"
    return hashlib.sha256(f"{salt}:{password}".encode("utf-8")).hexdigest()


def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed


def create_lawyer_profile(
    lawyer_id: str,
    full_name: str,
    email: str,
    password: str,
    bar_enrollment_no: str,
    state_bar_council: str,
    year_of_enrollment: str = "2020",
    primary_practice_area: str = "Constitutional Law & Writs",
    primary_court: str = "High Court",
    contact_phone: str = "",
    bio: str = "",
) -> Dict[str, Any]:
    with _db_lock:
        conn = get_connection()
        try:
            cur = conn.cursor()
            cur.execute("SELECT lawyer_id FROM lawyer_profiles WHERE email = ?", (email.lower().strip(),))
            if cur.fetchone():
                raise ValueError("EMAIL_ALREADY_EXISTS")

            pwd_hash = hash_password(password)
            now_iso = datetime.now(timezone.utc).isoformat()
            cur.execute(
                """
                INSERT INTO lawyer_profiles (
                    lawyer_id, full_name, email, password_hash, bar_enrollment_no,
                    state_bar_council, year_of_enrollment, primary_practice_area,
                    primary_court, contact_phone, bio, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    lawyer_id,
                    full_name.strip(),
                    email.lower().strip(),
                    pwd_hash,
                    bar_enrollment_no.strip().upper(),
                    state_bar_council.strip(),
                    year_of_enrollment.strip(),
                    primary_practice_area.strip(),
                    primary_court.strip(),
                    contact_phone.strip(),
                    bio.strip(),
                    now_iso,
                ),
            )
            conn.commit()
            return {
                "lawyer_id": lawyer_id,
                "full_name": full_name.strip(),
                "email": email.lower().strip(),
                "bar_enrollment_no": bar_enrollment_no.strip().upper(),
                "state_bar_council": state_bar_council.strip(),
                "year_of_enrollment": year_of_enrollment.strip(),
                "primary_practice_area": primary_practice_area.strip(),
                "primary_court": primary_court.strip(),
                "contact_phone": contact_phone.strip(),
                "bio": bio.strip(),
                "created_at": now_iso,
            }
        finally:
            conn.close()


def get_lawyer_by_email(email: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM lawyer_profiles WHERE email = ?", (email.lower().strip(),))
        row = cur.fetchone()
        if not row:
            return None
        return dict(row)
    finally:
        conn.close()


def get_lawyer_by_id(lawyer_id: str) -> Optional[Dict[str, Any]]:
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("SELECT * FROM lawyer_profiles WHERE lawyer_id = ?", (lawyer_id,))
        row = cur.fetchone()
        if not row:
            return None
        return dict(row)
    finally:
        conn.close()

