# Cost Methodology

TokenTrim uses a **deterministic, pure TypeScript cost engine** (`src/lib/costEngine.ts`) backed by a 6-provider model catalog (`src/lib/models.ts`). Every dollar figure is computed reproducibly without calling an LLM.

## 1. Base Monthly Cost Formula
For each workload line:

```text
totalInputTokens  = monthlyRequests × avgInputTokens
totalOutputTokens = monthlyRequests × avgOutputTokens

baseMonthlyCost = (totalInputTokens / 1,000,000) × inputPricePer1M
                + (totalOutputTokens / 1,000,000) × outputPricePer1M
