# Machine Learning Service Explanation

This document provides a clear, high-level explanation of how the Machine Learning (ML) Service works in our Cyberbullying Detection system. You can use this guide to explain the architecture, the model, and the data flow to others.

## 1. Overview of the Architecture
The ML Service is a standalone microservice built using **Python** and **FastAPI**. 
It runs on port `5000` and acts as the "brain" of the application. Instead of putting heavy machine learning code inside the Spring Boot backend, we separated it into this Python service. This allows our Java backend to simply send HTTP requests to Python whenever a user submits text.

## 2. The Core Model: `toxic-bert`
At the heart of the service is a pre-trained NLP (Natural Language Processing) model called `unitary/toxic-bert`.
* **What is BERT?** BERT is a powerful AI framework developed by Google that understands the context of words in a sentence.
* **Why Toxic-BERT?** `toxic-bert` is a specialized version of BERT that has been highly trained on thousands of internet comments to detect toxic behavior, insults, threats, and obscenities. 
* **How we load it:** We use the HuggingFace `transformers` library (specifically the `pipeline` module) to load this model into our application's memory when the server starts.

## 3. How the Predict Endpoint Works (`/predict`)
When a user submits text on the website, the Spring Boot backend forwards that text to our Python `/predict` endpoint. Here is the exact step-by-step pipeline of what happens inside that function:

### Step 1: Language Detection & Validation
The system needs to know what language the user is speaking. 
* We use the `langdetect` library to automatically scan the text and determine its language (e.g., English, Marathi, Hindi).
* If the user manually selected a language from the website dropdown (e.g., "Hindi") but typed in English, our system detects this **mismatch** and immediately throws an HTTP 400 Error: *"Language mismatch detected"*. This prevents the model from processing bad data.

### Step 2: Translation to English
Because `toxic-bert` is primarily trained to understand English, we must translate non-English text before analyzing it.
* We use the `deep_translator` library (specifically `GoogleTranslator`).
* If the detected language is not English (`en`), the Python service seamlessly translates the text into English in the background.

### Step 3: AI Inference (Scoring the text)
Once we have English text, we feed it into the `toxic-bert` model. 
The model returns a list of labels (e.g., `toxic`, `insult`, `obscene`) and a **confidence score** (from 0.0 to 1.0) for each label.

### Step 4: Formatting the Response
We look at all the scores returned by the model to find the highest one. 
* If the highest score is for a toxic label (and the confidence is reasonably high), we flag the text as **Cyberbullying**. 
* If the text is safe, we flag it as **Non-Cyberbullying**.
* We package the final verdict, the confidence percentage, and the original language into a JSON response (defined by our `MLResponse` class) and send it back to the Spring Boot backend.

## 4. Why This Architecture is Great
* **Language Agnostic:** By translating text before inference, our single English-based model can detect cyberbullying in Hindi, Marathi, Bengali, Tamil, and Telugu without needing 5 separate models!
* **High Performance:** FastAPI is asynchronous and incredibly fast, making the text analysis feel instantaneous to the end user.
* **Separation of Concerns:** The Java backend handles database saving and user accounts, while the Python backend is purely dedicated to heavy AI calculations.
