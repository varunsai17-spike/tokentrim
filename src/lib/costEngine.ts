import { MODEL_CATALOG, getModelById } from './models';
import {
  LeverBreakdown,
  LineOptimizationResult,
  ModelOption,
  ModelSpec,
  OptimizationReport,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from './types';

const QUALITY_RANK: Record<QualityRequirement, number> = {
  cheapest: 1,
  good_enough: 2,
  frontier: 3,
};

export const ROUTING_EASY_SHARE = 0.35;
export const METERLINE_COMMITTED_DISCOUNT = 0.20;

export function calculateBaseMonthlyCost(
  model: ModelSpec,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const totalInputMillions = (monthlyRequests * avgInputTokens) / 1_000_000;
  const totalOutputMillions = (monthlyRequests * avgOutputTokens) / 1_000_000;
  return (
    totalInputMillions * model.inputPer1M +
    totalOutputMillions * model.outputPer1M
  );
}

export function meetsQualityRequirement(
  model: ModelSpec,
  taskType: TaskType,
  required: QualityRequirement
): boolean {
  const modelCap = model.taskCapabilities[taskType];
  return QUALITY_RANK[modelCap] >= QUALITY_RANK[required];
}

export function getEligibleModels(
  taskType: TaskType,
  required: QualityRequirement,
  monthlyRequests: number,
  avgInputTokens: number,
  avgOutputTokens: number
): ModelSpec[] {
  return MODEL_CATALOG.filter((m) =>
    meetsQualityRequirement(m, taskType, required)
  ).sort(
    (a, b) =>
      calculateBaseMonthlyCost(a, monthlyRequests, avgInputTokens, avgOutputTokens) -
      calculateBaseMonthlyCost(b, monthlyRequests, avgInputTokens, avgOutputTokens)
  );
}

export function optimizeWorkloadLine(line: WorkloadLine): LineOptimizationResult {
  const currentModel = getModelById(line.modelId);
  const currentMonthlyCost = calculateBaseMonthlyCost(
    currentModel,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  // 1. Model Downgrade
  const eligible = getEligibleModels(
    line.taskType,
    line.qualityRequirement,
    line.monthlyRequests,
    line.avgInputTokens,
    line.avgOutputTokens
  );

  let recommendedModel = currentModel;
  let postDowngradeCost = currentMonthlyCost;

  if (eligible.length > 0) {
    const cheapestCandidate = eligible[0];
    const candidateCost = calculateBaseMonthlyCost(
      cheapestCandidate,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    if (candidateCost < currentMonthlyCost) {
      recommendedModel = cheapestCandidate;
      postDowngradeCost = candidateCost;
    }
  }

  const downgradeSavings = Math.max(0, currentMonthlyCost - postDowngradeCost);

  // 2. Prompt Caching (strictly on the recommended model)
  let cachingSavings = 0;
  if (
    line.repeatedPrefixShare > 0 &&
    recommendedModel.cacheReadPer1M < recommendedModel.inputPer1M
  ) {
    const repeatedInputMillions =
      (line.monthlyRequests * line.avgInputTokens * line.repeatedPrefixShare) /
      1_000_000;
    const standardPrefixCost = repeatedInputMillions * recommendedModel.inputPer1M;
    const cachedPrefixCost =
      repeatedInputMillions * 0.999 * recommendedModel.cacheReadPer1M +
      repeatedInputMillions * 0.001 * recommendedModel.cacheWritePer1M;
    cachingSavings = Math.max(0, standardPrefixCost - cachedPrefixCost);
  }

  const costAfterCaching = postDowngradeCost - cachingSavings;

  // 3. Batch Pricing
  let batchSavings = 0;
  if (line.batchShare > 0 && recommendedModel.supportsBatch) {
    batchSavings =
      costAfterCaching * line.batchShare * recommendedModel.batchDiscount;
  }

  const costAfterBatch = costAfterCaching - batchSavings;

  // 4. Intelligent Routing
  let routingSavings = 0;
  const routableTasks: TaskType[] = ['chat', 'rag_qa', 'agentic'];
  if (
    recommendedModel.tier !== 'small' &&
    routableTasks.includes(line.taskType) &&
    line.batchShare < 1
  ) {
    const smallModels = MODEL_CATALOG.filter((m) => m.tier === 'small').sort(
      (a, b) =>
        calculateBaseMonthlyCost(
          a,
          line.monthlyRequests,
          line.avgInputTokens,
          line.avgOutputTokens
        ) -
        calculateBaseMonthlyCost(
          b,
          line.monthlyRequests,
          line.avgInputTokens,
          line.avgOutputTokens
        )
    );

    if (smallModels.length > 0) {
      const routerTarget = smallModels[0];
      const realTimeShare = 1 - line.batchShare;
      const routedShare = realTimeShare * ROUTING_EASY_SHARE;
      const recommendedRealTimeCost = costAfterBatch * routedShare;
      const smallModelRoutedCost =
        calculateBaseMonthlyCost(
          routerTarget,
          line.monthlyRequests,
          line.avgInputTokens,
          line.avgOutputTokens
        ) * routedShare;

      routingSavings = Math.max(
        0,
        recommendedRealTimeCost - smallModelRoutedCost
      );
    }
  }

  const optimizedMonthlyCost = Math.max(0, costAfterBatch - routingSavings);

  // 5. Meterline Committed Capacity (20% off remaining optimized spend)
  const meterlineCommittedSavings =
    optimizedMonthlyCost * METERLINE_COMMITTED_DISCOUNT;
  const meterlineMonthlyCost =
    optimizedMonthlyCost - meterlineCommittedSavings;

  const levers: LeverBreakdown = {
    downgradeSavings: round2(downgradeSavings),
    cachingSavings: round2(cachingSavings),
    batchSavings: round2(batchSavings),
    routingSavings: round2(routingSavings),
    meterlineCommittedSavings: round2(meterlineCommittedSavings),
  };

  const topThreeOptions: ModelOption[] = eligible.slice(0, 3).map((m) => {
    const base = calculateBaseMonthlyCost(
      m,
      line.monthlyRequests,
      line.avgInputTokens,
      line.avgOutputTokens
    );
    return {
      model: m,
      projectedMonthlyCost: round2(base),
      tradeOff:
        m.id === currentModel.id
          ? 'Current baseline model; zero migration effort.'
          : `${m.benchmarkNote}.`,
    };
  });

  const rationale =
    recommendedModel.id === currentModel.id
      ? `${currentModel.name} is already the most cost-effective choice for your ${line.qualityRequirement.replace('_', ' ')} ${line.taskType} quality bar.`
      : `Switching from ${currentModel.name} to ${recommendedModel.name} cuts base token spend by ${Math.round(
          (downgradeSavings / Math.max(0.01, currentMonthlyCost)) * 100
        )}% while meeting your ${line.qualityRequirement.replace('_', ' ')} quality bar.`;

  return {
    lineId: line.id,
    label: line.label,
    currentModel,
    recommendedModel,
    currentMonthlyCost: round2(currentMonthlyCost),
    optimizedMonthlyCost: round2(optimizedMonthlyCost),
    meterlineMonthlyCost: round2(meterlineMonthlyCost),
    totalStandardSavings: round2(currentMonthlyCost - optimizedMonthlyCost),
    totalWithMeterlineSavings: round2(currentMonthlyCost - meterlineMonthlyCost),
    levers,
    rationale,
    topThreeOptions,
  };
}

export function generateOptimizationReport(
  lines: WorkloadLine[]
): OptimizationReport {
  const results = lines.map(optimizeWorkloadLine);

  const currentTotalMonthly = round2(
    results.reduce((acc, r) => acc + r.currentMonthlyCost, 0)
  );
  const optimizedTotalMonthly = round2(
    results.reduce((acc, r) => acc + r.optimizedMonthlyCost, 0)
  );
  const meterlineTotalMonthly = round2(
    results.reduce((acc, r) => acc + r.meterlineMonthlyCost, 0)
  );

  const aggregateLevers: LeverBreakdown = {
    downgradeSavings: round2(
      results.reduce((acc, r) => acc + r.levers.downgradeSavings, 0)
    ),
    cachingSavings: round2(
      results.reduce((acc, r) => acc + r.levers.cachingSavings, 0)
    ),
    batchSavings: round2(
      results.reduce((acc, r) => acc + r.levers.batchSavings, 0)
    ),
    routingSavings: round2(
      results.reduce((acc, r) => acc + r.levers.routingSavings, 0)
    ),
    meterlineCommittedSavings: round2(
      results.reduce((acc, r) => acc + r.levers.meterlineCommittedSavings, 0)
    ),
  };

  return {
    lines: results,
    currentTotalMonthly,
    optimizedTotalMonthly,
    meterlineTotalMonthly,
    annualStandardSavings: round2(
      (currentTotalMonthly - optimizedTotalMonthly) * 12
    ),
    annualMeterlineSavings: round2(
      (currentTotalMonthly - meterlineTotalMonthly) * 12
    ),
    aggregateLevers,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
