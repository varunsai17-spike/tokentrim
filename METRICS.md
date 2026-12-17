# Metrics

## Product & Technical Metrics
- **Build Health:** Next.js 16.5 production build completes cleanly on Vercel (~35–45 seconds).
- **Providers Covered:** 6 live LLM providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq).
- **Input Safety:** Plain-English AI intake capped at 1,500 characters with rate limiting (`src/lib/rateLimiter.ts`).
- **Core KPIs to Track:**
  - Workloads configured per session
  - Markdown (`.md`) reports exported
  - Shareable `/r/[id]` reports created
  - Average estimated monthly savings (%) identified per report
