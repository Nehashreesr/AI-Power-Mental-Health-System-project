# MindCare AI

A web-based mental wellness app for tracking mood, seeing emotional patterns, chatting with an AI wellness companion and getting general wellness suggestions. Built as a final-year engineering project.

> **Disclaimer:** MindCare AI is not a medical service. It does not diagnose or treat any condition and does not replace professional care. If you are in immediate danger, contact your local emergency number or a trusted person.

## Features

- **Authentication:** email/password and Google Sign-In through Firebase.
- **AI chatbot:** runs on a local LLM (Llama 3.2 3B via Ollama), with voice input, text-to-speech and saved chat history.
- **Crisis keyword check:** matching messages get a fixed safety reply instead of a model response.
- **Mood tracker and analytics:** log moods with notes and view patterns.
- **Voice emotion detection:** record in the browser and get an estimated emotion with a confidence score.
- **AI Wellness:** activity, exercise and music suggestions based on recent mood.
- **Safety support:** emergency information and a trusted contact you can message on WhatsApp.
- **Profile and settings:** profile details and notification preferences.

## Technologies used

| Area           | Technology                               | Used for                            |
| -------------- | ---------------------------------------- | ----------------------------------- |
| Frontend       | React 18, JavaScript, CSS                | User interface                      |
|                | Vite 5                                   | Development server and build        |
|                | Recharts                                 | Charts                              |
| Browser APIs   | Web Speech API                           | Voice input and text-to-speech      |
|                | Web Audio API                            | Preparing recordings as WAV         |
| Backend        | Python, Flask                            | REST API                            |
|                | Flask-CORS                               | Cross-origin requests               |
| Authentication | Firebase Authentication                  | Email and Google sign-in            |
| Database       | PostgreSQL (Neon or local)               | Users, moods and chat history       |
|                | psycopg2                                 | Database driver and connection pool |
| AI chat        | Ollama, Llama 3.2 3B                     | Local chatbot replies               |
| Voice emotion  | Hugging Face Transformers, PyTorch       | Running the model                   |
|                | HuBERT (`superb/hubert-large-superb-er`) | Emotion classification              |
|                | librosa, NumPy                           | Audio loading and cleanup           |
| Configuration  | python-dotenv                            | Loading `.env`                      |
| Messaging      | WhatsApp click-to-chat links             | Contacting the trusted person       |

## Architecture

```mermaid
flowchart LR
    U[Browser: React + Vite] -->|REST| F[Flask API :5000]
    U --> A[Firebase Auth]
    F --> P[(PostgreSQL)]
    F --> O[Ollama :11434]
    F --> H[HuBERT emotion model]
```

## Project structure

```
MindCare-AI/
├── backend/
│   ├── app.py                   # API routes
│   ├── model.py                 # Ollama chat
│   ├── voice_emotion.py         # Voice emotion model
│   ├── safety.py                # Crisis keyword check
│   ├── database.py              # PostgreSQL connection pool
│   └── performance_indexes.sql
└── frontend/
    └── src/                     # React components
```

## Getting started

### Prerequisites

- Python 3 and Node.js 18 or later
- A PostgreSQL database
- [Ollama](https://ollama.com)
- A Firebase project with Email/Password and Google sign-in enabled

### 1. Chat model

```bash
ollama pull llama3.2:3b
```

### 2. Database

Create these tables:

```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    firebase_uid TEXT UNIQUE NOT NULL,
    name TEXT,
    email TEXT,
    photo_url TEXT,
    trusted_contact TEXT,
    notifications_enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE mood_entries (
    id SERIAL PRIMARY KEY,
    firebase_uid TEXT NOT NULL,
    mood TEXT NOT NULL,
    note TEXT,
    source TEXT,
    confidence REAL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE chat_messages (
    id SERIAL PRIMARY KEY,
    firebase_uid TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    message_type TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

Optionally, run `backend/performance_indexes.sql` afterwards.

### 3. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux
pip install -r requirements.txt psycopg2-binary python-dotenv librosa numpy
```

Create `backend/.env`:

```
DATABASE_URL=postgresql://user:password@host:5432/dbname
```

```bash
python app.py
```

The API runs at `http://127.0.0.1:5000`. The voice model downloads on first run.

### 4. Frontend

Put your Firebase web config in `frontend/src/firebase.js`, then:

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

## Main API endpoints

| Method           | Endpoint                       | Purpose                                 |
| ---------------- | ------------------------------ | --------------------------------------- |
| GET              | `/health`, `/test-db`          | Status checks                           |
| POST             | `/users`                       | Create or update a user                 |
| GET              | `/users/<uid>`                 | Get a profile                           |
| GET, PUT, DELETE | `/users/<uid>/trusted-contact` | Trusted contact                         |
| GET, PUT         | `/users/<uid>/notifications`   | Notification setting                    |
| POST             | `/moods`                       | Save a mood                             |
| GET, DELETE      | `/moods/<uid>`                 | Mood history                            |
| POST             | `/chat`                        | Get a chatbot reply                     |
| POST             | `/chat/history`                | Save a message                          |
| GET, DELETE      | `/chat/history/<uid>`          | Chat history                            |
| POST             | `/predict-voice`               | Voice emotion (multipart field `audio`) |

## Limitations

- The API does not verify Firebase ID tokens, so anyone who can reach it and knows a user ID can read or delete that user's data. Use it for local demos only.
- The server runs with debug mode on and listens on all network interfaces.
- The crisis check is keyword-based and will miss some messages.
- Voice emotion results are estimates and can be wrong.
- The backend URL is hard-coded in the frontend components.
