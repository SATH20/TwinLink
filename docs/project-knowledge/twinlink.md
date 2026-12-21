# TwinLink Knowledge Base

A technical guide to the TwinLink codebase for AI systems, engineers, and architects.

---

## 1. One-Paragraph Summary of TwinLink

TwinLink is an AI-powered Digital Twin network designed for users seeking dating, co-founder, friendship, or professional connections who want to skip manual discovery (`Frontend/TWINLINK_TRANSFORMATION.md`). Instead of manually browsing profiles or sending cold introductory messages, a user completes a profile capturing Big Five personality traits, core values, interests, and lifestyle constraints (`backend/src/modules/profiles/entities/profile.entity.ts`). The system generates an autonomous AI Digital Twin configured with a system prompt and memory (`backend/src/modules/twins/entities/twin.entity.ts`). Background workers periodically wake eligible twins, match them through a multi-stage filtering and scoring engine, simulate multi-turn twin-to-twin conversations via an AI service, and compute 5-dimensional compatibility scores (`backend/src/modules/scheduler/twin-wake.processor.ts`, `backend/src/modules/conversation/conversation.service.ts`, `fastapi-engine/app/services/compatibility_service.py`). When two twins demonstrate high compatibility (70%+), human users receive match recommendations, strengths/weaknesses breakdowns, and full conversation transcripts before initiating direct contact (`backend/src/modules/compatibility/compatibility.service.ts`).

---

## 2. TwinLink Features (Done, Partial, Not Done)

Features verified directly against the codebase rather than documentation claims:

### What is DONE
- **Clerk OAuth Authentication**: Google and GitHub OAuth flow with protected route handling via Next.js middleware and Clerk JWT validation guard in NestJS (`Frontend/middleware.ts`, `backend/src/modules/auth/guards/clerk-auth.guard.ts`).
- **User Account Synchronization**: Automatic synchronization of authenticated Clerk users into Firestore user entities (`backend/src/modules/auth/auth.service.ts`, `backend/src/modules/users/users.service.ts`).
- **Profile Management and Completeness Calculation**: CRUD endpoints for profiles with automated completeness percentage scoring across 13 profile attributes (`backend/src/modules/profiles/profiles.service.ts`).
- **Digital Twin Entity Lifecycle**: Creation of twin entities with 60% profile completeness gating, status transitions (`CREATED`, `ACTIVE`, `SEARCHING`, `TALKING`, `EVALUATING`, `MATCH_FOUND`, `SLEEPING`), and memory tracking (`backend/src/modules/twins/twins.service.ts`, `backend/src/modules/twins/enums/twin-status.enum.ts`).
- **Candidate Filtering Engine**: 6-stage filtering pipeline evaluating intent, mutual age preferences, bidirectional gender preferences, haversine geographic distance, language overlap, and lifestyle deal-breakers (`backend/src/modules/matching/engine/candidate-filter.engine.ts`).
- **Candidate Scoring Engine**: Weighted scoring model combining interests (25% Jaccard), values (25% Jaccard), Big Five personality distance (20%), lifestyle (15%), communication (10%), and goals (5%) (`backend/src/modules/matching/engine/scoring.engine.ts`).
- **Twin-to-Twin Conversation Orchestration**: Backend coordination that locks both twins to `TALKING`, sends context to FastAPI, records message turns in Firestore, sets status to `EVALUATING`, and triggers async compatibility scoring (`backend/src/modules/conversation/conversation.service.ts`).
- **FastAPI AI Microservice Architecture**: Pydantic schema validation and REST endpoints for `/generate-twin`, `/conversation`, and `/compatibility` (`fastapi-engine/main.py`, `fastapi-engine/app/routers/`).
- **System Prompt Generation**: Deterministic template synthesis converting Big Five metrics and user lifestyle data into an LLM-ready persona system prompt (`fastapi-engine/app/services/twin_service.py`).
- **Multi-Turn Conversation Simulation**: Multi-phase dialogue simulation (greeting, interests, values, goals, lifestyle, closing) between two twins (`fastapi-engine/app/services/conversation_service.py`).
- **5-Dimensional Compatibility Scoring**: Algorithmic scoring across emotional, intellectual, lifestyle, values, and communication dimensions with recommendation thresholds (`fastapi-engine/app/services/compatibility_service.py`).
- **Centralized Frontend API Client and Data Hooks**: Fully typed fetch wrapper with Clerk token injection and custom React hooks (`Frontend/lib/api.ts`, `Frontend/hooks/use-api.ts`).
- **Landing Page Presentation**: Polished UI with animations, statistics counters, timeline, feature cards, and mock conversation viewer (`Frontend/app/page.tsx`).

### What is PARTIAL
- **Live LLM Integration**: The FastAPI service defines OpenAI configuration (`AI_PROVIDER="openai"`, `OPENAI_MODEL="gpt-4o"` in `fastapi-engine/app/core/config.py`), but all generation, dialogue simulation, and compatibility scoring services currently use algorithmic and template fallback logic (`fastapi-engine/app/services/`). Live outbound calls to OpenAI or Gemini are not implemented in the Python services.
- **BullMQ Twin Wake Scheduler**: The scheduler producer, queue definitions, scan jobs, and processor worker with retry safety and exponential jitter are fully written (`backend/src/modules/scheduler/twin-wake.processor.ts`), but `SchedulerModule` is commented out in `AppModule` with the comment `// Temporarily disabled - Redis not running` (`backend/src/app.module.ts`).
- **Notification System**: The notification repository, service, and controller endpoints exist (`backend/src/modules/notifications/notifications.service.ts`), and the service is injected into `MatchingService`, but neither `MatchingService` nor `CompatibilityService` calls `createNotification()` when matches are generated (`backend/src/modules/matching/matching.service.ts`, `backend/src/modules/compatibility/compatibility.service.ts`).
- **Frontend Dashboard and Feature Pages**: Frontend pages (`/dashboard`, `/recommendations`, `/my-twin`, `/discover`, `/twin-conversation`, `/notifications`) have complete UI layouts and animations, but they render mock hardcoded data instead of connecting to `Frontend/hooks/use-api.ts` or `Frontend/lib/api.ts` (`Frontend/app/dashboard/page.tsx`, `Frontend/app/recommendations/page.tsx`).
- **Frontend Onboarding Persistence**: The 11-step onboarding questionnaire collects profile data and saves it into Clerk's `user.unsafeMetadata`, but does not invoke the backend API (`/v1/profiles/me` or `/v1/twins/create`) (`Frontend/app/onboarding/page.tsx`).

### What is NOT DONE
- **Real-Time Human-to-Human Messaging**: Direct user-to-user chat (`/chat/[matchId]`) is an in-memory client-side mock simulation with local `setTimeout` responses (`Frontend/app/chat/[matchId]/page.tsx`). There are no WebSockets, Firestore message listeners, or backend chat message storage endpoints.
- **Database Seeding Endpoint**: `backend/SEED_USERS_GUIDE.md` references an endpoint `POST /dev/seed/users`, but no controller or route implements this path in the backend codebase. Not found in code.
- **Automated Test Suites**: There are no unit, integration, or end-to-end test files in `backend/src`, `fastapi-engine`, or `Frontend`. Not found in code.
- **CI/CD Pipeline**: There are no GitHub Actions workflows or CI automation configurations (`.github/workflows`). Not found in code.

---

## 3. Tech Stack of TwinLink

### Languages
- **TypeScript (v5.7.3)**: Used across the NestJS backend and Next.js frontend (`backend/package.json`, `Frontend/package.json`). Chosen for strict type safety, shared data contracts, and modern ECMAScript support (inferred).
- **Python (v3.11+)**: Used for the FastAPI AI engine microservice (`fastapi-engine/Dockerfile`). Chosen for standard AI/ML library interoperability and async performance (inferred).
- **HTML5 & CSS3**: Frontend structure and styling (`Frontend/app/globals.css`).

### Frameworks & Runtimes
- **Node.js (v20+)**: Backend and frontend JavaScript runtime (`backend/Dockerfile`, `backend/package.json`).
- **NestJS (v11.0.1)**: Backend API framework (`backend/package.json`). Chosen for modular architecture, dependency injection, decorators, and enterprise structure (inferred).
- **FastAPI (v0.115.0)**: Python web framework (`fastapi-engine/requirements.txt`). Chosen for lightweight async execution, fast JSON serialization, and Pydantic validation (inferred).
- **Next.js (v14.2.5)**: Frontend framework using App Router (`Frontend/package.json`). Chosen for React Server Components, client routing, and native Clerk integration (inferred).
- **Express (v5.0.0 underlying NestJS)**: HTTP server platform for NestJS (`backend/package.json`).
- **Uvicorn (v0.32.0)**: ASGI server running the FastAPI service (`fastapi-engine/requirements.txt`).

### Databases, Queues & State Storage
- **Firebase Firestore (via `firebase-admin` v13.7.0)**: Primary database (`backend/src/firebase/firebase.service.ts`). Chosen for flexible document schema matching dynamic AI twin memories and profiles without migrations (inferred).
- **Redis (v7-alpine via `ioredis` v5.6.0 & `bullmq` v5.0.0)**: Background job queue backing store (`backend/src/config/redis.config.ts`, `backend/docker-compose.yml`). Chosen for reliable distributed queue execution, repeatable jobs, and atomic locks (inferred).

### Third-Party Services & Authentication
- **Clerk (`@clerk/nextjs` v5.2.8, `@clerk/backend` v1.0.0)**: Managed authentication platform (`Frontend/middleware.ts`, `backend/src/modules/auth/guards/clerk-auth.guard.ts`). Handles Google and GitHub OAuth, user session JWTs, and token verification.

### Core Libraries
- **Pydantic (v2.9.2) & Pydantic-Settings (v2.6.0)**: Request validation and environment parsing in FastAPI (`fastapi-engine/app/schemas/__init__.py`, `fastapi-engine/app/core/config.py`).
- **`class-validator` (v0.14.1) & `class-transformer` (v0.5.1)**: DTO validation and transformation pipes in NestJS (`backend/src/common/pipes/validation.pipe.ts`).
- **`@nestjs/axios` (v4.0.1) & `axios` (v1.13.6)**: HTTP client for NestJS to call FastAPI with retry logic (`backend/src/modules/ai/ai.service.ts`).
- **`@nestjs/throttler` (v6.0.0)**: API rate limiting (`backend/src/app.module.ts`).
- **`@nestjs/terminus` (v11.0.0)**: Health checks for Firestore connectivity (`backend/src/health.controller.ts`).
- **`@nestjs/swagger` (v11.0.0)**: OpenAPI specification generation (`backend/src/main.ts`).
- **`helmet` (v8.0.0)**: HTTP security headers for Express (`backend/src/main.ts`).
- **`framer-motion` (v11.3.19)**: UI animation library for Next.js (`Frontend/package.json`).
- **`lucide-react` (v0.424.0)**: Frontend iconography (`Frontend/package.json`).
- **Tailwind CSS (v3.4.7)**: Utility-first styling framework (`Frontend/package.json`).

### Tooling, Containers & Deployment
- **Docker & Docker Compose**: Containerization for backend, redis, and fastapi (`backend/Dockerfile`, `fastapi-engine/Dockerfile`, `backend/docker-compose.yml`).
- **pnpm**: Package manager for frontend and backend (`backend/package.json`, `Frontend/package.json`).

---

## 4. Architecture of TwinLink

TwinLink is organized as a decoupled, multi-service architecture comprising a Next.js frontend, a NestJS modular monolith API backend, a Redis queue backing BullMQ, a Firebase Firestore database, and a FastAPI AI microservice.

### Architectural Diagram

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Next.js Frontend (Port 3000)                    │
│   • Landing Page / Onboarding Wizard / Dashboard / My Twin / Matches   │
│   • Clerk Client SDK (OAuth Google/GitHub → JWT Session Token)         │
│   • Centralized API Client (Frontend/lib/api.ts)                       │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTP Requests with Bearer JWT
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     NestJS Backend Gateway (Port 3001)                 │
│                                                                        │
│   [Helmet / ThrottlerGuard / URI Versioning / Swagger / Exceptions]    │
│                                                                        │
│   ┌───────────────────────────┐    ┌───────────────────────────────┐   │
│   │ ClerkAuthGuard            │    │ FirebaseRepository (Generic)  │   │
│   │ verifies JWT with Clerk   │    │ Firestore Collections         │   │
│   └─────────────┬─────────────┘    └───────────────▲───────────────┘   │
│                 │                                  │                   │
│   ┌─────────────▼─────────────┐                    │                   │
│   │ Modules:                  ├────────────────────┤                   │
│   │  • AuthModule             │                    │                   │
│   │  • UsersModule            │                    │                   │
│   │  • ProfilesModule         │                    │                   │
│   │  • TwinsModule            │                    │                   │
│   │  • MatchingModule         │                    │                   │
│   │  • ConversationModule     │                    │                   │
│   │  • CompatibilityModule    │                    │                   │
│   │  • NotificationsModule    │                    │                   │
│   └─────────────┬─────────────┘                    │                   │
│                 │                                  │                   │
│   ┌─────────────▼─────────────┐                    │                   │
│   │ SchedulerModule (BullMQ)  │                    │                   │
│   │ SCAN Job / PROCESS Job    │                    │                   │
│   └─────────────┬─────────────┘                    │                   │
│                 │                                  │                   │
│   ┌─────────────▼─────────────┐                    │                   │
│   │ AiService (Axios Client)  │                    │                   │
│   │ Retries + Exp. Backoff    │                    │                   │
│   └─────────────┬─────────────┘                    │                   │
└─────────────────┼──────────────────────────────────┼───────────────────┘
                  │                                  │
     HTTP JSON    │                     Firestore    │
  (Internal Net)  │                     Admin SDK    │
                  ▼                                  ▼
┌───────────────────────────────────┐    ┌───────────────────────────────┐
│     FastAPI AI Engine (Port 8000) │    │       Firebase Firestore      │
│  • POST /generate-twin            │    │  • users                      │
│  • POST /conversation             │    │  • profiles                   │
│  • POST /compatibility            │    │  • twins                      │
│                                   │    │  • matches                    │
│  (Persona generator, dialogue     │    │  • conversations              │
│   simulator, compatibility scorer)│    │  • notifications              │
└───────────────────────────────────┘    └───────────────────────────────┘
                  ▲
                  │
┌─────────────────┴─────────────────┐
│        Redis 7 (Port 6379)        │
│  BullMQ Queue: 'twin-wake'        │
│  Repeatable & Fan-out Jobs        │
└───────────────────────────────────┘
```

### Component Communication & Protocols
1. **Frontend to Backend**: HTTPS/HTTP JSON calls against `http://localhost:3001/v1/*`. Requests carry `Authorization: Bearer <clerk_jwt>` headers (`Frontend/lib/api.ts`).
2. **Backend to Clerk**: Backend validates JWT signature and claims using `@clerk/backend` with `CLERK_SECRET_KEY` (`backend/src/modules/auth/guards/clerk-auth.guard.ts`).
3. **Backend to Firebase Firestore**: Uses official `firebase-admin` SDK authenticated via service account key file (`private.json`) (`backend/src/firebase/firebase.service.ts`).
4. **Backend to Redis**: Uses `ioredis` and `@nestjs/bullmq` over TCP port 6379 for scheduling twin wakes (`backend/src/config/redis.config.ts`).
5. **Backend to FastAPI AI Service**: Synchronous HTTP POST requests using `@nestjs/axios` to `http://localhost:8000/*` with configurable timeout and exponential backoff retries (`backend/src/modules/ai/ai.service.ts`).
6. **FastAPI AI Engine**: Autonomous compute engine with zero database dependencies. It accepts context payloads and returns structured JSON responses (`fastapi-engine/main.py`).

---

## 5. System Design of TwinLink

### Request Lifecycle
1. Request arrives at NestJS Express HTTP pipeline (`backend/src/main.ts`).
2. `helmet()` adds security headers (`backend/src/main.ts`).
3. `ThrottlerGuard` evaluates IP rate limits (default 60 requests per 60,000ms) (`backend/src/app.module.ts`).
4. Global `ValidationPipe` (`class-validator`) transforms payloads, strips non-whitelisted properties, and returns 400 on violations (`backend/src/common/pipes/validation.pipe.ts`).
5. Route guards (such as `ClerkAuthGuard`) verify the authorization header and attach `request.user` (`backend/src/modules/auth/guards/clerk-auth.guard.ts`).
6. Controller routes execution to the module Service (`backend/src/modules/*/*.controller.ts`).
7. Service invokes the Firestore Repository or delegates to `AiService` / `MatchingService` (`backend/src/modules/*/*.service.ts`).
8. `AllExceptionsFilter` and `HttpExceptionFilter` catch any thrown errors and format uniform error payloads (`backend/src/common/filters/`).

### Sync vs Async Work
- **Synchronous Operations**: User registration, profile updates, manual twin creation, candidate scoring, fetching conversations, listing notifications, and reading health status (`backend/src/modules/`).
- **Asynchronous Operations**:
  - Twin-to-twin conversations trigger compatibility analysis in a detached background Promise: `this.triggerCompatibilityAnalysis(conversation.id).catch(...)` (`backend/src/modules/conversation/conversation.service.ts:97-99`).
  - The BullMQ scheduler executes cron-like scan and twin process jobs asynchronously off the main request thread (`backend/src/modules/scheduler/twin-wake.processor.ts`).

### Background Jobs and Queue Architecture
- **Queue Name**: `twin-wake` (`backend/src/modules/scheduler/twin-wake.job.ts:12`).
- **Repeatable SCAN Job**: `SchedulerService.onModuleInit()` registers a recurring job with stable ID `twin-wake-scan-repeatable` running every `SCHEDULER_INTERVAL_MINUTES` (default 5 minutes) (`backend/src/modules/scheduler/scheduler.service.ts:36-63`).
- **Fan-Out PROCESS Jobs**: When the SCAN job finds twins where `nextWake <= now` and status is not `TALKING`/`EVALUATING`, it enqueues a batch of `process-twin-wake` jobs using deterministic IDs: `twin:${twinId}:${scheduledWake}` (`backend/src/modules/scheduler/twin-wake.processor.ts:83-104`). BullMQ deduplicates any duplicate enqueues.
- **Worker Concurrency**: Worker concurrency defaults to `SCHEDULER_BATCH_SIZE` (default 5) (`backend/src/modules/scheduler/twin-wake.processor.ts:23`).
- **Jitter Rescheduling**: Each twin's `nextWake` is rescheduled to `now + SCHEDULER_BASE_MINUTES (default 60m) + random(0, SCHEDULER_JITTER_MINUTES (default 15m))` (`backend/src/modules/scheduler/twin-wake.processor.ts:172-180`).

### Caching
- No Redis caching layer is implemented for entity lookups or read queries. Lookups hit Firestore directly via the repository classes (`backend/src/firebase/firebase.repository.ts`).

### Retries & Error Handling
- **AI HTTP Client**: `AiService` implements up to 3 retry attempts for transient errors (`ECONNABORTED`, `ETIMEDOUT`, network failures, HTTP 500, 502, 503, 504) with exponential backoff: `Math.pow(2, attempt) * 1000` ms (`backend/src/modules/ai/ai.service.ts:61-100`). HTTP 4xx client errors fail fast without retry.
- **Twin Process Jobs**: BullMQ jobs are configured with 3 attempts and exponential backoff (2,000ms initial delay). If all attempts fail, `safeRevert()` sets the twin status back to `ACTIVE` so the twin does not remain frozen in `SEARCHING` (`backend/src/modules/scheduler/twin-wake.processor.ts:158-166`).

### Scalability Limits & Bottlenecks
- **All-Profiles Full Scan**: `MatchingService.startMatching()` executes `this.profilesService.getAllProfiles()`, fetching the entire Firestore `profiles` collection into Node.js memory before running JS filtering and scoring (`backend/src/modules/matching/matching.service.ts:52-60`). This will cause OOM and latency degradation at scale.
- **Firestore Sequential Polling**: The SCAN job fetches all eligible twins whose `nextWake <= now`. As the twin population grows into tens of thousands, scanning will require pagination and Firestore composite index optimization (`backend/src/modules/twins/twins.service.ts`).
- **Single Process Monolith**: When `SchedulerModule` is enabled, BullMQ worker threads run inside the same NestJS process as the HTTP API (`backend/src/app.module.ts`), competing for event-loop execution.

---

## 6. Data Model of TwinLink

Data is stored across 6 collections in Firebase Firestore (`backend/src/firebase/firebase.repository.ts`).

```
┌──────────────┐          1:1          ┌───────────────────┐
│    users     ├───────────────────────┤     profiles      │
│  (clerkId)   │                       │ (userId = clerkId)│
└──────┬───────┘                       └───────────────────┘
       │
       │ 1:1
┌──────▼───────────┐
│      twins       │
│(userId = clerkId)│
└──────┬───────────┘
       │
       ├───────────────────────────────────────────┐
       │ 1:N                                       │ 1:N
┌──────▼───────────┐                       ┌───────▼───────────┐
│     matches      │                       │   conversations   │
│(userA, userB)    │◄──────────────────────┤  (userA, userB)   │
│(twinA, twinB)    │    conversationId     │  (twinA, twinB)   │
└──────────────────┘                       └───────────────────┘
```

### 1. `users` Collection
- **File**: `backend/src/modules/users/entities/user.entity.ts`
- **Firestore Collection**: `users` (`backend/src/modules/users/users.repository.ts:10`)
- **Fields**:
  - `id` (string): Firestore document ID.
  - `clerkId` (string): Clerk user identifier (`user_...`).
  - `email` (string): User email address.
  - `name` (string): Full name of the user.
  - `createdAt` (string): ISO 8601 timestamp.
  - `updatedAt` (string): ISO 8601 timestamp.

### 2. `profiles` Collection
- **File**: `backend/src/modules/profiles/entities/profile.entity.ts`
- **Firestore Collection**: `profiles` (`backend/src/modules/profiles/profiles.repository.ts:10`)
- **Fields**:
  - `id` (string): Firestore document ID.
  - `userId` (string): Foreign key referencing Clerk user ID.
  - `age` (number): User age.
  - `gender` (enum `Gender`: `MALE`, `FEMALE`, `NON_BINARY`, `OTHER`, `PREFER_NOT_TO_SAY`) (`backend/src/modules/profiles/enums/gender.enum.ts`).
  - `location` (object):
    - `city` (string)
    - `state` (string, optional)
    - `country` (string)
    - `coordinates` (object optional: `{ lat: number, lng: number }`)
  - `personality` (object): Big Five traits:
    - `openness` (number, 0.0 - 1.0)
    - `conscientiousness` (number, 0.0 - 1.0)
    - `extraversion` (number, 0.0 - 1.0)
    - `agreeableness` (number, 0.0 - 1.0)
    - `neuroticism` (number, 0.0 - 1.0)
  - `values` (string[]): List of core values (e.g. `["growth", "honesty"]`).
  - `interests` (string[]): List of hobbies/passions.
  - `communicationStyle` (string): e.g. `"direct"`, `"thoughtful"`, `"casual"`.
  - `goals` (object):
    - `relationship` (string): e.g. `"long_term"`, `"dating"`, `"co-founder"`.
    - `personal` (string[])
    - `timeline` (string, optional)
  - `preferences` (object):
    - `ageRange` (object: `{ min: number, max: number }`)
    - `genderPreference` (Gender[])
    - `maxDistance` (number, optional): Max distance in km.
    - `dealBreakers` (string[])
  - `dealBreakers` (string[]): Duplicate top-level list of deal breaker strings.
  - `lifestyle` (object):
    - `schedule` (string): e.g. `"flexible"`, `"early_bird"`
    - `socialLevel` (string)
    - `exercise` (string)
    - `diet` (string, optional)
    - `smoking` (string, optional)
    - `drinking` (string, optional)
  - `languages` (string[]): Spoken languages.
  - `profession` (object):
    - `title` (string)
    - `industry` (string, optional)
    - `company` (string, optional)
  - `completenessScore` (number): 0 to 100 percentage.
  - `createdAt` (string): ISO 8601 timestamp.
  - `updatedAt` (string): ISO 8601 timestamp.

### 3. `twins` Collection
- **File**: `backend/src/modules/twins/entities/twin.entity.ts`
- **Firestore Collection**: `twins` (`backend/src/modules/twins/twins.repository.ts:11`)
- **Fields**:
  - `id` (string): Firestore document ID.
  - `userId` (string): Foreign key referencing Clerk user ID.
  - `systemPrompt` (string): Synthesized system prompt instructing the twin how to behave.
  - `memory` (object `TwinMemory`):
    - `conversations` (string[]): List of conversation IDs.
    - `matchHistory` (string[]): List of matched user/twin IDs.
    - `insights` (string[]): Discovered behavioral insights.
    - `preferences` (Record<string, any>)
  - `status` (enum `TwinStatus`): `CREATED`, `ACTIVE`, `SEARCHING`, `TALKING`, `EVALUATING`, `MATCH_FOUND`, `SLEEPING` (`backend/src/modules/twins/enums/twin-status.enum.ts`).
  - `nextWake` (string): ISO 8601 timestamp for next scheduled wake.
  - `lastWake` (string): ISO 8601 timestamp of previous wake.
  - `version` (number): Incremental version number.
  - `createdAt` (string): ISO 8601 timestamp.
  - `updatedAt` (string): ISO 8601 timestamp.

### 4. `matches` Collection
- **File**: `backend/src/modules/matching/entities/match.entity.ts`
- **Firestore Collection**: `matches` (`backend/src/modules/matching/matching.repository.ts:14`)
- **Fields**:
  - `id` (string): Firestore document ID.
  - `userA` (string): Clerk user ID of first participant.
  - `userB` (string): Clerk user ID of second participant.
  - `twinA` (string): Twin ID of first participant.
  - `twinB` (string): Twin ID of second participant.
  - `compatibilityScore` (number): Overall score (0-100).
  - `confidenceScore` (number): Confidence metric (0-100).
  - `status` (enum `MatchStatus`): `PENDING`, `ACTIVE`, `COMPLETED`, `REJECTED` (`backend/src/modules/matching/enums/match-status.enum.ts`).
  - `summary` (string): Narrative rationale for match.
  - `strengths` (string[]): Key compatibility strengths.
  - `weaknesses` (string[]): Potential points of friction.
  - `recommendation` (string): Recommendation summary.
  - `conversationId` (string, optional): Associated conversation ID.
  - `createdAt` (string): ISO 8601 timestamp.
  - `updatedAt` (string): ISO 8601 timestamp.

### 5. `conversations` Collection
- **File**: `backend/src/modules/conversation/entities/conversation.entity.ts`
- **Firestore Collection**: `conversations` (`backend/src/modules/conversation/conversation.repository.ts:13`)
- **Fields**:
  - `id` (string): Firestore document ID.
  - `twinA` (string): Twin ID of initiator.
  - `twinB` (string): Twin ID of target.
  - `userA` (string): Clerk user ID of initiator.
  - `userB` (string): Clerk user ID of target.
  - `messages` (array of `ConversationMessage`):
    - `role` (`'twin_a'` | `'twin_b'`)
    - `content` (string)
    - `timestamp` (string)
  - `summary` (string): Dialogue summary.
  - `topicsDiscussed` (string[]): List of topics covered.
  - `emotionalTone` (string): e.g. `"friendly and curious"`.
  - `compatibilityScore` (number): Initially 0, updated after evaluation.
  - `status` (string): `'IN_PROGRESS'` | `'COMPLETED'` | `'FAILED'`.
  - `createdAt` (string): ISO 8601 timestamp.
  - `updatedAt` (string): ISO 8601 timestamp.

### 6. `notifications` Collection
- **File**: `backend/src/modules/notifications/entities/notification.entity.ts`
- **Firestore Collection**: `notifications` (`backend/src/modules/notifications/notifications.repository.ts:10`)
- **Fields**:
  - `id` (string): Firestore document ID.
  - `userId` (string): Recipient Clerk user ID.
  - `type` (enum `NotificationType`): `MATCH_FOUND`, `CONVERSATION_COMPLETE`, `TWIN_UPDATED` (`backend/src/modules/notifications/enums/notification-type.enum.ts`).
  - `title` (string): Notification title.
  - `message` (string): Notification message text.
  - `data` (Record<string, any>): Metadata payload.
  - `read` (boolean): Read flag.
  - `createdAt` (string): ISO 8601 timestamp.

### Firestore Indexes & Queries
- Query `collection.where('userId', '==', userId)` used across `users`, `profiles`, `twins`, `notifications` (`backend/src/firebase/firebase.repository.ts`).
- Query `collection.where('nextWake', '<=', now)` used by twin wake scan (`backend/src/modules/twins/twins.repository.ts:31`).
- Custom compound queries:
  - `matches` queries `where('userA', '==', userId)` and `where('userB', '==', userId)` separately (`backend/src/modules/matching/matching.repository.ts:25-34`).
  - `notifications` queries `where('userId', '==', userId)` and filters `!doc.read` in memory (`backend/src/modules/notifications/notifications.repository.ts:26-30`).

---

## 7. API Reference for TwinLink

### NestJS Backend API (Port 3001)

| Method | Path | Input Payload | Output | Auth | Implementing File |
|---|---|---|---|---|---|
| `GET` | `/v1/health` | None | `{ status: string, info: Record<string, any> }` | None (Public) | `backend/src/health.controller.ts:32` |
| `GET` | `/v1/health/live` | None | `{ status: "ok", timestamp: string }` | None (Public) | `backend/src/health.controller.ts:54` |
| `POST` | `/v1/auth/register` | None (reads token) | `{ userId, email, isNewUser, message }` | Bearer JWT | `backend/src/modules/auth/auth.controller.ts:19` |
| `POST` | `/v1/auth/login` | None (reads token) | `{ userId, email, isNewUser, message }` | Bearer JWT | `backend/src/modules/auth/auth.controller.ts:39` |
| `GET` | `/v1/users/me` | None | `User` object | Bearer JWT | `backend/src/modules/users/users.controller.ts:19` |
| `PUT` | `/v1/users/me` | `UpdateUserDto` (`{ name?: string, email?: string }`) | Updated `User` object | Bearer JWT | `backend/src/modules/users/users.controller.ts:27` |
| `GET` | `/v1/profiles/me` | None | `Profile` object (creates skeleton if missing) | Bearer JWT | `backend/src/modules/profiles/profiles.controller.ts:19` |
| `PUT` | `/v1/profiles/me` | `UpdateProfileDto` (partial profile fields) | Updated `Profile` with new `completenessScore` | Bearer JWT | `backend/src/modules/profiles/profiles.controller.ts:31` |
| `POST` | `/v1/twins/create` | `CreateTwinDto` (`{ customPromptAdditions?: string }`) | Newly created `Twin` entity | Bearer JWT | `backend/src/modules/twins/twins.controller.ts:23` |
| `GET` | `/v1/twins/me` | None | Current user's `Twin` entity | Bearer JWT | `backend/src/modules/twins/twins.controller.ts:31` |
| `PUT` | `/v1/twins/me` | `UpdateTwinDto` (`{ status?: TwinStatus, customPromptAdditions?: string }`) | Updated `Twin` entity | Bearer JWT | `backend/src/modules/twins/twins.controller.ts:40` |
| `POST` | `/v1/matching/start` | `StartMatchingDto` (`{ maxCandidates?: number }`) | `{ success: boolean, candidatesFound: number, data: ScoredCandidate[] }` | Bearer JWT | `backend/src/modules/matching/matching.controller.ts:21` |
| `GET` | `/v1/matching/recommendations` | None | `Match[]` sorted by `compatibilityScore` descending | Bearer JWT | `backend/src/modules/matching/matching.controller.ts:32` |
| `GET` | `/v1/matching/history` | None | `Match[]` for user | Bearer JWT | `backend/src/modules/matching/matching.controller.ts:39` |
| `POST` | `/v1/conversation/start` | `StartConversationDto` (`{ targetUserId: string, context?: string, maxTurns?: number }`) | Created `Conversation` entity with turns & summary | Bearer JWT | `backend/src/modules/conversation/conversation.controller.ts:22` |
| `GET` | `/v1/conversation/:id` | Route param `:id` | `Conversation` entity | Bearer JWT | `backend/src/modules/conversation/conversation.controller.ts:34` |
| `GET` | `/v1/conversation` | None | `Conversation[]` involving current user | Bearer JWT | `backend/src/modules/conversation/conversation.controller.ts:41` |
| `POST` | `/v1/compatibility/analyze` | `AnalyzeCompatibilityDto` (`{ conversationId: string }`) | `CompatibilityResultDto` (scores, strengths, weaknesses) | Bearer JWT | `backend/src/modules/compatibility/compatibility.controller.ts:21` |
| `GET` | `/v1/notifications` | None | `AppNotification[]` for current user | Bearer JWT | `backend/src/modules/notifications/notifications.controller.ts:18` |
| `GET` | `/v1/notifications/unread` | None | `AppNotification[]` unread for current user | Bearer JWT | `backend/src/modules/notifications/notifications.controller.ts:25` |
| `PATCH` | `/v1/notifications/:id/read` | Route param `:id` | Void (200 OK) | Bearer JWT | `backend/src/modules/notifications/notifications.controller.ts:34` |

### FastAPI AI Engine API (Port 8000)

| Method | Path | Input Payload | Output | Auth | Implementing File |
|---|---|---|---|---|---|
| `GET` | `/` | None | `{ service: string, status: "healthy", version: "1.0.0" }` | None | `fastapi-engine/main.py:52` |
| `GET` | `/health` | None | `{ status: "healthy", environment: string, ai_provider: string }` | None | `fastapi-engine/main.py:62` |
| `POST` | `/generate-twin` | `GenerateTwinRequest` (personality, values, interests, communicationStyle, goals, lifestyle, preferences) | `GenerateTwinResponse` (systemPrompt, personalitySummary, communicationGuidelines, reasoningFramework) | None (Internal) | `fastapi-engine/app/routers/twin_router.py:15` |
| `POST` | `/conversation` | `ConversationRequest` (twinA: TwinContext, twinB: TwinContext, context?: string, maxTurns?: number) | `ConversationResponse` (messages: ConversationMessage[], summary: string, topicsDiscussed: string[], emotionalTone: string) | None (Internal) | `fastapi-engine/app/routers/conversation_router.py:15` |
| `POST` | `/compatibility` | `CompatibilityRequest` (transcript, twinAProfile, twinBProfile, conversationSummary) | `CompatibilityResponse` (compatibilityScore, confidenceScore, strengths, weaknesses, recommendation, summary, detailedAnalysis) | None (Internal) | `fastapi-engine/app/routers/compatibility_router.py:15` |

---

## 8. Key Flows of TwinLink

### Flow 1: User Signup, Profile Onboarding & Digital Twin Synthesis
1. **User Sign Up**: User clicks "Continue with Google" on `/signup` (`Frontend/app/signup/page.tsx:34`). Clerk's `signIn.authenticateWithRedirect()` redirects user to Google OAuth, then to `/sso-callback`, creating a session cookie (`Frontend/app/sso-callback/page.tsx`).
2. **Onboarding Questionnaire**: Next.js middleware redirects new users without `onboardingComplete` in metadata to `/onboarding` (`Frontend/middleware.ts:41-43`). User fills in 11 steps covering basic info, Big Five personality traits, lifestyle, and goals (`Frontend/app/onboarding/page.tsx`).
3. **Save Metadata**: User clicks finish. `handleComplete()` stores formData into Clerk user `unsafeMetadata` (`Frontend/app/onboarding/page.tsx:80-86`).
4. **Backend Sync**: When making requests, frontend transmits Bearer JWT to NestJS `/v1/auth/register` (`Frontend/lib/api.ts:103`). `ClerkAuthGuard` calls `verifyToken()` (`backend/src/modules/auth/guards/clerk-auth.guard.ts:26`). `AuthService.syncUser()` checks if the user exists in Firestore `users`; if not, creates a new `User` document (`backend/src/modules/auth/auth.service.ts:17-32`).
5. **Profile Update & Score**: Calling `PUT /v1/profiles/me` invokes `ProfilesService.updateProfile()` (`backend/src/modules/profiles/profiles.service.ts:38`). The service writes profile fields and computes `calculateCompleteness()` across 13 required attributes (`backend/src/modules/profiles/profiles.service.ts:84-99`).
6. **Twin Creation Gate**: User triggers `POST /v1/twins/create` (`backend/src/modules/twins/twins.controller.ts:23`). `TwinsService.createTwin()` checks `profile.completenessScore < 60`; if below 60%, throws `BadRequestException` (`backend/src/modules/twins/twins.service.ts:30-32`).
7. **AI Prompt Synthesis**: If score >= 60%, `TwinsService` maps profile fields into `GenerateTwinRequestDto` and calls `AiService.generateTwin()` (`backend/src/modules/twins/twins.service.ts:39-49`).
8. **FastAPI Processing**: `AiService` sends HTTP POST to `http://localhost:8000/generate-twin` (`backend/src/modules/ai/ai.service.ts:32`). FastAPI's `generate_twin_profile()` parses Big Five values and produces `systemPrompt`, `personalitySummary`, and `reasoningFramework` (`fastapi-engine/app/services/twin_service.py:29-85`).
9. **Persistence**: `TwinsService` creates a new Firestore document in `twins` with status `CREATED`, initializes empty memory (`conversations: []`, `matchHistory: []`), and sets `nextWake` to 24 hours in the future (`backend/src/modules/twins/twins.service.ts:54-69`).

### Flow 2: Candidate Matching, Twin-to-Twin Conversation & Compatibility Analysis
1. **Trigger Matching**: User or client calls `POST /v1/matching/start` with `{ maxCandidates: 10 }` (`backend/src/modules/matching/matching.controller.ts:23`).
2. **Retrieve Candidates**: `MatchingService.startMatching()` loads current user's profile and twin (`backend/src/modules/matching/matching.service.ts:39-42`). It updates twin status to `SEARCHING`, then queries `this.profilesService.getAllProfiles()`, excluding the current user's own profile (`backend/src/modules/matching/matching.service.ts:48-53`).
3. **Filter Pipeline**: The candidate pool passes through `CandidateFilterEngine.filterCandidates()`, running 6 sequential filters: `intentFilter`, `ageFilter`, `genderPreferenceFilter`, `locationFilter` (haversine formula <= maxDistance), `languageFilter`, and `dealBreakerFilter` (`backend/src/modules/matching/engine/candidate-filter.engine.ts:22-86`). Candidates failing any hard constraint are eliminated with `eliminatedBy` reason.
4. **Scoring Pipeline**: Passing candidates enter `ScoringEngine.scoreCandidate()` (`backend/src/modules/matching/engine/scoring.engine.ts:27-56`). The engine computes:
   - Jaccard similarity for interests (25%) and values (25%).
   - Manhattan distance across 5 Big Five traits normalized 0-100 (20%).
   - Lifestyle schedule/exercise overlap (15%).
   - Communication style equality (10%).
   - Goal timeline alignment (5%).
   The weighted total score (0-100) is returned, and candidates are ranked descending.
5. **Start Conversation**: Top candidate's user ID is passed to `POST /v1/conversation/start` (`backend/src/modules/conversation/conversation.controller.ts:22`).
6. **Twin Lock**: `ConversationService.startConversation()` loads both twins and profiles, verifying neither twin has status `TALKING` (`backend/src/modules/conversation/conversation.service.ts:40-42`). Both twin statuses are updated to `TALKING` in Firestore (`backend/src/modules/conversation/conversation.service.ts:49-50`).
7. **Simulate Dialogue**: `AiService.runConversation()` dispatches twin system prompts and profiles to FastAPI `/conversation` (`backend/src/modules/ai/ai.service.ts:40`). FastAPI's `simulate_conversation()` identifies common interests/values and generates 6 dialogue phases: greeting, interests, values, goals, lifestyle, and closing (`fastapi-engine/app/services/conversation_service.py:78-100`).
8. **Save Transcript & Status Change**: `ConversationService` persists the generated transcript into Firestore collection `conversations` with status `COMPLETED`. Both twins transition to status `EVALUATING`, and the conversation ID is appended to each twin's `memory.conversations` array (`backend/src/modules/conversation/conversation.service.ts:86-94`).
9. **Compatibility Analysis**: `ConversationService` immediately triggers `this.triggerCompatibilityAnalysis(conversation.id)` as an unawaited background task (`backend/src/modules/conversation/conversation.service.ts:97`).
10. **Scoring & Match Decision**: `CompatibilityService.analyzeCompatibility()` sends the conversation messages and profiles to FastAPI `/compatibility` (`backend/src/modules/compatibility/compatibility.service.ts:51`). FastAPI scores 5 dimensions and returns `compatibilityScore` (`fastapi-engine/app/services/compatibility_service.py:16-130`).
    - If `compatibilityScore >= 70`: `MatchingService.createMatch()` persists a document in `matches` (`backend/src/modules/matching/matching.service.ts:93-109`), and both twins update status to `MATCH_FOUND` (`backend/src/modules/compatibility/compatibility.service.ts:63-64`).
    - If `compatibilityScore < 70`: Both twins revert status to `ACTIVE` (`backend/src/modules/compatibility/compatibility.service.ts:67-68`).

### Flow 3: Autonomous Twin Wake Scheduling via BullMQ & Redis
1. **Scheduler Boot**: On NestJS application boot, `SchedulerService.onModuleInit()` executes (`backend/src/modules/scheduler/scheduler.service.ts:33`). It adds a repeatable job named `scan-eligible-twins` to BullMQ queue `twin-wake` with stable ID `twin-wake-scan-repeatable` and interval `SCHEDULER_INTERVAL_MINUTES` (5 min) (`backend/src/modules/scheduler/scheduler.service.ts:51-62`).
2. **SCAN Job Execution**: When the cron timer fires in Redis, BullMQ delivers the job to `TwinWakeProcessor.process()`, routing to `handleScan()` (`backend/src/modules/scheduler/twin-wake.processor.ts:53-54`).
3. **Database Query for Due Twins**: `TwinsService.getEligibleTwins(now)` queries Firestore `twins` collection where `nextWake <= now` (`backend/src/modules/twins/twins.service.ts:167-175`).
4. **Batch Fan-Out**: For each slice of 5 twins (`SCHEDULER_BATCH_SIZE`), `handleScan()` calls `wakeQueue.addBulk()`, enqueuing individual `process-twin-wake` jobs with deterministic IDs: `buildProcessJobId(twin.id, twin.nextWake)` (`backend/src/modules/scheduler/twin-wake.processor.ts:83-104`). BullMQ deduplicates any identical job IDs.
5. **PROCESS Job Execution**: BullMQ worker concurrency runs up to 5 `process-twin-wake` jobs concurrently via `handleProcess()` (`backend/src/modules/scheduler/twin-wake.processor.ts:119`).
6. **Idempotency Guard**: Worker loads the twin from Firestore and checks `if (twin.nextWake !== scheduledWake)`. If `nextWake` was already updated by another process, it skips execution (`backend/src/modules/scheduler/twin-wake.processor.ts:132-136`).
7. **Concurrency Guard**: If `twin.status` is currently `TALKING` or `EVALUATING`, the worker skips the cycle to prevent interrupting an ongoing conversation (`backend/src/modules/scheduler/twin-wake.processor.ts:140-143`).
8. **Cycle Execution**: Worker sets twin status to `SEARCHING` and triggers `MatchingService.startMatching(userId, 10)` (`backend/src/modules/scheduler/twin-wake.processor.ts:146-147`).
9. **Next Wake Calculation with Jitter**: Worker calculates a jittered next wake: `now + 60 minutes (SCHEDULER_BASE_MINUTES) + random(0, 15 minutes)` (`backend/src/modules/scheduler/twin-wake.processor.ts:172-180`).
10. **State Reset**: Worker updates `nextWake` in Firestore and reverts twin status to `ACTIVE` (`backend/src/modules/scheduler/twin-wake.processor.ts:150-151`). If processing fails, on the final attempt `safeRevert()` ensures the twin is restored to `ACTIVE` rather than stranded in `SEARCHING` (`backend/src/modules/scheduler/twin-wake.processor.ts:158-163`).

---

## 9. AI and LLM Details of TwinLink

### Models & Provider Configuration
- **Configured LLMs**: `fastapi-engine/app/core/config.py:18-20` defines:
  - `AI_PROVIDER = "openai"` (with support noted for `"gemini"` and `"anthropic"`)
  - `OPENAI_MODEL = "gpt-4o"`
  - `DEFAULT_TEMPERATURE = 0.8`
  - `MAX_CONVERSATION_TURNS = 10`
- **Current Runtime Implementation**: The codebase contains intelligent template and heuristic fallbacks for all three services (`fastapi-engine/app/services/twin_service.py:5-7`, `fastapi-engine/app/services/conversation_service.py:5-7`, `fastapi-engine/app/services/compatibility_service.py:5-7`). Outbound HTTP calls to OpenAI/Anthropic/Gemini SDKs are not executed, and neither `openai` nor `google-generativeai` is listed in `fastapi-engine/requirements.txt`.

### Prompt Design & System Persona Generation
- **Function**: `_build_system_prompt()` in `fastapi-engine/app/services/twin_service.py:29-85`.
- **Generated Prompt Structure**:
  - **Persona Role**: "You are an AI Digital Twin representing a real person. Your role is to authentically represent this person in conversations with other Digital Twins to evaluate compatibility."
  - **Big Five Profile**: Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism formatted as decimal values and human-readable qualitative labels (`"very low"` to `"very high"`).
  - **Core Values**: Comma-separated list extracted from user profile.
  - **Interests**: User interest keywords.
  - **Communication Style**: Directives telling the model how to adapt tone and pacing.
  - **Goals & Timeline**: Relationship and personal goals.
  - **Lifestyle**: Schedule, social activity level, and exercise habits.
  - **Behavioral Guidelines**: Rules requiring the twin to stay authentic, ask thoughtful questions, express aligned opinions, and flag deal-breakers.
  - **Reasoning Framework**: Explicit instructions prioritizing value alignment, communication style compatibility, lifestyle fit, and shared goals.

### Multi-Turn Conversation Simulation Structure
- **Function**: `_generate_conversation_turns()` in `fastapi-engine/app/services/conversation_service.py:58-100`.
- **Dialogue Phases**:
  1. `greeting`: Opening greeting introducing themselves based on extraversion.
  2. `interests`: Discussion of common hobbies extracted via set intersection `interests_a & interests_b`.
  3. `values`: Exchange about core principles and motivations.
  4. `goals`: Sharing timeline and relationship/professional ambitions.
  5. `lifestyle`: Reviewing day-to-day schedules and work/life balance.
  6. `closing`: Wrap-up expressing enthusiasm or polite closing.
- **Emotional Tone Detection**: Evaluates total shared interests and values:
  - `>= 5`: `"warm and enthusiastic"`
  - `>= 3`: `"friendly and curious"`
  - `>= 1`: `"polite and exploratory"`
  - `< 1`: `"cordial but reserved"` (`fastapi-engine/app/services/conversation_service.py:45-56`).

### Compatibility Scoring Dimensions & Mathematics
- **Function**: `analyze_compatibility()` in `fastapi-engine/app/services/compatibility_service.py:16-130`.
- **Scoring Formulas**:
  - **Emotional Compatibility**: Weighted similarity on Big Five traits (`openness: 1.0`, `conscientiousness: 0.8`, `extraversion: 0.6`, `agreeableness: 1.0`, `neuroticism: 0.7`). Formula: `1.0 - abs(val_a - val_b)` (`fastapi-engine/app/services/compatibility_service.py:79`).
  - **Intellectual Connection**: 50% Jaccard similarity on interests + 50% openness trait compatibility (`fastapi-engine/app/services/compatibility_service.py:108-115`).
  - **Lifestyle Alignment**: Schedule matching (same schedule = 100%, flexible with early/night = 75%, early with night = 25%), social level distance penalty, exercise frequency comparison (`fastapi-engine/app/services/compatibility_service.py:86-126`).
  - **Values Alignment**: Jaccard similarity on core values: `(len(intersection) / len(union)) * 100` (`fastapi-engine/app/services/compatibility_service.py:32-45`).
  - **Communication Compatibility**: Style equality comparison (exact match = 95%, complementary match = 80%, mismatch = 50%) (`fastapi-engine/app/services/compatibility_service.py:145-175`).
  - **Overall Score**: Weighted composite:
    - Values: 30%
    - Communication: 25%
    - Emotional: 20%
    - Lifestyle: 15%
    - Intellectual: 10%
- **Recommendation Thresholds**:
  - `>= 85`: `STRONG_MATCH`
  - `>= 70`: `GOOD_MATCH`
  - `>= 55`: `MODERATE_MATCH`
  - `>= 40`: `WEAK_MATCH`
  - `< 40`: `NO_MATCH` (`fastapi-engine/app/services/compatibility_service.py:280-295`).

### Cost, Latency, Embeddings & Vector Store
- **Embeddings & Vector Store**: None. Not found in code. Candidate filtering and candidate ranking use deterministic Jaccard similarity and Manhattan distance rather than vector embeddings.
- **Chunking**: None. Transcripts are passed as complete turn-based JSON arrays.
- **Latency / Cost Considerations**: Because the current service uses in-process Python algorithms, request latency is under 50ms with zero token API costs. Transitioning to live GPT-4o calls for 10-turn dialogues would consume an estimated 3,000–5,000 tokens per twin conversation ($0.03–$0.05 per conversation) with 5–15 seconds latency per simulation (inferred).

---

## 10. Auth, Security and Secrets Handling in TwinLink

### Authentication Mechanism
1. **User Sign In / Sign Up**: Managed via Clerk OAuth (`Frontend/app/login/page.tsx`, `Frontend/app/signup/page.tsx`).
2. **Session Verification in Next.js**: `clerkMiddleware()` intercepts frontend routes. Public routes (`/`, `/login`, `/signup`, `/sso-callback`, `/api/webhooks`) are allowed through. Protected routes inspect session claims for `onboardingComplete` (`Frontend/middleware.ts:16-46`).
3. **Backend Bearer Token Verification**: All private NestJS routes require `ClerkAuthGuard`. The guard inspects `Authorization: Bearer <token>` and executes:
   ```typescript
   const payload = await verifyToken(token, { secretKey });
   ```
   from `@clerk/backend` (`backend/src/modules/auth/guards/clerk-auth.guard.ts:26`).
4. **Current User Extraction**: Custom parameter decorator `@CurrentUser()` extracts `request.user` containing `{ userId: payload.sub, email, firstName, lastName }` (`backend/src/common/decorators/current-user.decorator.ts`).

### Security Controls Implemented
- **Helmet**: Express middleware setting secure HTTP headers (X-Content-Type-Options, Strict-Transport-Security, X-Frame-Options) (`backend/src/main.ts:29`).
- **Rate Limiting**: `ThrottlerGuard` from `@nestjs/throttler` enforces a default limit of 60 requests per 60 seconds per IP (`backend/src/app.module.ts:49-56`).
- **Payload Validation**: `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true` strips unexpected input properties and rejects invalid DTOs (`backend/src/common/pipes/validation.pipe.ts:14-18`).
- **CORS Restrictions**: Configurable allowed origins (`CORS_ORIGINS`) with explicit allowed methods and headers (`backend/src/main.ts:32-40`).
- **Self-Conversation Prevention**: Guard in `ConversationService.startConversation()` throws `BadRequestException` if `targetUserId === userId` (`backend/src/modules/conversation/conversation.service.ts:32-34`).

### Vulnerabilities & Security Weaknesses Noted in Code
1. **Unchecked Target User Access in Conversations**: `GET /v1/conversation/:id` takes an ID parameter and returns the conversation without verifying if `currentUser.userId` matches `conversation.userA` or `conversation.userB` (`backend/src/modules/conversation/conversation.controller.ts:34-36`). Any authenticated user who knows or guesses a conversation ID can view private transcripts.
2. **Unchecked Notification Read Modification**: `PATCH /v1/notifications/:id/read` marks a notification as read without confirming that the notification belongs to the calling user (`backend/src/modules/notifications/notifications.controller.ts:34-36`).
3. **Client-Side Profile Injection in AI Requests**: `ConversationService.startConversation()` accepts `dto.context` and `dto.maxTurns` directly from the client without clamping `maxTurns` in the backend DTO (`backend/src/modules/conversation/dto/start-conversation.dto.ts`).
4. **Hardcoded Placeholder Secret Key**: In `backend/src/modules/matching/matching.service.ts:12`, an unused constant `const RECOMMENDATION_SERVICE_KEY = 'sk-test-FAKE1234567890abcdef';` is committed directly in source code.
5. **Docker Volume Key Exposure**: `backend/docker-compose.yml:26` mounts `./private.json:/app/private.json:ro`. If the repository root is copied or container image is shared, Firebase private service keys could be leaked if not explicitly ignored.

---

## 11. Setup and Deployment for TwinLink

### Prerequisites
- Node.js 20+
- pnpm (`npm install -g pnpm`)
- Python 3.11+
- Redis 7+ (local or Docker)
- Firebase project with Firestore enabled
- Clerk account with API keys

### Environment Variable Names (No Values)

#### Backend (`backend/.env`)
- `PORT`
- `NODE_ENV`
- `CORS_ORIGINS`
- `CLERK_SECRET_KEY`
- `CLERK_PUBLISHABLE_KEY`
- `FIREBASE_SERVICE_ACCOUNT_PATH`
- `FIREBASE_PROJECT_ID` (alternative to service account path)
- `FIREBASE_CLIENT_EMAIL` (alternative to service account path)
- `FIREBASE_PRIVATE_KEY` (alternative to service account path)
- `REDIS_HOST`
- `REDIS_PORT`
- `REDIS_PASSWORD`
- `REDIS_DB`
- `AI_SERVICE_URL`
- `AI_SERVICE_TIMEOUT`
- `AI_SERVICE_MAX_RETRIES`
- `THROTTLE_TTL`
- `THROTTLE_LIMIT`
- `SCHEDULER_INTERVAL_MINUTES`
- `SCHEDULER_BASE_MINUTES`
- `SCHEDULER_JITTER_MINUTES`
- `SCHEDULER_BATCH_SIZE`
- `LOG_LEVEL`

#### FastAPI AI Engine (`fastapi-engine/.env`)
- `HOST`
- `PORT`
- `ENVIRONMENT`
- `CORS_ORIGINS`
- `AI_PROVIDER`
- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `MAX_CONVERSATION_TURNS`
- `DEFAULT_TEMPERATURE`

#### Frontend (`Frontend/.env.local`)
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`
- `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`
- `NEXT_PUBLIC_API_URL`

### Local Development Setup

#### 1. Start Redis
```bash
docker run -d --name twinlink-redis -p 6379:6379 redis:7-alpine
```

#### 2. Start FastAPI AI Engine
```bash
cd fastapi-engine
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

#### 3. Start NestJS Backend
```bash
cd backend
pnpm install
cp .env.example .env
# Place your Firebase service account private.json in backend/private.json
pnpm start:dev
```
- Swagger Documentation: `http://localhost:3001/api/docs`
- Health Probe: `http://localhost:3001/v1/health`

#### 4. Start Next.js Frontend
```bash
cd Frontend
pnpm install
# Configure .env.local with Clerk keys and NEXT_PUBLIC_API_URL=http://localhost:3001
pnpm dev
```
- Web Application: `http://localhost:3000`

### Docker Compose Multi-Container Deployment
From `backend/`:
```bash
docker-compose up -d
```
Runs:
- `twinlink-backend` on port `3001`
- `twinlink-ai-engine` on port `8000`
- `twinlink-redis` on port `6379`

---

## 12. Testing of TwinLink

### What is Tested
- **Unit Tests**: None. `backend/package.json` contains scripts (`test`, `test:cov`, `test:e2e`), but there are no `*.spec.ts` files in `backend/src`. Not found in code.
- **FastAPI Tests**: None. There are no test scripts or test files in `fastapi-engine`. Not found in code.
- **Frontend Tests**: None. There are no Jest, React Testing Library, Cypress, or Playwright tests in `Frontend`. Not found in code.
- **Clerk Test Page**: A manual test route exists at `Frontend/app/test-clerk/page.tsx` displaying current Clerk user claims and tokens for manual browser verification.

### How to Run Tests (Configured Commands)
- Backend: `cd backend && pnpm test` (Runs Jest against configured paths in `backend/package.json`).
- Backend Coverage: `cd backend && pnpm test:cov`.
- Linter: `cd backend && pnpm lint`.

### Testing Gaps
1. **Critical Filtering & Scoring Logic**: Neither `CandidateFilterEngine` nor `ScoringEngine` has automated test assertions validating edge cases (e.g. candidate with empty interests, boundary ages, zero-distance haversine).
2. **Idempotent Scheduler Logic**: No integration tests verifying that BullMQ de-duplicates `buildProcessJobId` or that `safeRevert()` properly handles worker crash states.
3. **AI Service Retries**: No mock HTTP tests validating that `AiService` retries on 503 and fails fast on 400.
4. **End-to-End Auth Flows**: No automated test simulating Clerk JWT bearer validation against NestJS endpoints.

---

## 13. Design Decisions and Trade-offs of TwinLink

1. **Separation of NestJS Backend and FastAPI AI Engine**
   - **Chosen**: NestJS handles authentication, data validation, business logic, scheduling, and Firestore persistence; FastAPI handles twin synthesis, conversation generation, and compatibility analysis (`backend/src/modules/ai/ai.service.ts`, `fastapi-engine/main.py`).
   - **Alternative**: Single monolithic NestJS backend using LangChain JS / Vercel AI SDK, or full Python backend with Django/FastAPI.
   - **Trade-off**: Requires running and monitoring two separate network services and managing inter-service HTTP timeouts/retries, but allows the AI service to run in a Python ecosystem optimized for future ML/data science models without blocking the Node.js event loop.

2. **NoSQL Firestore vs Relational PostgreSQL with pgvector**
   - **Chosen**: Firebase Firestore NoSQL document store (`backend/src/firebase/firebase.repository.ts`).
   - **Alternative**: PostgreSQL with Drizzle/Prisma and pgvector extension.
   - **Trade-off**: Firestore provides schemaless storage for evolving twin memories and nested profile objects without migration friction, but precludes SQL JOINs and vector cosine indexing. Candidate matching currently requires fetching all profiles into memory.

3. **Deterministic Filtering + Heuristic Fallback vs End-to-End LLM Agent Execution**
   - **Chosen**: Hard constraint filtering in TypeScript followed by structured 6-phase dialogue simulation in Python (`backend/src/modules/matching/engine/candidate-filter.engine.ts`, `fastapi-engine/app/services/conversation_service.py`).
   - **Alternative**: Autonomous LangChain/AutoGPT agents conversing via real-time LLM API calls with vector memory.
   - **Trade-off**: Sub-second execution and zero LLM API costs during development, but lacks the emergent unpredictability and nuanced personalization of live conversational foundation models.

4. **Clerk Managed Auth vs Custom Firebase/JWT Auth**
   - **Chosen**: Clerk for OAuth social login, user metadata, and session management (`Frontend/middleware.ts`, `backend/src/modules/auth/guards/clerk-auth.guard.ts`).
   - **Alternative**: Firebase Auth or custom Passport.js JWT strategy.
   - **Trade-off**: Reduces frontend auth boilerplate and handles Google/GitHub OAuth flows smoothly, but introduces an external vendor dependency and requires syncing Clerk IDs with Firestore documents.

5. **BullMQ + Redis Scheduling vs Standard NestJS `@nestjs/schedule` (node-cron)**
   - **Chosen**: BullMQ queue with repeatable scan jobs and distributed fan-out worker jobs (`backend/src/modules/scheduler/scheduler.service.ts`).
   - **Alternative**: In-memory `setInterval` or NestJS `@Cron()` decorators.
   - **Trade-off**: Requires running a Redis container, but ensures idempotent job delivery across multiple backend replicas, automatic retries with backoff, jitter calculation, and worker concurrency controls.

---

## 14. Challenges and How They Were Solved in TwinLink

1. **Lifecycle Race Condition in Firestore Repository Injection**
   - **Challenge**: Generic repositories extending `FirebaseRepository` need a live Firestore collection reference at construction time. If Firestore was initialized asynchronously in an `onModuleInit` hook, repository constructors ran before Firestore was ready (`backend/src/firebase/firebase.providers.ts`).
   - **Solution**: Built an asynchronous custom provider factory with injection token `FIRESTORE`. NestJS awaits provider resolution before constructing any repositories dependent on it (`backend/src/firebase/firebase.constants.ts`, `backend/src/firebase/firebase.repository.ts:7-19`).

2. **Thundering Herd in Twin Wake Execution**
   - **Challenge**: If thousands of twins wake at the exact same hour or minute, simultaneous matching queries and AI calls would overwhelm the database and AI service (`backend/src/modules/scheduler/twin-wake.processor.ts:170-180`).
   - **Solution**: Implemented randomized jitter rescheduling: `calculateNextWake()` adds a base interval (60 minutes) plus a pseudo-random jitter between 0 and 15 minutes (`SCHEDULER_JITTER_MINUTES`), spreading load smoothly over the timeline.

3. **Stranded Status States on Failure**
   - **Challenge**: If an AI simulation or matching run crashes mid-execution, a twin could remain locked in `SEARCHING`, `TALKING`, or `EVALUATING` forever, preventing future matches (`backend/src/modules/scheduler/twin-wake.processor.ts:154-166`).
   - **Solution**: Wrapped operations in `try/catch/finally` blocks and implemented `safeRevert()`. In `ConversationService` and `CompatibilityService`, errors trigger `Promise.allSettled` to restore twin statuses back to `ACTIVE` (`backend/src/modules/conversation/conversation.service.ts:104-108`, `backend/src/modules/compatibility/compatibility.service.ts:76-80`).

4. **Transient Network Failures Between Microservices**
   - **Challenge**: Calls to the FastAPI AI microservice can time out or drop under load (`backend/src/modules/ai/ai.service.ts:55-100`).
   - **Solution**: Implemented a retry engine in `AiService` that catches retryable codes (`ECONNABORTED`, `ETIMEDOUT`, 5xx), evaluates non-retryable 4xx client errors to fail immediately, and applies exponential backoff delays (`Math.pow(2, attempt) * 1000` ms).

---

## 15. Limitations, Known Bugs, and Improvements for TwinLink

### Known Bugs in Code
1. **Unawaited Promise in `MatchingService.startMatching()`**:
   - In `backend/src/modules/matching/matching.service.ts:39`:
     ```typescript
     const userProfile = this.profilesService.getProfile(userId);
     ```
     `getProfile()` returns a `Promise<Profile>`, but it is missing `await`. `userProfile` is a pending Promise when passed to `filterCandidates(userProfile, candidates)` on line 56, leading to runtime failures or undefined field lookups when filtering.
2. **Off-by-One Candidate Truncation**:
   - In `backend/src/modules/matching/matching.service.ts:63`:
     ```typescript
     return this.scoringEngine.rankCandidates(scoredCandidates, maxCandidates).slice(0, maxCandidates - 1);
     ```
     If `maxCandidates` is 10, `.slice(0, 9)` returns 9 candidates instead of 10.
3. **Flawed Substring Check in `DealBreakerFilter`**:
   - In `backend/src/modules/matching/engine/candidate-filter.engine.ts:158-171`:
     `dealBreakerFilter()` stringifies `candidate.lifestyle` to lowercase and checks `if (candidateValues.includes(db.toLowerCase())) return false;`. If user has a deal breaker `"smoking"`, and candidate's profile specifies `"smoking": "no"` or `"smoking": "non-smoker"`, the substring `"smoking"` matches and eliminates the non-smoking candidate.
4. **Port Default Mismatch Between Frontend and Backend**:
   - In `Frontend/lib/api.ts:21`:
     `process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"`
     Backend runs on port `3001` by default (`backend/.env.example:7`, `backend/src/main.ts:98`). If `NEXT_PUBLIC_API_URL` is omitted, all frontend requests fail with connection refused on 3002.
5. **Dormant Notification Creation**:
   - `NotificationsService` is injected into `MatchingService`, but `createMatch()` does not call `createNotification()` (`backend/src/modules/matching/matching.service.ts:93-109`). As a result, no notifications are ever created when high-compatibility matches occur.

### Current Limitations
- **In-Memory Candidate Evaluation**: `MatchingService` downloads all user profiles in Firestore into memory for every matching invocation (`backend/src/modules/matching/matching.service.ts:52`).
- **Disconnected Frontend Pages**: The Next.js frontend pages render mock hardcoded data and do not consume `Frontend/hooks/use-api.ts`.
- **Scheduler Disabled**: `SchedulerModule` is commented out in `AppModule` because Redis was unavailable during local testing (`backend/src/app.module.ts:24, 75`).
- **Simulated LLM**: AI endpoints in FastAPI use hardcoded templates and rule-based heuristics rather than live foundation model API calls (`fastapi-engine/app/services/`).

### What to Improve Next
1. Fix the missing `await this.profilesService.getProfile(userId)` bug in `backend/src/modules/matching/matching.service.ts`.
2. Connect `Frontend/app/dashboard`, `Frontend/app/recommendations`, and `Frontend/app/my-twin` to `Frontend/hooks/use-api.ts` to display live Firestore records.
3. Replace template fallbacks in `fastapi-engine/app/services/` with real OpenAI/Anthropic/Gemini API calls using prompt streaming.
4. Add Firestore compound queries and pagination to the matching engine instead of loading all profiles into Node.js heap.
5. Wire up real-time notifications in `MatchingService.createMatch()` and `CompatibilityService.analyzeCompatibility()`.
6. Write unit and integration test suites covering `CandidateFilterEngine`, `ScoringEngine`, and `AiService`.

---

## 16. File Map of TwinLink

### Root
- `docs/project-knowledge/twinlink.md`: Comprehensive engineering knowledge base and technical reference.

### Backend (`backend/`)
- `backend/package.json`: Dependencies, scripts, and Jest configuration for NestJS.
- `backend/Dockerfile`: Multi-stage Docker build for NestJS production.
- `backend/docker-compose.yml`: Multi-container orchestration (backend, redis, fastapi).
- `backend/.env.example`: Template for backend environment variables.
- `backend/README.md`: Backend overview, architectural diagram, and run instructions.
- `backend/SEED_USERS_GUIDE.md`: Development guide for test user data.
- `backend/src/main.ts`: Application entry point; sets up Helmet, CORS, validation pipes, filters, Swagger, and port.
- `backend/src/app.module.ts`: Root module; registers configuration, throttler, Terminus, feature modules.
- `backend/src/health.controller.ts`: Health check endpoints (`/v1/health`, `/v1/health/live`).

#### Backend Shared & Config (`backend/src/common/`, `backend/src/config/`, `backend/src/firebase/`)
- `backend/src/config/app.config.ts`: General server and throttle config.
- `backend/src/config/firebase.config.ts`: Firebase credentials loader.
- `backend/src/config/redis.config.ts`: Redis connection parameters for BullMQ.
- `backend/src/config/ai-service.config.ts`: FastAPI URL and timeout configuration.
- `backend/src/config/clerk.config.ts`: Clerk secret and publishable keys.
- `backend/src/common/pipes/validation.pipe.ts`: Global validation pipe stripping non-whitelisted properties.
- `backend/src/common/filters/all-exceptions.filter.ts`: Fallback exception handler formatting uniform errors.
- `backend/src/common/filters/http-exception.filter.ts`: HTTP exception handler with timestamped payloads.
- `backend/src/common/decorators/current-user.decorator.ts`: Extracts authenticated user from Express request.
- `backend/src/firebase/firebase.constants.ts`: Injection token for Firestore instance.
- `backend/src/firebase/firebase.service.ts`: Initializes Firebase Admin SDK.
- `backend/src/firebase/firebase.repository.ts`: Generic abstract Firestore repository handling CRUD.

#### Backend Modules (`backend/src/modules/`)
- `backend/src/modules/auth/auth.controller.ts`: Endpoints for user sync (`/v1/auth/register`, `/v1/auth/login`).
- `backend/src/modules/auth/auth.service.ts`: Syncs Clerk users to Firestore `users` collection.
- `backend/src/modules/auth/guards/clerk-auth.guard.ts`: Verifies Clerk JWT bearer tokens.
- `backend/src/modules/users/users.controller.ts`: User endpoints (`/v1/users/me`).
- `backend/src/modules/users/users.service.ts`: CRUD operations for user records.
- `backend/src/modules/profiles/profiles.controller.ts`: Profile endpoints (`/v1/profiles/me`).
- `backend/src/modules/profiles/profiles.service.ts`: Profile management and completeness score calculation.
- `backend/src/modules/twins/twins.controller.ts`: Digital twin endpoints (`/v1/twins/create`, `/v1/twins/me`).
- `backend/src/modules/twins/twins.service.ts`: Twin lifecycle, status updates, and wake timestamps.
- `backend/src/modules/matching/matching.controller.ts`: Matching endpoints (`/v1/matching/start`, `/recommendations`, `/history`).
- `backend/src/modules/matching/matching.service.ts`: Orchestrates candidate retrieval, filtering, and scoring.
- `backend/src/modules/matching/engine/candidate-filter.engine.ts`: Multi-stage deterministic constraint filters.
- `backend/src/modules/matching/engine/scoring.engine.ts`: Multi-attribute weighted scoring algorithm.
- `backend/src/modules/conversation/conversation.controller.ts`: Conversation endpoints (`/v1/conversation/start`, `/:id`).
- `backend/src/modules/conversation/conversation.service.ts`: Manages twin dialogue locks, records transcripts, and triggers analysis.
- `backend/src/modules/compatibility/compatibility.controller.ts`: Endpoint for compatibility analysis (`/v1/compatibility/analyze`).
- `backend/src/modules/compatibility/compatibility.service.ts`: Evaluates transcript via AI and creates matches if score >= 70.
- `backend/src/modules/notifications/notifications.controller.ts`: Notification retrieval and read endpoints.
- `backend/src/modules/notifications/notifications.service.ts`: Notification CRUD in Firestore.
- `backend/src/modules/scheduler/scheduler.service.ts`: BullMQ repeatable SCAN job producer.
- `backend/src/modules/scheduler/twin-wake.job.ts`: Queue names, interfaces, and deterministic job ID builders.
- `backend/src/modules/scheduler/twin-wake.processor.ts`: BullMQ worker processing scan and twin wake cycles.
- `backend/src/modules/ai/ai.service.ts`: Axios HTTP client with retry logic calling FastAPI.

### FastAPI AI Engine (`fastapi-engine/`)
- `fastapi-engine/requirements.txt`: Python package dependencies (fastapi, uvicorn, pydantic, pydantic-settings).
- `fastapi-engine/Dockerfile`: Container build file for FastAPI service.
- `fastapi-engine/.env.example`: Configuration template for AI service.
- `fastapi-engine/main.py`: FastAPI entry point; configures CORS, routes, and health probes.
- `fastapi-engine/app/core/config.py`: Pydantic settings loading environment variables.
- `fastapi-engine/app/schemas/__init__.py`: Pydantic models for twin generation, conversations, and compatibility.
- `fastapi-engine/app/routers/twin_router.py`: Handles POST `/generate-twin`.
- `fastapi-engine/app/routers/conversation_router.py`: Handles POST `/conversation`.
- `fastapi-engine/app/routers/compatibility_router.py`: Handles POST `/compatibility`.
- `fastapi-engine/app/services/twin_service.py`: Template engine synthesizing persona system prompts.
- `fastapi-engine/app/services/conversation_service.py`: Simulates multi-phase dialogue between two twins.
- `fastapi-engine/app/services/compatibility_service.py`: Evaluates transcripts across 5 dimensions and returns match recommendations.

### Frontend (`Frontend/`)
- `Frontend/package.json`: Next.js dependencies, scripts, and styling packages.
- `Frontend/middleware.ts`: Clerk authentication middleware protecting private application routes.
- `Frontend/lib/api.ts`: Centralized typed fetch wrapper with automatic Clerk token injection.
- `Frontend/lib/types.ts`: TypeScript data contracts for all API entities.
- `Frontend/hooks/use-api.ts`: Custom React hooks (`useProfile`, `useTwin`, `useMatchRecommendations`, `usePoll`).
- `Frontend/app/page.tsx`: Marketing landing page with hero, features, timeline, and demo conversation.
- `Frontend/app/login/page.tsx`: Login page with Clerk OAuth social buttons.
- `Frontend/app/signup/page.tsx`: Registration page with Clerk OAuth social buttons.
- `Frontend/app/sso-callback/page.tsx`: Clerk OAuth callback redirect handler.
- `Frontend/app/onboarding/page.tsx`: 11-step questionnaire capturing user profile and personality data.
- `Frontend/app/dashboard/page.tsx`: User dashboard with twin status, recommendations, and recent activity.
- `Frontend/app/my-twin/page.tsx`: Digital twin inspection, prompt customization, and status management.
- `Frontend/app/recommendations/page.tsx`: Match feed with compatibility percentages and breakdown cards.
- `Frontend/app/discover/page.tsx`: Browse view for exploring potential connections across the network.
- `Frontend/app/twin-conversation/page.tsx`: Transcript inspection view showing simulated dialogue between twins.
- `Frontend/app/chat/[matchId]/page.tsx`: Simulated user-to-user direct messaging interface.
- `Frontend/app/notifications/page.tsx`: Notification list and unread alert management view.

---

## 17. Glossary of TwinLink Terms

- **Digital Twin**: An AI agent persona generated from a user's Big Five personality profile, values, goals, and lifestyle that acts autonomously on the user's behalf (`backend/src/modules/twins/entities/twin.entity.ts`).
- **Big Five Personality Model**: Five-factor psychological framework measuring Openness, Conscientiousness, Extraversion, Agreeableness, and Neuroticism on normalized floats from 0.0 to 1.0 (`backend/src/modules/profiles/entities/profile.entity.ts:14-20`).
- **Profile Completeness Score**: A calculated integer (0–100%) indicating how many of 13 required profile attributes are filled; must be >= 60% before a twin can be created (`backend/src/modules/profiles/profiles.service.ts:84-99`).
- **System Prompt**: A generated set of natural-language instructions defining a twin's identity, communication style, core values, and behavioral boundaries (`fastapi-engine/app/services/twin_service.py:29`).
- **Twin Status**: State machine tracking twin activity (`CREATED`, `ACTIVE`, `SEARCHING`, `TALKING`, `EVALUATING`, `MATCH_FOUND`, `SLEEPING`) (`backend/src/modules/twins/enums/twin-status.enum.ts`).
- **Twin Wake Cycle**: A scheduled background job cycle during which a sleeping or active twin wakes up, scans the network for candidates, and participates in simulated conversations (`backend/src/modules/scheduler/twin-wake.processor.ts`).
- **Jitter**: A randomized time offset (0–15 minutes) added to a twin's scheduled wake timestamp to prevent thousands of background jobs executing simultaneously (`backend/src/modules/scheduler/twin-wake.processor.ts:172-180`).
- **CandidateFilterEngine**: Multi-stage filtering pipeline eliminating incompatible profiles using hard constraints (age bounds, gender preferences, geographic distance, deal-breakers) (`backend/src/modules/matching/engine/candidate-filter.engine.ts`).
- **ScoringEngine**: Algorithmic scoring service that scores passing candidates using weighted mathematical similarities across 6 attributes (`backend/src/modules/matching/engine/scoring.engine.ts`).
- **CompatibilityScore**: Composite metric (0–100%) representing how well two profiles and their twin dialogues align across emotional, intellectual, lifestyle, values, and communication dimensions (`fastapi-engine/app/services/compatibility_service.py`).
- **ConfidenceScore**: Statistical metric indicating how confident the compatibility analyzer is in its match recommendation based on available transcript depth and profile data (`backend/src/modules/matching/entities/match.entity.ts:13`).
- **Deterministic Job ID**: A composite string (`twin:${twinId}:${scheduledWake}`) used in BullMQ to guarantee that identical wake jobs for the same time window are deduplicated (`backend/src/modules/scheduler/twin-wake.job.ts:55-57`).

---

## 18. Interview Q&A for TwinLink (40 Questions & Answers)

### What and How (Architecture & Foundations)

#### Q1: What is TwinLink and what core problem does it solve?
**A**: TwinLink is an autonomous AI Digital Twin network designed for users seeking dating, co-founder, or networking relationships (`Frontend/TWINLINK_TRANSFORMATION.md`). It addresses the fatigue of manual profile swiping and cold messaging by creating an AI persona for each user. These twins autonomously interact, explore compatibility via simulated conversations, and surface vetted matches with detailed score breakdowns (`backend/src/modules/conversation/conversation.service.ts`). Real humans only connect after their digital twins establish strong compatibility.

#### Q2: What is the high-level architecture of TwinLink?
**A**: TwinLink is built as a multi-service system comprising a Next.js 14 frontend, a NestJS 11 backend API, a Python FastAPI AI engine, a Redis BullMQ queue, and Firebase Firestore (`backend/README.md:12-49`). The frontend interacts with NestJS via Clerk JWT-authenticated REST calls. NestJS handles business logic, database persistence, and job scheduling, while offloading prompt synthesis, dialogue simulation, and compatibility analysis to FastAPI via HTTP (`backend/src/modules/ai/ai.service.ts`).

#### Q3: How is user authentication implemented and verified?
**A**: Authentication is managed using Clerk OAuth for Google and GitHub on the frontend (`Frontend/app/login/page.tsx:15-39`). On the backend, `ClerkAuthGuard` intercepts incoming requests, extracts the Bearer token, and verifies it with `@clerk/backend`'s `verifyToken()` using `CLERK_SECRET_KEY` (`backend/src/modules/auth/guards/clerk-auth.guard.ts:26`). Verified claims are attached to the Express request object and accessed via the `@CurrentUser()` decorator.

#### Q4: How does a user generate their Digital Twin?
**A**: A user must first complete their profile until its calculated `completenessScore` reaches at least 60% (`backend/src/modules/twins/twins.service.ts:30-32`). When `POST /v1/twins/create` is called, the backend compiles the user's Big Five personality traits, values, interests, lifestyle, and goals into a DTO and dispatches it to the FastAPI service (`backend/src/modules/twins/twins.service.ts:39-49`). FastAPI generates a system prompt and reasoning framework, and NestJS saves the resulting twin in Firestore with status `CREATED` (`fastapi-engine/app/services/twin_service.py`).

#### Q5: What database is used and what is the data model?
**A**: TwinLink uses Firebase Firestore with 6 primary collections: `users`, `profiles`, `twins`, `matches`, `conversations`, and `notifications` (`backend/src/firebase/firebase.repository.ts`). Users, profiles, and twins maintain a 1:1 conceptual relationship keyed on the Clerk user ID (`userId`). Matches and conversations link two users (`userA`, `userB`) and two twins (`twinA`, `twinB`), storing message arrays and compatibility metrics (`backend/src/modules/conversation/entities/conversation.entity.ts`).

#### Q6: How does candidate filtering work before scoring?
**A**: Filtering is handled by `CandidateFilterEngine`, a deterministic 6-stage pipeline (`backend/src/modules/matching/engine/candidate-filter.engine.ts`). It tests candidates sequentially against: intent alignment, mutual age range boundaries, mutual gender preferences, haversine geographic distance against max distance, common spoken languages, and lifestyle deal-breakers. Any candidate failing a filter is immediately eliminated from the scoring pool.

#### Q7: How does the scoring engine evaluate candidate compatibility?
**A**: `ScoringEngine` computes a weighted score (0–100) using 6 dimensions (`backend/src/modules/matching/engine/scoring.engine.ts:36-43`). Interests and core values each contribute 25% based on Jaccard set similarity. Big Five personality traits contribute 20% using normalized Manhattan distance. Lifestyle alignment contributes 15%, communication style match contributes 10%, and relationship goal alignment contributes 5%. Candidates are then ranked in descending order.

#### Q8: What occurs during a twin-to-twin conversation simulation?
**A**: When a conversation starts, `ConversationService` locks both twins by setting their status to `TALKING` (`backend/src/modules/conversation/conversation.service.ts:49-50`). It sends both twins' system prompts, memory, and profiles to FastAPI's `/conversation` endpoint. FastAPI simulates a multi-turn dialogue progressing through greeting, interests, values, goals, lifestyle, and closing phases (`fastapi-engine/app/services/conversation_service.py:78-85`). The transcript is saved in Firestore, both twins move to `EVALUATING`, and compatibility analysis is triggered.

#### Q9: How is compatibility analyzed from a conversation transcript?
**A**: `CompatibilityService` sends the conversation transcript and both user profiles to FastAPI's `/compatibility` endpoint (`backend/src/modules/compatibility/compatibility.service.ts:43-51`). The analyzer scores 5 dimensions: emotional compatibility, intellectual connection, lifestyle alignment, values alignment, and communication style (`fastapi-engine/app/services/compatibility_service.py`). It calculates an overall compatibility score, confidence score, list of strengths, and list of weaknesses.

#### Q10: What compatibility score creates a formal match?
**A**: The threshold is 70% (`backend/src/modules/compatibility/compatibility.service.ts:54`). If `compatibilityScore >= 70`, `MatchingService.createMatch()` is invoked to persist a record in the `matches` collection, and both twins update status to `MATCH_FOUND`. If the score is below 70, no match is created, and both twins revert status to `ACTIVE` so they can be paired with other candidates (`backend/src/modules/compatibility/compatibility.service.ts:66-69`).

---

### Why and Trade-offs (Design Decisions)

#### Q11: Why is the AI engine split into a separate FastAPI service instead of running in NestJS?
**A**: Splitting the AI engine into FastAPI isolates CPU-heavy prompt formatting, token generation, and ML computation from the I/O-bound NestJS API gateway (`fastapi-engine/main.py:9-11`). It also enables the development team to use Python's extensive AI/ML ecosystem (LangChain, PyTorch, HuggingFace) in the future without blocking Node.js event-loop threads (inferred). The trade-off is the operational complexity of managing two services and handling network latency between them.

#### Q12: Why did the project use Firebase Firestore instead of PostgreSQL?
**A**: Firestore was selected for its schema flexibility, which accommodates unstructured and evolving JSON data such as twin conversation histories, dynamic memories, and varying profile criteria (`backend/src/firebase/firebase.repository.ts`) (inferred). It also integrates easily with Google Cloud services. The major trade-off is the lack of relational JOINs and full-table scan limitations, which currently forces the matching engine to fetch all profiles into Node.js memory (`backend/src/modules/matching/matching.service.ts:52`).

#### Q13: Why did the team implement template/heuristic fallbacks in the AI service?
**A**: Heuristic fallbacks allow the entire backend, frontend, matching engine, and scheduling pipeline to be tested and demonstrated end-to-end without incurring API costs or being blocked by third-party LLM rate limits (`fastapi-engine/app/services/twin_service.py:5-7`). It also guarantees sub-second response times for developer iterations. The trade-off is that generated dialogues are predictable and lack the conversational nuance of a live LLM.

#### Q14: Why is BullMQ used for scheduling instead of standard `@nestjs/schedule` cron?
**A**: NestJS `@nestjs/schedule` runs in-memory cron jobs tied to a single Node.js process (`backend/src/modules/scheduler/scheduler.service.ts`). BullMQ backed by Redis provides distributed queueing, persistent job state across process restarts, deterministic job deduplication, worker concurrency controls, and automatic retry backoff (`backend/src/modules/scheduler/twin-wake.processor.ts`). The trade-off is requiring an external Redis instance.

#### Q15: Why is jitter added to the twin wake schedule?
**A**: Without jitter, twins configured to wake every 24 hours would cluster around the same time of day (e.g. midnight or registration time), causing a thundering herd problem (`backend/src/modules/scheduler/twin-wake.processor.ts:170-180`). By computing `baseMinutes + random(0, jitterMinutes)`, wake events are distributed smoothly across the hour, preventing spikes in database queries and AI engine load.

#### Q16: Why are Big Five personality traits represented as floats between 0.0 and 1.0?
**A**: Normalizing openness, conscientiousness, extraversion, agreeableness, and neuroticism to decimal floats between 0.0 and 1.0 allows standard mathematical distance functions (such as Manhattan distance or Euclidean distance) to compute personality compatibility (`backend/src/modules/matching/engine/scoring.engine.ts:94-98`). It also maps directly into qualitative labels (`"low"`, `"moderate"`, `"high"`) in AI prompt synthesis (`fastapi-engine/app/services/twin_service.py:15-26`).

#### Q17: Why does the system enforce a 60% profile completeness score before twin creation?
**A**: Generating a realistic digital twin requires sufficient personality, lifestyle, value, and goal signals (`backend/src/modules/twins/twins.service.ts:30-32`). If a twin were generated from an empty profile, simulated conversations and compatibility evaluations would produce meaningless or random results. A 60% threshold ensures at least 8 of the 13 core attributes are populated before synthesis.

#### Q18: Why does `CandidateFilterEngine` evaluate deal-breakers using substring checks on lifestyle?
**A**: The current implementation converts the candidate's `lifestyle` object into a JSON string and checks for the inclusion of deal-breaker keywords (`backend/src/modules/matching/engine/candidate-filter.engine.ts:162-168`). This was chosen as a quick prototype to catch lifestyle terms like "smoking" or "drinking" without strict schema mapping. However, this design contains a known bug where negative declarations like `"smoking": "no"` trigger false positive rejections.

#### Q19: Why are twin conversations saved with `status: 'COMPLETED'` before compatibility analysis finishes?
**A**: The conversation itself is finished once all dialogue turns are simulated and received from the AI engine (`backend/src/modules/conversation/conversation.service.ts:83`). Saving the completed conversation first ensures the transcript is safely stored in Firestore before initiating the asynchronous compatibility analysis step, preventing data loss if the analysis fails (`backend/src/modules/conversation/conversation.service.ts:97-99`).

#### Q20: Why does `MatchingService.createMatch()` check for existing user pairs?
**A**: To ensure idempotency and prevent duplicate match records between the same two users in Firestore (`backend/src/modules/matching/matching.service.ts:94-95`). If user A and user B have already been matched by an earlier cycle, `findByUserPair()` returns the existing record rather than creating a second match entity.

---

### Scaling and Reliability

#### Q21: What is the biggest performance bottleneck in the matching engine?
**A**: `MatchingService.startMatching()` executes `this.profilesService.getAllProfiles()`, downloading every profile document in the Firestore collection into Node.js heap memory (`backend/src/modules/matching/matching.service.ts:52`). At 100,000+ users, this full-table scan will cause excessive latency, high Firestore read costs, and server out-of-memory crashes.

#### Q22: How should the matching engine be refactored to support 100,000+ users?
**A**: First, replace `getAllProfiles()` with targeted Firestore queries that filter by age bounds, gender, and geo-hash location at the database layer (inferred). Second, pre-filter candidate pools using vector embeddings stored in a vector database (such as Pinecone or pgvector) to retrieve top candidates before running fine-grained scoring. Third, offload matching runs entirely to background worker threads.

#### Q23: How does the scheduler handle duplicate jobs during server restarts?
**A**: The repeatable SCAN job uses a fixed, stable ID `twin-wake-scan-repeatable` (`backend/src/modules/scheduler/twin-wake.job.ts:26`), preventing duplicate recurring schedulers upon restart. Furthermore, individual twin wake jobs use deterministic IDs generated by `buildProcessJobId(twinId, scheduledWake)` (`backend/src/modules/scheduler/twin-wake.job.ts:55-57`), allowing BullMQ to automatically deduplicate redundant wake tasks.

#### Q24: What happens if the FastAPI AI service goes down while twins are conversing?
**A**: The backend `AiService` retries the request up to 3 times with exponential backoff (`backend/src/modules/ai/ai.service.ts:61-98`). If all retries fail, an exception is thrown back to `ConversationService.startConversation()`, which catches the error and executes status reverts, resetting both twins from `TALKING` back to `ACTIVE` so neither twin remains locked (`backend/src/modules/conversation/conversation.service.ts:104-107`).

#### Q25: How does the system prevent a twin from being double-booked in multiple conversations?
**A**: Before initiating dialogue, `ConversationService.startConversation()` checks whether `userTwin.status === 'TALKING'` or `targetTwin.status === 'TALKING'` (`backend/src/modules/conversation/conversation.service.ts:40-42`). If either twin is already in a conversation, it throws a `BadRequestException`. Similarly, the background scheduler checks if `twin.status` is `TALKING` or `EVALUATING` and skips the wake cycle if so (`backend/src/modules/scheduler/twin-wake.processor.ts:140-143`).

#### Q26: How does the AI service client handle non-retryable errors?
**A**: `AiService.isRetryable()` checks the HTTP response status (`backend/src/modules/ai/ai.service.ts:55-60`). 4xx client errors (such as 400 Bad Request or 422 Unprocessable Entity) fail fast immediately without retrying, as repeating an invalid request will never succeed. Only 5xx server errors, connection timeouts, and network aborts trigger retries.

#### Q27: How is Redis failure handled by the application currently?
**A**: If Redis is down, BullMQ cannot connect. Because of this dependency, `SchedulerModule` was temporarily commented out in `AppModule` (`backend/src/app.module.ts:24, 75`), allowing the core REST API to run independently without background wake processing. If Redis fails in production while enabled, NestJS health checks report degraded status.

#### Q28: How does the backend monitor Firestore health?
**A**: `HealthController` in `backend/src/health.controller.ts:32-45` uses `@nestjs/terminus` to execute a lightweight read against Firestore: `firestore.collection('_health').doc('ping').get()`. If the read succeeds, it returns `{ firestore: { status: 'up' } }`; if an error is caught, it returns HTTP 503 with `{ firestore: { status: 'down' } }`.

#### Q29: What is the rate limiting strategy implemented in the API?
**A**: Rate limiting is handled globally via `@nestjs/throttler` configured with `ThrottlerGuard` in `AppModule` (`backend/src/app.module.ts:49-56, 79-84`). The default configuration restricts requests to 60 requests per 60,000ms window per IP address, protecting the API against brute-force attacks and abuse.

#### Q30: How is database connection pooling handled in Firebase Firestore?
**A**: The `firebase-admin` Node.js SDK manages its own internal gRPC connection pooling and channel multiplexing over HTTP/2 to Google Cloud endpoints (`backend/src/firebase/firebase.service.ts`) (inferred). The NestJS app maintains a single initialized `admin.firestore.Firestore` instance injected as a singleton via the `FIRESTORE` token (`backend/src/firebase/firebase.constants.ts`).

---

### Security and Secrets

#### Q31: How are secrets and environment variables managed across the application?
**A**: Secrets are loaded using `@nestjs/config` from `.env` files and environment variables, with validation provided by `ConfigService` (`backend/src/app.module.ts:41-46`). In the FastAPI engine, Pydantic's `BaseSettings` loads `.env` variables (`fastapi-engine/app/core/config.py`). Firebase credentials use a local JSON service account file (`private.json`) or individual base64 private key environment variables (`backend/src/config/firebase.config.ts`).

#### Q32: What security vulnerability exists in conversation retrieval?
**A**: In `backend/src/modules/conversation/conversation.controller.ts:34-36`, `GET /v1/conversation/:id` retrieves any conversation by document ID without verifying if the requesting user (`user.userId`) is either `userA` or `userB`. This allows an authenticated user to view private transcripts between other users if they obtain or guess the conversation ID.

#### Q33: How does the frontend protect private routes?
**A**: `Frontend/middleware.ts` runs Clerk's `clerkMiddleware()` on all requests. It defines public routes (`/`, `/login`, `/signup`, `/sso-callback`, `/api/webhooks`) and redirects unauthenticated requests on any other route to `/login`. It also inspects `sessionClaims.metadata.onboardingComplete` and redirects incomplete profiles to `/onboarding` (`Frontend/middleware.ts:25-43`).

#### Q34: What prevents a user from modifying another user's profile?
**A**: `ProfilesController` does not accept a user ID parameter in its URL for updates (`backend/src/modules/profiles/profiles.controller.ts:27-36`). It binds exclusively to `PUT /v1/profiles/me` and uses the `@CurrentUser()` decorator to extract `user.userId` directly from the verified Clerk JWT token, guaranteeing users can only read or write their own profile document.

#### Q35: Is user input sanitized to prevent injection attacks?
**A**: Yes. The global `ValidationPipe` is configured with `whitelist: true` and `forbidNonWhitelisted: true` using `class-validator` (`backend/src/common/pipes/validation.pipe.ts:14-18`). Any unexpected properties submitted in JSON request bodies are stripped or rejected. Furthermore, Firestore is a parameterized NoSQL document store, preventing traditional SQL injection attacks.

---

### "What Would You Change" & Code Quality

#### Q36: What is the most critical bug in the codebase right now and how would you fix it?
**A**: The missing `await` on `this.profilesService.getProfile(userId)` in `backend/src/modules/matching/matching.service.ts:39`. Because `getProfile()` returns a Promise, `userProfile` is an unawaited Promise object when passed to `CandidateFilterEngine` and `ScoringEngine`, causing filter comparisons on `userProfile.goals` or `userProfile.age` to fail. The fix is simply prepending `await` to line 39.

#### Q37: Why does the frontend chat page appear disconnected from the backend?
**A**: `Frontend/app/chat/[matchId]/page.tsx` was implemented as a UI prototype using hardcoded message state and `setTimeout` loops (`Frontend/app/chat/[matchId]/page.tsx:25-100`). While the backend has twin conversation endpoints, there is no real-time WebSocket or Firestore message listener infrastructure for human-to-human chat. To complete this, a WebSocket gateway (via Socket.io or NestJS WebSockets) and a `chat_messages` Firestore collection must be added.

#### Q38: What would you change about the frontend API consumption architecture?
**A**: The frontend already contains a clean API client (`Frontend/lib/api.ts`) and custom React query hooks (`Frontend/hooks/use-api.ts`), but none of the pages import them. I would replace all hardcoded mock arrays in `/dashboard`, `/recommendations`, `/my-twin`, and `/discover` with hooks like `useMatchRecommendations()`, `useTwin()`, and `useProfile()`, connecting the UI directly to live NestJS backend data.

#### Q39: What is wrong with the deal-breaker filter in `CandidateFilterEngine`?
**A**: In `backend/src/modules/matching/engine/candidate-filter.engine.ts:162-168`, `dealBreakerFilter()` executes:
```typescript
const candidateValues = JSON.stringify(candidate?.lifestyle || {}).toLowerCase();
for (const db of dealBreakers) {
  if (candidateValues.includes(db.toLowerCase())) return false;
}
```
Checking raw substring presence in stringified JSON eliminates candidates who explicitly answer "no" to a habit (e.g. `{"smoking": "no"}` contains the word `"smoking"`). I would refactor deal-breakers to evaluate structured key-value checks (e.g. `candidate.lifestyle.smoking === true`).

#### Q40: If you had 2 weeks to prepare this repository for production, what would be your roadmap?
**A**: 
1. Fix the unawaited `getProfile()` Promise bug and the off-by-one candidate slice bug in `MatchingService`.
2. Re-enable and verify `SchedulerModule` in `AppModule` against an active Redis cluster.
3. Replace the FastAPI template fallbacks with live OpenAI/Gemini SDK calls using structured JSON outputs.
4. Wire up `Frontend/hooks/use-api.ts` across all frontend pages to replace mock demo data.
5. Add authorization guards on `GET /v1/conversation/:id` and `PATCH /v1/notifications/:id/read` to prevent IDOR vulnerabilities.
6. Write Jest unit test suites for `CandidateFilterEngine`, `ScoringEngine`, and `AiService`.
7. Configure GitHub Actions CI/CD to run linting, typechecking, and automated tests on every pull request.

---
*Document generated from codebase analysis of TwinLink repository.*
