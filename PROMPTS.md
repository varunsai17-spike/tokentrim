# Prompts

## Optional AI Intake Prompt (`src/app/api/intake`)
Used strictly to parse natural-language workload descriptions (up to 1,500 characters) into structured JSON matching the manual workload form:

- **Input:** Plain-English description (e.g., *"We run a support bot on GPT-4o with 40k chats a month and a long system prompt, plus a nightly job that tags 200k tickets."*)
- **Output schema:** Array of workload lines containing `name`, `provider`, `model`, `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens`, `taskType`, `qualityRequirement`, `repeatedPrefixPct`, and `batchEligiblePct`.
- **Safety & Fallback:** Never used to calculate prices—math runs deterministically in `costEngine.ts`. If the AI endpoint is offline, rate-limited, or returns invalid JSON, the UI falls back cleanly to manual entry.
