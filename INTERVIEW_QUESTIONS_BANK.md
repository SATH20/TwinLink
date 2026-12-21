# TwinLink: The Ultimate Interview Question Bank

This document compiles every question a technical interviewer (from Junior/Senior Engineers to Engineering Managers) is likely to ask about **TwinLink** for a CSE Intern role.

---

## Category 1: High-Level Architecture & System Design

1. **"Can you walk me through the high-level architecture of TwinLink?"**
   - *What they're testing:* Can you communicate system components clearly without getting lost in trivial details?
   - *Key topics to cover:* Next.js frontend, NestJS backend API gateway, BullMQ/Redis worker layer, Firestore NoSQL store, and FastAPI AI engine.

2. **"Why did you choose a microservices pattern (FastAPI + NestJS) instead of putting everything into a single Node.js or Python monolithic backend?"**
   - *What they're testing:* System design trade-offs and tech-stack justification.
   - *Key topics to cover:* Separation of concerns. Python is optimal for ML/NLP libraries, vectorized math, and AI workflows. NestJS offers superior enterprise TypeScript typing, dependency injection, and modular request routing. Offloading heavy AI CPU tasks prevents blocking the Node.js event loop.

3. **"How does data flow end-to-end when a user hits 'Start Matching'?"**
   - *What they're testing:* Understanding request lifecycles.
   - *Key topics to cover:* Route hit -> Clerk JWT Auth Guard -> MatchingController -> MatchingService (checks Twin status, fetches candidate profiles from Firestore) -> CandidateFilterEngine -> ScoringEngine -> Returns ranked candidate list -> Client displays match cards.

4. **"What happens behind the scenes when two twins actually converse?"**
   - *What they're testing:* State machine transitions and cross-service communication.
   - *Key topics to cover:* Twins transitioned to TALKING status -> AiService.runConversation() posts payload to FastAPI (/conversation) -> multi-turn dialogue generated -> transcript saved to Firestore with status COMPLETED -> twins transitioned to EVALUATING -> background trigger launches compatibility analysis.

---

## Category 2: Background Processing, Concurrency & BullMQ (Deep Technical)

5. **"Why did you need BullMQ and Redis? Why not just use Node.js setInterval() or a standard cron package?"**
   - *What they're testing:* Understanding horizontal scaling and single-point-of-failure in Node.js.
   - *Key topics to cover:* In-memory timers live inside a single Node.js process. When you run multiple server instances or containers in Kubernetes, each instance runs the timer, causing duplicate executions. BullMQ uses Redis distributed locking, job queues, automatic retries, and persistence if the server restarts.

6. **"Explain the Fan-Out pattern you implemented in twin-wake.processor.ts."**
   - *What they're testing:* Message queue design patterns.
   - *Key topics to cover:* One recurrent SCAN job periodically runs, finds all twins where nextWake <= now, and creates individual PROCESS jobs in batches. This decouples scanning from the heavy per-twin matching execution.

7. **"How do you ensure idempotency in job execution? What happens if the SCAN job triggers twice?"**
   - *What they're testing:* Understanding duplicate events and idempotency.
   - *Key topics to cover:* Deterministic Job IDs (buildProcessJobId(twinId, nextWake)). BullMQ ignores jobs with an ID that already exists in the queue, preventing duplicate runs.

8. **"What is the 'Thundering Herd' problem, and how did your scheduler address it?"**
   - *What they're testing:* Distributed systems performance under load.
   - *Key topics to cover:* If 10,000 twins are all set to wake at 12:00 PM, waking all of them at once overwhelms the database and AI service. We implemented jitter (randomized offset) when scheduling nextWake, spreading the load smoothly over a time window.

9. **"What concurrency setting did you use for BullMQ workers, and how does backpressure work?"**
   - *What they're testing:* Worker tuning and queue management.
   - *Key topics to cover:* WORKER_CONCURRENCY controls how many parallel jobs a worker instance picks up. If jobs arrive faster than workers can process, they wait in Redis without crashing the Node.js event loop (backpressure handling).

---

## Category 3: Algorithms, Data Structures & AI Service (FastAPI)

10. **"How does your matching algorithm actually score two individuals?"**
    - *What they're testing:* Ability to explain algorithmic logic without hand-waving.
    - *Key topics to cover:* Two-stage pipeline: (1) Hard filter boolean checks (gender, age range, deal-breakers); (2) Multi-factor weighted score combining Jaccard similarity of interests/values and Big Five OCEAN trait complementarity.

11. **"What is Jaccard Similarity, and why is it used for interests and values?"**
    - *What they're testing:* Foundational computer science math and set theory.
    - *Key topics to cover:* J(A, B) = |A ∩ B| / |A ∪ B|. It normalizes shared items over the total distinct pool, giving an accurate similarity ratio between 0.0 and 1.0.

12. **"What is the Big Five (OCEAN) personality model in your project, and how do you calculate compatibility across traits?"**
    - *What they're testing:* Psychology-to-code translation and mathematical weighting.
    - *Key topics to cover:* Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism. Explain that traits like Agreeableness and Openness reward high similarity (1 - |a - b|), while Extraversion allows complementary pairings (an introvert paired with an extrovert can be balanced).

13. **"What is the time and space complexity of your candidate filtering and scoring pipeline?"**
    - *What they're testing:* Core CS fundamentals (O(N) analysis).
    - *Key topics to cover:*
      - Let N = total profiles, M = average number of interests per profile.
      - Filtering: O(N) linear scan.
      - Scoring valid candidates: O(K * M) where K is filtered candidates (K << N). Set intersections for Jaccard take O(M) on average with hash sets.
      - Ranking top P: O(K log K) sorting, or O(K log P) using a Min-Heap.

14. **"How does the AI Conversation Simulator work in FastAPI?"**
    - *What they're testing:* LLM prompt engineering & conversational state flow.
    - *Key topics to cover:* The system prompt encodes Big Five traits, core values, goals, and communication styles. The dialogue runs through structured conversation phases (greetings, common interests, deep values, lifestyle, closing).

---

## Category 4: Fault Tolerance, Error Handling & Resiliency

15. **"What happens if the FastAPI AI microservice goes down or times out during a conversation?"**
    - *What they're testing:* Failure modes and graceful degradation.
    - *Key topics to cover:* AiService in NestJS implements retry policies with exponential backoff. It distinguishes between retryable errors (network drop, timeout, 502/503) and non-retryable errors (400 Bad Request, 404 Not Found). BullMQ also retries failed background jobs up to 3 times before moving them to the failed queue.

16. **"Why shouldn't you retry a 400 Bad Request error?"**
    - *What they're testing:* HTTP semantics and resilient client design.
    - *Key topics to cover:* 4xx indicates client error (invalid payload, missing fields). Retrying the exact same invalid payload will fail every single time, wasting CPU cycles and network bandwidth. Only 5xx and connection timeouts should be retried.

17. **"How do you handle rate-limiting if you integrate real LLM APIs (e.g. OpenAI / Gemini)?"**
    - *What they're testing:* External API management.
    - *Key topics to cover:* BullMQ queue rate limiters (e.g. max 50 jobs per minute), token bucket algorithms, caching past conversation embeddings, and fallback to heuristic templates if API credits or rate limits expire.

---

## Category 5: Database & Data Modeling (Firestore NoSQL)

18. **"Why did you use Firebase Firestore instead of a relational database like PostgreSQL?"**
    - *What they're testing:* Database trade-offs.
    - *Key topics to cover:* Firestore's schemaless document model fits polymorphic AI memory, dynamic user preferences, and evolving JSON structures. It provides real-time document listeners and low configuration overhead. 
    - *Trade-off acknowledge:* Relational DBs with pgvector or SQL joins offer better complex querying at massive scale.

19. **"How did you design the Twin data model? What fields does a Twin document have?"**
    - *What they're testing:* Schema design capability.
    - *Key topics to cover:* id, userId, systemPrompt, personality (OCEAN values), status (IDLE, SEARCHING, TALKING, EVALUATING), memory (array of interaction logs), nextWake (ISO timestamp), lastActive.

20. **"How would you query for all twins that need to wake up in Firestore?"**
    - *What they're testing:* Database indexing and range queries.
    - *Key topics to cover:* A range query: .where('nextWake', '<=', now).where('status', '==', 'IDLE'). Requires a composite index in Firestore on (status, nextWake).

---

## Category 6: Authentication, Security & API Design

21. **"How is authentication handled across the stack?"**
    - *What they're testing:* Web security fundamentals.
    - *Key topics to cover:* Clerk handles OAuth and identity on the Next.js frontend, generating a JWT. Frontend sends it via Authorization: Bearer <token>. NestJS AuthGuard verifies the cryptographic JWT signature via JWKS and populates @CurrentUser().

22. **"How do you prevent User A from reading or modifying User B's Digital Twin?"**
    - *What they're testing:* Authorization and multi-tenancy security (IDOR prevention).
    - *Key topics to cover:* In TwinsService, we query the twin by the authenticated user's ID extracted from the verified JWT (userId === request.user.id), never relying on a user ID passed blindly in client request bodies.

23. **"How do you validate incoming request bodies in NestJS?"**
    - *What they're testing:* Data validation and defensive programming.
    - *Key topics to cover:* NestJS global ValidationPipe combined with class-validator and class-transformer DTOs (Data Transfer Objects). Payloads that fail validation automatically return standard 400 Bad Request before touching service logic.

---

## Category 7: Scalability & "System Design at Scale" (10M Users)

24. **"If TwinLink had 10 million registered users, where would the current system break first?"**
    - *What they're testing:* Senior engineering foresight.
    - *Key bottlenecks to pinpoint:*
      1. Fetching all profiles into memory in MatchingService.startMatching(): getAllProfiles() would crash the Node.js heap (O(N) memory).
      2. Firestore range query scans for eligible twins would get expensive.
      3. AI microservice would get overloaded by millions of LLM simulation calls.

25. **"How would you re-architect the matching pipeline to handle 10 million users?"**
    - *What they're testing:* Modern scalable system design.
    - *Key topics to cover:*
      - **Pre-filtering at DB level**: Spatial indexing / Geohash for location, database query filters for age/gender.
      - **Vector Embeddings + Vector Database**: Convert profiles to embeddings and use Milvus, Pinecone, or pgvector with HNSW indexing to get the top 50 candidates in <10ms (O(log N)).
      - **Hierarchical Matching**: Run AI conversations only for the top 5 vector matches, not everyone.

---

## Category 8: Behavioral & STAR Scenarios

26. **"What was the most difficult bug you encountered while building TwinLink, and how did you resolve it?"**
27. **"If you had another two weeks to work on TwinLink, what feature or improvement would you prioritize?"**
28. **"Why did you choose to build a Digital Twin networking platform instead of a conventional social app?"**
29. **"Tell me about a time you had to make a trade-off between clean architecture and rapid feature delivery."**
