# TwinLink

Tired of endless swiping and awkward cold intros? **TwinLink** builds an AI Digital Twin of you—capturing your personality, values, interests, and goals—and sends it out to talk to other people's twins first. You only step in when two twins actually hit it off.

Whether you're looking for dating, a startup co-founder, friends, study buddies, or travel partners, your twin does the early legwork for you.

---

## How the Pieces Fit Together

TwinLink is split into three main services so the web app, core API, and AI logic stay cleanly separated:

```
Next.js Frontend (Port 3000)
  └── Clerk OAuth (Google / GitHub) → sends Bearer JWTs
        │
        ▼
NestJS Backend (Port 3001)
  ├── Auth, Users, Profiles, Twins, Matching, Conversations, Compatibility, Notifications
  ├── Firebase Firestore (stores users, profiles, twins, matches, transcripts, notifications)
  └── BullMQ + Redis (wakes twins on a schedule to look for matches)
        │
        ▼
FastAPI AI Engine (Port 8000)
  ├── /generate-twin   → turns a user profile into a twin persona & system prompt
  ├── /conversation    → runs a multi-turn conversation between two twins
  └── /compatibility   → scores the transcript across 5 dimensions
```

---

## What's Inside the Repo

- **`Frontend/`** — Next.js 16 (App Router) + React 19 + Tailwind CSS + Clerk. Includes the landing page, an 11-step onboarding flow, dashboard, twin inspector, match recommendations, and chat UI.
- **`backend/`** — NestJS 11 + TypeScript + Firebase Admin + BullMQ. Handles auth verification, profile completeness checks (you need at least 60% before creating a twin), 6-stage candidate filtering, weighted scoring, conversation orchestration, and background twin-wake jobs.
- **`fastapi-engine/`** — Python 3.11 + FastAPI + Pydantic. Dedicated AI microservice with no database dependencies—it just takes context in and returns prompts, simulated dialogues, and compatibility scores.
- **`docs/project-knowledge/twinlink.md`** — Deep-dive technical reference covering schemas, API endpoints, flows, and trade-offs.

---

## Running It Locally

Make sure you have **Node.js 20+**, **pnpm**, **Python 3.11+**, **Redis** (or Docker), a **Firebase** project with Firestore enabled, and a **Clerk** account.

### 1. Start Redis (for background twin scheduling)

```bash
docker run -d --name twinlink-redis -p 6379:6379 redis:7-alpine
```

### 2. Start the FastAPI AI Engine

```bash
cd fastapi-engine
python -m venv venv

# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Check that it's alive at `http://localhost:8000/health`.

### 3. Start the NestJS Backend

```bash
cd backend
pnpm install
cp .env.example .env
# Add your Clerk keys to .env and place your Firebase service account file at backend/private.json
pnpm start:dev
```

Once it's up:
- API runs on `http://localhost:3001`
- Swagger docs are at `http://localhost:3001/api/docs`
- Health check is at `http://localhost:3001/v1/health`

### 4. Start the Frontend

```bash
cd Frontend
pnpm install
# Add your Clerk keys and NEXT_PUBLIC_API_URL=http://localhost:3001 to Frontend/.env.local
pnpm dev
```

Open `http://localhost:3000` in your browser.

### Or Run Backend + Redis + FastAPI with Docker

```bash
cd backend
docker-compose up -d
```

---

## Environment Variables

- **`backend/.env`**: `PORT`, `NODE_ENV`, `CORS_ORIGINS`, `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `FIREBASE_SERVICE_ACCOUNT_PATH` (or `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`), `REDIS_HOST`, `REDIS_PORT`, `AI_SERVICE_URL`, `AI_SERVICE_TIMEOUT`, `THROTTLE_TTL`, `THROTTLE_LIMIT`, `SCHEDULER_INTERVAL_MINUTES`, `SCHEDULER_JITTER_MINUTES`, `LOG_LEVEL`
- **`fastapi-engine/.env`**: `HOST`, `PORT`, `ENVIRONMENT`, `CORS_ORIGINS`, `AI_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `MAX_CONVERSATION_TURNS`, `DEFAULT_TEMPERATURE`
- **`Frontend/.env.local`**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`, `NEXT_PUBLIC_API_URL`

---

## Good to Know (Current State)

- **AI Engine Mode**: `fastapi-engine` has config placeholders for both OpenAI (`OPENAI_API_KEY`, `OPENAI_MODEL`) and Gemini (`GEMINI_API_KEY`, `GEMINI_MODEL`), while the service functions currently run on built-in template and heuristic fallbacks so you can test the whole pipeline without burning API credits.
- **Scheduler Toggle**: `SchedulerModule` is currently commented out in `backend/src/app.module.ts` so the backend can boot even if Redis isn't running locally—uncomment it when Redis is up.
- **Frontend Wiring**: The typed API client (`Frontend/lib/api.ts`) and React hooks (`Frontend/hooks/use-api.ts`) are ready to use, though pages like `/dashboard`, `/recommendations`, and `/chat/[matchId]` still show mock data for now.
