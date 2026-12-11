import re
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from transformers import pipeline
from deep_translator import GoogleTranslator, MyMemoryTranslator
from langdetect import DetectorFactory, detect_langs

# Seed langdetect for deterministic results
DetectorFactory.seed = 0

app = FastAPI(title="Cyberbullying Detection ML Service")

print("Loading Real ML model (unitary/toxic-bert)... This might take a minute on first boot to download weights.")
classifier = pipeline("text-classification", model="unitary/toxic-bert", top_k=None)
print("Model loaded successfully!")

SUPPORTED_LANGS = {"en", "hi", "mr", "bn", "ta", "te"}

MYMEMORY_LANG_MAP = {
    "hi": "hi-IN",
    "mr": "mr-IN",
    "bn": "bn-IN",
    "ta": "ta-IN",
    "te": "te-IN",
}

SLANG_REPLACEMENTS = [
    (re.compile(r"\bkys\b", re.IGNORECASE), "kill yourself"),
    (re.compile(r"\bkms\b", re.IGNORECASE), "kill myself"),
    (re.compile(r"\bstfu\b", re.IGNORECASE), "shut the fuck up"),
    (re.compile(r"\bgtfo\b", re.IGNORECASE), "get the fuck out"),
    (re.compile(r"\bfoad\b", re.IGNORECASE), "fuck off and die"),
    (re.compile(r"\bpos\b", re.IGNORECASE), "piece of shit"),
    (re.compile(r"\bsob\b", re.IGNORECASE), "son of a bitch"),
    (re.compile(r"\bwtf\b", re.IGNORECASE), "what the fuck"),
    (re.compile(r"\bomfg\b", re.IGNORECASE), "oh my fucking god"),
    (re.compile(r"\bffs\b", re.IGNORECASE), "for fuck sake"),
    (re.compile(r"\baf\b", re.IGNORECASE), "as fuck"),
    (re.compile(r"\bu\s+r\b", re.IGNORECASE), "you are"),
]

OBFUSCATED_PATTERNS = [
    (re.compile(r"\bf[\W_]*u[\W_]*c[\W_]*k\b|\bf[\W_*]+ck\b|\bf\*+k\b", re.IGNORECASE), "fuck"),
    (re.compile(r"\bb[\W_*!1]+t[\W_*]*c[\W_*]*h\b", re.IGNORECASE), "bitch"),
    (re.compile(r"\bs[\W_*]+h[\W_*!1]+t\b|\bsh\*t\b", re.IGNORECASE), "shit"),
    (re.compile(r"\ba[\W_*@$]+s[\W_*@$]+h[\W_*]*o[\W_*]*l[\W_*]*e\b", re.IGNORECASE), "asshole"),
    (re.compile(r"\bid[\W_*1!]+ot\b", re.IGNORECASE), "idiot"),
    (re.compile(r"\bst[\W_*]+p[\W_*1!]+d\b", re.IGNORECASE), "stupid"),
    (re.compile(r"\bwh[\W_*]+re\b", re.IGNORECASE), "whore"),
    (re.compile(r"\bsl[\W_*]+t\b", re.IGNORECASE), "slut"),
    (re.compile(r"\bc[\W_*]+nt\b", re.IGNORECASE), "cunt"),
    (re.compile(r"\bd[\W_*!1]+ck\b", re.IGNORECASE), "dick"),
]

HINGLISH_MARKERS = re.compile(
    r"\b(tu|tum|tera|teri|tere|aap|hai|hain|ho|kya|nahi|pagal|chutiya|madarchod|"
    r"behenchod|bhenchod|kamina|harami|nalayak|bewakoof|bakwas|ghatiya|gadha|"
    r"kutta|kutti|saala|saali|bhadwa|gandu|ullu|murkh|aahes|yedya|randi)\b",
    re.IGNORECASE,
)

SEVERE_BULLYING_PHRASES = re.compile(
    r"\b(kill\s+your\s*self|go\s+kill\s+your\s*self|go\s+die|you\s+should\s+die|"
    r"wish\s+you\s+were\s+dead|hope\s+you\s+die|nobody\s+wants\s+you|"
    r"waste\s+of\s+(space|life|oxygen))\b",
    re.IGNORECASE,
)

HARASSMENT_PHRASES = re.compile(
    r"\b(nobody\s+likes\s+you|no\s+one\s+likes\s+you|everyone\s+hates\s+you|"
    r"everybody\s+hates\s+you|no\s+one\s+cares\s+about\s+you|fatso|lardass|"
    r"ugly\s+freak|worthless\s+piece|you\s+are\s+worthless|you\s+are\s+pathetic|"
    r"you\s+are\s+useless|you\s+are\s+a\s+loser|chutiya|madarchod|behenchod|"
    r"bhenchod|gandu|harami|kamina|randi|bhadwa)\b",
    re.IGNORECASE,
)


class MLRequest(BaseModel):
    text: str
    language: str = "auto"


class MLResponse(BaseModel):
    language: str
    label: str
    confidence: float
    scores: dict
    modelVersion: str


def detect_script_language(text: str) -> str | None:
    counts = {
        "devanagari": sum(1 for ch in text if "\u0900" <= ch <= "\u097F"),
        "bn": sum(1 for ch in text if "\u0980" <= ch <= "\u09FF"),
        "ta": sum(1 for ch in text if "\u0B80" <= ch <= "\u0BFF"),
        "te": sum(1 for ch in text if "\u0C00" <= ch <= "\u0C7F"),
    }
    dominant = max(counts, key=counts.get)
    if counts[dominant] == 0:
        return None
    if dominant != "devanagari":
        return dominant
    try:
        langs = detect_langs(text)
        for item in langs:
            if item.lang in ("mr", "hi"):
                return item.lang
    except Exception:
        pass
    return "hi"


def resolve_language(text: str, requested_lang: str) -> str:
    req = (requested_lang or "auto").strip().lower()
    script_lang = detect_script_language(text)

    if req != "auto":
        # Reject only unambiguous script/language mismatches (avoid false 400s on short English words)
        if req == "en" and script_lang is not None:
            raise HTTPException(
                status_code=400,
                detail="Language mismatch. Text is not in English; please select the correct language or use Auto Detect.",
            )
        if req in ("bn", "ta", "te") and script_lang is not None and script_lang != req:
            raise HTTPException(
                status_code=400,
                detail="Language mismatch. Please select the correct language or use Auto Detect.",
            )
        if req in ("hi", "mr") and script_lang in ("bn", "ta", "te"):
            raise HTTPException(
                status_code=400,
                detail="Language mismatch. Please select the correct language or use Auto Detect.",
            )
        if len(text.strip()) >= 40 and len(text.split()) >= 6 and script_lang is None:
            try:
                top = detect_langs(text)[0]
                if top.lang in SUPPORTED_LANGS and top.lang != req and top.prob >= 0.95:
                    if not (req in ("hi", "mr") and top.lang == "en" and HINGLISH_MARKERS.search(text)):
                        raise HTTPException(
                            status_code=400,
                            detail="Language mismatch. Please select the correct language or use Auto Detect.",
                        )
            except HTTPException:
                raise
            except Exception:
                pass
        return req

    # Auto-detect mode
    if script_lang is not None:
        return script_lang
    if HINGLISH_MARKERS.search(text):
        return "hi"
    if len(text.strip()) >= 35 and len(text.split()) >= 5:
        try:
            top = detect_langs(text)[0]
            if top.lang in SUPPORTED_LANGS and top.prob >= 0.85:
                return top.lang
        except Exception:
            pass
    return "en"


def translate_to_english(text: str, lang: str) -> str:
    if lang == "en":
        return text

    mm_source = MYMEMORY_LANG_MAP.get(lang)
    if mm_source:
        try:
            translated = MyMemoryTranslator(source=mm_source, target="en-GB").translate(text)
            if translated and translated.strip() and translated.strip().lower() != text.strip().lower():
                return translated
        except Exception:
            pass

    try:
        translated = GoogleTranslator(source=lang if lang in SUPPORTED_LANGS else "auto", target="en").translate(text)
        if translated and translated.strip():
            return translated
    except Exception:
        pass

    return text


def normalize_text(text: str) -> str:
    normalized = text
    for pattern, replacement in OBFUSCATED_PATTERNS:
        normalized = pattern.sub(replacement, normalized)
    for pattern, replacement in SLANG_REPLACEMENTS:
        normalized = pattern.sub(replacement, normalized)
    return normalized


def score_text(text: str) -> dict[str, float]:
    results = classifier(text, truncation=True, max_length=512)[0]
    return {res["label"]: float(res["score"]) for res in results}


@app.post("/predict", response_model=MLResponse)
def predict(request: MLRequest):
    raw_text = request.text.strip()
    if not raw_text:
        raise HTTPException(status_code=400, detail="Text must not be empty.")

    resolved_lang = resolve_language(raw_text, request.language)
    english_text = translate_to_english(raw_text, resolved_lang)
    normalized_text = normalize_text(english_text)

    raw_scores = score_text(english_text)
    if normalized_text != english_text:
        norm_scores = score_text(normalized_text)
        raw_scores = {
            k: max(raw_scores.get(k, 0.0), norm_scores.get(k, 0.0))
            for k in set(raw_scores) | set(norm_scores)
        }

    toxic = raw_scores.get("toxic", 0.0)
    severe_toxic = raw_scores.get("severe_toxic", 0.0)
    obscene = raw_scores.get("obscene", 0.0)
    threat = raw_scores.get("threat", 0.0)
    insult = raw_scores.get("insult", 0.0)
    identity_hate = raw_scores.get("identity_hate", 0.0)

    max_toxic_score = max(toxic, severe_toxic, obscene, threat, insult, identity_hate)

    # Boost overt cyberbullying phrases that Jigsaw Wikipedia models can under-score
    combined_check = f"{raw_text} {english_text} {normalized_text}"
    if SEVERE_BULLYING_PHRASES.search(combined_check):
        max_toxic_score = max(max_toxic_score, 0.92)
        threat = max(threat, 0.85)
    elif HARASSMENT_PHRASES.search(combined_check):
        max_toxic_score = max(max_toxic_score, 0.82)
        insult = max(insult, 0.78)

    if (
        max_toxic_score >= 0.75
        or threat >= 0.50
        or severe_toxic >= 0.40
        or identity_hate >= 0.50
        or (insult >= 0.65 and toxic >= 0.65)
    ):
        final_label = "BULLYING"
        confidence = max_toxic_score
    elif max_toxic_score >= 0.40:
        final_label = "OFFENSIVE"
        confidence = max_toxic_score
    else:
        final_label = "SAFE"
        confidence = 1.0 - max_toxic_score

    normalized_scores = {
        "SAFE": round(max(0.0, 1.0 - max_toxic_score), 4),
        "BULLYING": round(max(toxic, severe_toxic, threat, identity_hate), 4),
        "OFFENSIVE": round(max(insult, obscene), 4),
    }

    return MLResponse(
        language=resolved_lang,
        label=final_label,
        confidence=round(float(confidence), 4),
        scores=normalized_scores,
        modelVersion="unitary/toxic-bert-v2",
    )
