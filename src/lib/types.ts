import { z } from 'zod';

export const ProviderSchema = z.enum([
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq',
]);

export const TaskTypeSchema = z.enum([
  'chat',
  'classification',
  'summarisation',
  'code_generation',
  'rag_qa',
  'agentic',
]);

export const QualityRequirementSchema = z.enum([
  'frontier',
  'good_enough',
  'cheapest',
]);

export const ModelTierSchema = z.enum(['flagship', 'mid', 'small']);

export type Provider = z.infer<typeof ProviderSchema>;
export type TaskType = z.infer<typeof TaskTypeSchema>;
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;
export type ModelTier = z.infer<typeof ModelTierSchema>;

export interface ModelSpec {
  id: string;
  provider: Provider;
  name: string;
  tier: ModelTier;
  inputPer1M: number;
  outputPer1M: number;
  cacheReadPer1M: number;
  cacheWritePer1M: number;
  supportsBatch: boolean;
  batchDiscount: number;
  taskCapabilities: Record<TaskType, QualityRequirement>;
  pricingUrl: string;
  benchmarkNote: string;
}

export const WorkloadLineSchema = z.object({
  id: z.string(),
  label: z.string().min(1),
  provider: ProviderSchema,
  modelId: z.string().min(1),
  monthlyRequests: z.number().int().min(1),
  avgInputTokens: z.number().int().min(1),
  avgOutputTokens: z.number().int().min(1),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().min(0).max(1),
  batchShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const IntakeResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema.omit({ id: true })).min(1).max(10),
});

export interface LeverBreakdown {
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  meterlineCommittedSavings: number;
}

export interface ModelOption {
  model: ModelSpec;
  projectedMonthlyCost: number;
  tradeOff: string;
}

export interface LineOptimizationResult {
  lineId: string;
  label: string;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  meterlineMonthlyCost: number;
  totalStandardSavings: number;
  totalWithMeterlineSavings: number;
  levers: LeverBreakdown;
  rationale: string;
  topThreeOptions: ModelOption[];
}

export interface OptimizationReport {
  lines: LineOptimizationResult[];
  currentTotalMonthly: number;
  optimizedTotalMonthly: number;
  meterlineTotalMonthly: number;
  annualStandardSavings: number;
  annualMeterlineSavings: number;
  aggregateLevers: LeverBreakdown;
}
