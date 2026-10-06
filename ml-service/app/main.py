from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from transformers import pipeline
from deep_translator import MyMemoryTranslator
from langdetect import detect, DetectorFactory

# Seed langdetect for deterministic results
DetectorFactory.seed = 0

app = FastAPI(title="Cyberbullying Detection ML Service")

print("Loading Real ML model (unitary/toxic-bert)... This might take a minute on first boot to download weights.")
# We use a BERT model specifically trained by unitary on the Jigsaw Toxic Comment dataset
classifier = pipeline("text-classification", model="unitary/toxic-bert", top_k=None)
print("Model loaded successfully!")

class MLRequest(BaseModel):
    text: str
    language: str = "auto"

class MLResponse(BaseModel):
    language: str
    label: str
    confidence: float
    scores: dict
    modelVersion: str

@app.post("/predict", response_model=MLResponse)
def predict(request: MLRequest):
    text_to_analyze = request.text

    # 1. Detect actual language if user explicitly selected a language
    detected_lang = request.language
    
    if detected_lang != "auto":
        try:
            actual_lang = detect(request.text)
            
            # Map langdetect ISO codes to our 2-letter codes for strict matching
            # langdetect returns 'en', 'hi', 'mr', 'bn', 'ta', 'te' exactly matching ours
            if actual_lang != "unknown" and actual_lang != detected_lang:
                # E.g. User selected 'mr' but text is 'en'
                raise HTTPException(status_code=400, detail="Language mismatch. Please select the correct language or use Auto Detect.")
        except Exception as e:
            if isinstance(e, HTTPException):
                raise e
            pass # ignore detection errors if text is too short or incomprehensible

    # 2. Translate non-English text to English so our English Toxic-BERT can understand it
    if detected_lang != "en":
        try:
            # Map our frontend 2-letter codes to MyMemoryTranslator's supported format
            lang_map = {
                "hi": "hindi",
                "mr": "marathi",
                "bn": "bengali",
                "ta": "tamil",
                "te": "telugu"
            }
            # MyMemoryTranslator uses 'english' as target
            mapped_lang = lang_map.get(detected_lang, "hindi") # fallback to hindi if unknown, or maybe auto if supported
            
            translator = MyMemoryTranslator(source=mapped_lang, target="english")
            text_to_analyze = translator.translate(request.text)
        except Exception as e:
            text_to_analyze = request.text

    # 2. Run the neural network inference with proper truncation
    # truncation=True ensures we don't crash if the text exceeds 512 tokens
    results = classifier(text_to_analyze, truncation=True, max_length=512)[0] 
    
    # Map raw scores out of the Hugging Face dictionary
    raw_scores = {res['label']: res['score'] for res in results}
    
    # Calculate an aggregate toxicity score based on multiple toxic dimensions
    max_toxic_score = max(
        raw_scores.get('toxic', 0),
        raw_scores.get('severe_toxic', 0),
        raw_scores.get('obscene', 0),
        raw_scores.get('threat', 0),
        raw_scores.get('insult', 0),
        raw_scores.get('identity_hate', 0)
    )
    
    # Classify based on thresholds
    if max_toxic_score > 0.8:
        final_label = "BULLYING"
        confidence = max_toxic_score
    elif max_toxic_score > 0.4:
        final_label = "OFFENSIVE"
        confidence = max_toxic_score
    else:
        final_label = "SAFE"
        confidence = 1.0 - max_toxic_score

    # Normalize scores for our UI
    normalized_scores = {
        "SAFE": 1.0 - max_toxic_score,
        "BULLYING": raw_scores.get('toxic', 0),
        "OFFENSIVE": raw_scores.get('insult', 0)
    }

    return MLResponse(
        language=request.language,
        label=final_label,
        confidence=float(confidence),
        scores=normalized_scores,
        modelVersion="unitary/toxic-bert-v1"
    )
