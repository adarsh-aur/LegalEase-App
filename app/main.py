import time
import uuid
from pathlib import Path
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import STATIC_DIR
from app.routers import (
    conversation,
    datasets,
    health,
    ingest,
    languages,
    lawyers,
    metadata,
    models,
    pipeline,
    search_verify,
    setup,
    voice,
)
from app.verify.records import init_db

# Initialize FastAPI application
app = FastAPI(
    title="LegalEase - Multilingual Indian Legal Assistant",
    version="1.4.0",
    description="Zero-hallucination multilingual legal assistant for Indian Law.",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_id_and_audit(request: Request, call_next):
    req_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:12]}"
    response = await call_next(request)
    response.headers["X-Request-ID"] = req_id
    return response


@app.exception_handler(HTTPException)
async def custom_http_exception_handler(request: Request, exc: HTTPException):
    # Ensure uniform error response contract: {"error": {"code": "...", "message": "..."}}
    if isinstance(exc.detail, dict) and "code" in exc.detail:
        err_body = exc.detail
    else:
        code = "BAD_REQUEST" if exc.status_code == 400 else "UNPROCESSABLE_ENTITY" if exc.status_code == 422 else "ERROR"
        err_body = {"code": code, "message": str(exc.detail)}

    headers = getattr(exc, "headers", None) or {}
    req_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:12]}"
    headers["X-Request-ID"] = req_id
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": err_body},
        headers=headers,
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = exc.errors()
    msg = errors[0].get("msg", "Validation error") if errors else "Validation error"
    loc = errors[0].get("loc", ["field"])[-1] if errors else "field"
    req_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:12]}"
    return JSONResponse(
        status_code=422,
        content={"error": {"code": "VALIDATION_ERROR", "message": f"{loc}: {msg}"}},
        headers={"X-Request-ID": req_id},
    )


# Serve Static Assets
STATIC_DIR.mkdir(parents=True, exist_ok=True)
expo_dir = STATIC_DIR / "_expo"
if expo_dir.exists():
    app.mount("/_expo", StaticFiles(directory=str(expo_dir)), name="expo_static")
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


@app.get("/favicon.ico", include_in_schema=False)
def get_favicon():
    fav = STATIC_DIR / "favicon.ico"
    if fav.exists():
        return FileResponse(str(fav))
    return JSONResponse(status_code=404, content={})


# Main Screen (#48)
@app.get("/", response_class=FileResponse)
def get_main_screen():
    index_html = STATIC_DIR / "index.html"
    return FileResponse(str(index_html), media_type="text/html")


# Wire Routers
app.include_router(health.router)
app.include_router(models.router)
app.include_router(datasets.router)
app.include_router(ingest.router)
app.include_router(languages.router)
app.include_router(search_verify.router)
app.include_router(pipeline.router)
app.include_router(voice.router)
app.include_router(metadata.router)
app.include_router(setup.router)
app.include_router(conversation.router)
app.include_router(lawyers.router)


@app.get("/{full_path:path}", response_class=FileResponse, include_in_schema=False)
def catchall_spa(full_path: str):
    file_path = STATIC_DIR / full_path
    if file_path.is_file():
        return FileResponse(str(file_path))
    index_html = STATIC_DIR / "index.html"
    return FileResponse(str(index_html), media_type="text/html")


@app.on_event("startup")
def on_startup():
    # Lazy, fast startup: initialize SQLite record store
    init_db()
