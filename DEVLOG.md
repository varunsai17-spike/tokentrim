# Development Log

## Initial Build & Core Engine
- Scaffolded the TokenTrim project using Next.js 16.5 (App Router, Turbopack), TypeScript, and Tailwind CSS v4.
- Implemented the deterministic cost engine (`src/lib/costEngine.ts`) and 6-provider model catalog (`src/lib/models.ts`) covering OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq.
- Built the manual workload configurator and optional plain-English AI intake endpoint (`/api/intake`) with rate limiting (`src/lib/rateLimiter.ts`) and clean manual fallback.
- Added browser persistence via `localStorage` (`tokentrim_workloads_v1`), Markdown (`.md`) report export, and optional Supabase persistence for shareable `/r/[id]` report links with dynamic Open Graph images (`opengraph-image.tsx`).

## Deployment & Build Fixes (Vercel)
- **Next.js 16 Prerendering / Caching:** Disabled `cacheComponents` (`cacheComponents: false`) in `next.config.ts` and removed `export const instant = false;` from `src/app/r/[id]/page.tsx` to resolve dynamic route build errors.
- **Suspense Boundary & TypeScript Check:** Wrapped `await params` in a React `<Suspense>` boundary in `src/app/r/[id]/page.tsx` and safely handled optional Supabase report fields to clear TS2339 property errors.
- **Tailwind CSS v4 Styling:** Added `postcss.config.mjs` with `@tailwindcss/postcss` so production CSS, glassmorphism cards, and custom `@keyframes` animations compile properly on Vercel.
