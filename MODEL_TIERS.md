# Model Tiers

TokenTrim groups models into practical capability tiers so teams can evaluate safe downgrades without sacrificing task quality:

| Tier | Typical Use Cases | Optimization Strategy |
| :--- | :--- | :--- |
| **Frontier** | Complex reasoning, architecture, high-stakes analysis | Reserve for low-volume, quality-critical traffic; apply prompt caching. |
| **Balanced / Mid** | General chat assistants, RAG synthesis, code review | Default target for downgrades when "Good enough is fine" is selected. |
| **Fast / Economy** | Classification, ticket tagging, extraction, routing | Combine with 24h batch pricing and smart routing for maximum savings. |

All 6 supported providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq) are mapped inside `src/lib/models.ts`.
