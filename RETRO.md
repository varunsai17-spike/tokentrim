# Retrospective

## What Went Well
- **Deterministic core:** Keeping cost math in a pure TypeScript engine (`costEngine.ts`) instead of relying on LLM output made results fast, predictable, and verifiable.
- **Graceful degradation:** Optional AI intake and optional Supabase persistence let the app run completely without API keys or logins.
- **Clean deployment:** Once Next.js 16 and Tailwind v4 configs were aligned, Vercel builds completed in under 40 seconds.

## What Was Challenging
- Next.js 16's stricter `cacheComponents` and dynamic `params` rules required moving `await params` into a `<Suspense>` boundary and removing `export const instant = false;`.
- Missing `postcss.config.mjs` caused Tailwind CSS v4 styles to be stripped in production even though `globals.css` had `@import "tailwindcss";`.
- Local Git `user.name` / `user.email` defaulted to another profile until updated globally.

## What We Would Do Next
- Add automated Playwright end-to-end tests covering AI intake fallback and `.md` export.
- Automate daily pricing sync scripts from official provider pricing pages.
