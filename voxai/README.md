# VoxAI – Your Intelligent Voice Companion

Real-time AI text and voice chat. **Spring Boot 3 (Java 21) · React + Vite + TypeScript · Tailwind · MySQL 8 · Flyway · JWT.**

## Status — read this first
This is a working vertical slice, written without being compiled or run. Expect to fix small compile or type errors on the first build
(`mvn test`, `npm run build`). What is and isn't included is listed below, so you can speak about it accurately in interviews.

**Included:** register/login/logout, JWT access tokens + rotating refresh tokens (hashed in DB), BCrypt, roles, account disable, login rate limiting,
conversations (create/rename/delete/search), messages (history, delete, regenerate), streamed AI replies over SSE with stop,
provider-agnostic `LlmProvider` (OpenAI-compatible adapter), voice in/out via the browser Web Speech API (language, speed, volume, pause/stop,
no overlapping audio, clear permission errors), dark/light/system theme without flash, dashboard, settings, admin dashboard (stats + enable/disable users),
Flyway schema for all 10 required tables, Swagger UI, Docker Compose, unit tests.

**Not yet built (honest list):** forgot/reset password flow (table exists, no endpoints/email), profile picture upload, server-side STT/TTS provider
adapters, AI personalities and custom instructions (`ai_assistants` table is seeded but unused), user_preferences/usage_statistics persistence,
activity charts, toast system, keyboard shortcuts, PWA, integration tests, role management UI.

## Run with Docker
```bash
cp .env.example .env     # set JWT_SECRET, DB_PASSWORD, LLM_API_KEY (and ADMIN_EMAIL/ADMIN_PASSWORD)
docker compose up --build
```
App: http://localhost:8081 · API: http://localhost:8080 · Swagger: http://localhost:8080/swagger-ui.html

## Run locally
```bash
# MySQL 8 running locally (root/root by default, see application.yml)
cd backend && LLM_API_KEY=sk-... mvn spring-boot:run
cd frontend && npm install && npm run dev      # http://localhost:5173
```
Without `LLM_API_KEY` the chat shows a setup message instead of fake replies.
Free/local options: set `LLM_BASE_URL` to Groq, OpenRouter, or Ollama (`http://localhost:11434/v1`, any dummy key).

## Design notes worth explaining in an interview
- Every conversation/message query is scoped by the authenticated user id (no IDOR).
- Refresh tokens are random, stored only as SHA-256 hashes, and rotated on every use.
- Login errors are identical for unknown email / wrong password / disabled account.
- SSE uses `fetch` (not `EventSource`) so the `Authorization` header can be sent; aborting the fetch stops generation and the partial reply is saved.
- Access token lives in memory; refresh token in localStorage (simple, but XSS-exposed). An httpOnly cookie is the stronger production choice.
- Browser speech recognition (Chrome/Edge/Safari) sends audio to the browser vendor's service; Firefox lacks it, so voice input degrades to text.
