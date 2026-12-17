# TokenTrim by Meterline

**Stop overpaying for frontier LLM tokens.**  
Compare **OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq** across model downgrades, prompt caching, batch pricing, and smart routing—no login required.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel)](https://tokentrim-skpz.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com)

---

## Live Links
* **Production App:** https://tokentrim-skpz.vercel.app
* **GitHub Repository:** https://github.com/varunsai17-spike/tokentrim

---

## Features
* **Deterministic Cost Engine:** Calculates exact current monthly spend, optimized monthly spend, and monthly savings from structured model pricing (`src/lib/costEngine.ts` & `src/lib/models.ts`) rather than LLM guesses.
* **6 Live Providers:** Compares workloads across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq.
* **Optimization Levers:** Evaluates model downgrades, repeated-prefix prompt caching (0–100%), 24-hour batch pricing eligibility (0–100%), and smart routing.
* **Manual + Optional AI Intake:** Configure workloads manually or describe them in plain English (up to 1,500 characters) to auto-fill the form; falls back cleanly to manual entry if AI is offline.
* **Local Persistence:** Automatically saves workload lines in the browser via `localStorage` (`tokentrim_workloads_v1`).
* **Shareable Reports (`/r/[id]`):** Generates shareable report links backed by optional Supabase persistence with dynamic Open Graph preview images (`opengraph-image.tsx`).
* **Markdown Export (`.md`):** Download a clean optimization breakdown for team reviews and documentation.

---

## Tech Stack
* **Framework:** Next.js 16.5 (App Router, Turbopack)
* **Language:** TypeScript
* **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/postcss`), `lucide-react`, Inter font (`next/font/google`)
* **Persistence (Optional):** Supabase (`@supabase/supabase-js`) + browser `localStorage`
* **CI/CD & Hosting:** GitHub Actions (`.github/workflows/`), Vercel

---

## Project Structure
```text
tokentrim/
├── .github/workflows/       # CI workflow
├── public/                  # Static assets
├── src/
│   ├── app/
│   │   ├── api/             # Intake & reports API routes (with rateLimiter.ts)
│   │   ├── r/[id]/          # Shared report page + opengraph-image.tsx
│   │   ├── globals.css      # Tailwind v4 import & custom animations
│   │   ├── layout.tsx       # Root layout, metadata, Inter font
│   │   └── page.tsx         # Main TokenTrim calculator & intake UI
│   ├── components/          # Reusable UI components
│   └── lib/                 # models.ts, costEngine.ts, rateLimiter.ts, types.ts
├── tests/                   # Unit tests
├── next.config.ts           # cacheComponents: false for Next.js 16 compatibility
├── postcss.config.mjs       # @tailwindcss/postcss plugin config
└── package.json