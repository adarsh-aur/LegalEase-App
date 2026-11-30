import json
from pathlib import Path
from typing import Any, Dict
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.lang.detect import SUPPORTED_LANGUAGES, detect_language

router = APIRouter()
STRINGS_PATH = Path(__file__).parent.parent / "i18n" / "strings.json"


class LanguageDetectRequest(BaseModel):
    text: str


@router.get("/languages")
def get_languages():
    languages_list = []
    for code, info in SUPPORTED_LANGUAGES.items():
        languages_list.append({
            "code": code,
            "name": info["name"],
            "native_name": info["native_name"],
            "script": info["script"],
            "stt": info["stt"],
            "tts": info["tts"],
            "pdf_font": info["pdf_font"],
        })
    return {
        "count": len(languages_list),
        "languages": languages_list,
    }


@router.get("/languages/strings/{lang}")
def get_language_strings(lang: str):
    if not STRINGS_PATH.exists():
        raise HTTPException(status_code=404, detail="Strings catalog not found")
    all_strings = json.loads(STRINGS_PATH.read_text(encoding="utf-8"))
    lang_dict = {}
    for key, val in all_strings.items():
        if isinstance(val, dict):
            lang_dict[key] = val.get(lang, val.get("en", ""))
        else:
            lang_dict[key] = val
    return {"language": lang, "strings": lang_dict}


@router.post("/language/detect")
@router.post("/languages/detect")
def post_detect_language(req: LanguageDetectRequest):
    try:
        res = detect_language(req.text)
        return res
    except ValueError as e:
        if "UNSUPPORTED_LANGUAGE" in str(e):
            raise HTTPException(
                status_code=422,
                detail={
                    "code": "UNSUPPORTED_LANGUAGE",
                    "message": "Language is not supported.",
                    "supported": list(SUPPORTED_LANGUAGES.keys()),
                },
            )
        raise HTTPException(status_code=422, detail={"code": "LANGUAGE_UNDETECTED", "message": str(e)})
