# TokenTrim by Meterline

TokenTrim is a free, no-login LLM Cost Optimizer built for engineers and founders who want to cut monthly API spend without sacrificing quality. Describe a workload in plain English (or enter token counts manually) to get a deterministic breakdown across 6 providers, non-overlapping optimization levers, a traffic spike simulator, and a shareable public report URL.

**Live URL:** `https://tokentrim.vercel.app` *(update after deploying to Vercel)*  
**Demo Video:** `https://youtu.be/your-demo-link` *(add your Loom/YouTube link)*

## Key Features
- **Multi-line workload editor:** Compare OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq across task types, quality requirements, repeated prefix (caching), and 24h batch eligibility.
- **Plain-English AI intake:** Powered by Gemini 2.5 Flash with strict Zod validation, per-IP rate limiting (10 req/hr), a global $5/day spend cap, and graceful fallback to the manual form.
- **Deterministic cost engine:** Non-overlapping sequential savings math (Model Downgrade → Prompt Caching → Batch Pricing → Smart Routing → Meterline 20% Committed Discount).
- **Traffic Spike Simulator (1×–10×):** Scale request volume across all lines without mutating your baseline.
- **Shareable reports & Markdown export:** Generate PII-stripped public report URLs (`/r/[id]`) with dynamic Open Graph cards, or export a `.md` summary in one click.

## Quick Start

### 1. Install
```bash
npm install
