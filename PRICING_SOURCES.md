# Pricing Sources

TokenTrim compares token pricing across 6 LLM providers configured in `src/lib/models.ts`:

- **OpenAI:** Official OpenAI API Pricing documentation (input, output, cached input, and 24-hour Batch API discounts).
- **Anthropic:** Official Anthropic API Pricing documentation (prompt caching and message batch pricing).
- **Google:** Official Gemini API Pricing documentation (context caching and standard/batch tiers).
- **Mistral:** Official Mistral AI Pricing documentation.
- **DeepSeek:** Official DeepSeek API Pricing documentation.
- **Groq:** Official GroqCloud Pricing documentation.

*Note: All numbers in the catalog are maintained deterministically in code. Always verify live rates against the official provider pages before committing production budgets.*
