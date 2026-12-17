interface IpRecord {
  count: number;
  resetAt: number;
}

const MAX_REQUESTS_PER_WINDOW = 10;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const DAILY_SPEND_CAP_USD = 5.0;
const ESTIMATED_COST_PER_INTAKE_USD = 0.005; // Conservative upper bound per intake call

const ipBuckets = new Map<string, IpRecord>();

let dailySpendDate = new Date().toISOString().slice(0, 10);
let dailySpendUsd = 0;

function resetIfNewDay() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== dailySpendDate) {
    dailySpendDate = today;
    dailySpendUsd = 0;
  }
}

export function checkAndConsumeRateLimit(ip: string): {
  allowed: boolean;
  reason?: string;
} {
  resetIfNewDay();

  // 1. Global hard daily spend cap ($5/day)
  if (dailySpendUsd + ESTIMATED_COST_PER_INTAKE_USD > DAILY_SPEND_CAP_USD) {
    return {
      allowed: false,
      reason: 'Daily AI intake budget ($5.00 cap) reached. Please use the manual form below.',
    };
  }

  // 2. Per-IP sliding window limit
  const now = Date.now();
  const existing = ipBuckets.get(ip);

  if (!existing || now > existing.resetAt) {
    ipBuckets.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  } else if (existing.count >= MAX_REQUESTS_PER_WINDOW) {
    return {
      allowed: false,
      reason: 'Rate limit exceeded (10 AI parses/hour). Please use the manual form below.',
    };
  } else {
    existing.count += 1;
  }

  dailySpendUsd += ESTIMATED_COST_PER_INTAKE_USD;
  return { allowed: true };
}
