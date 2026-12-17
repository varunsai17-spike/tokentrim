# Unit Economics

## Operating Costs (Current Prototype)
- **Hosting:** Vercel Hobby tier ($0/month).
- **Database (Optional):** Supabase free tier ($0/month) for shared `/r/[id]` reports.
- **Core Cost Engine:** Runs 100% client-side in the browser ($0 marginal cost per calculation).
- **Optional AI Intake:** Protected by `src/lib/rateLimiter.ts` and capped at 1,500 characters per request to prevent runaway API spend.

## Value Delivered per User
- Helps teams identify savings across model downgrades, prompt caching (0–100% repeated prefix), and 24-hour batch discounts (0–100% batch-eligible workloads) in under a minute without creating an account.
