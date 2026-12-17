# Security & Privacy

TokenTrim is designed so users can calculate LLM costs without creating an account, uploading API keys, or exposing sensitive data.

## Threat Model & Controls

### 1. API Key Isolation
- `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY` are read strictly inside Next.js serverless API routes (`src/app/api/*`).
- Zero secrets are prefixed with `NEXT_PUBLIC_`, and `.env.local` is ignored by Git via `.gitignore`.

### 2. AI Intake Abuse & Spend Protection
- **Input length cap:** `POST /api/intake` rejects descriptions over 1,500 characters (`400 Bad Request`).
- **Rate limiting:** `src/lib/rateLimiter.ts` enforces 10 AI intake requests per IP per hour (`429 Too Many Requests`).
- **Global spend cap:** A hard `$5.00/day` estimated budget cap shuts off AI calls automatically once reached.
- **Timeout guard:** An `AbortController` terminates upstream Gemini calls after 12 seconds so serverless functions cannot hang.
- **Strict schema validation:** AI responses are validated with Zod (`IntakeResponseSchema`). Malformed JSON or unexpected fields are rejected and fall back cleanly to the manual form.

### 3. Privacy & PII Stripping
- **No login required:** Workloads persist locally in the visitor's browser (`localStorage`).
- **Public shareable links (`/r/[id]`):** When rendering a shared report, `src/app/r/[id]/page.tsx` only selects `report_json` from Supabase—email addresses, company names, and roles are never exposed on public pages or Open Graph images.
- **No client-side CSV/key uploads:** Users never paste their OpenAI, Anthropic, or Google API keys into TokenTrim.

## Production Hardening Checklist
- Move the in-memory rate limiter in `src/lib/rateLimiter.ts` to **Upstash Redis** for cross-instance enforcement on Vercel.
- Enable **Row Level Security (RLS)** on the Supabase `reports` table.
- Rotate all API keys regularly and configure Vercel environment scopes (Production vs. Preview).
