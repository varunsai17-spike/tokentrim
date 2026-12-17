# Architecture

## System Diagram

```mermaid
flowchart TD
    User[Visitor Browser] --> UI[Next.js App Router UI<br/>src/app/page.tsx]
    UI -->|localStorage| Persist[Client Form Persistence]
    UI -->|POST /api/intake| Intake[Intake API Route<br/>Rate Limiter + $5/day Cap]
    Intake -->|JSON Mode| Gemini[Google Gemini 2.5 Flash]
    Gemini --> Zod[Zod Schema Validation]
    Zod -->|Fallback on Error| UI
    UI -->|Pure TypeScript| Engine[Deterministic Cost Engine<br/>src/lib/costEngine.ts]
    Engine --> Catalog[6-Provider Model Catalog<br/>src/lib/models.ts]
    UI -->|POST /api/reports| Reports[Reports API Route]
    Reports --> DB[(Supabase Postgres)]
    Reports --> Email[Resend Transactional Email]
    Public[Public Visitor] -->|GET /r/:id| Share[Shareable Report Page<br/>PII Stripped]
    Share --> OG[Dynamic OG Image<br/>opengraph-image.tsx]
