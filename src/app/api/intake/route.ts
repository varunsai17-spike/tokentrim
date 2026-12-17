import { NextRequest, NextResponse } from 'next/server';
import { checkAndConsumeRateLimit } from '@/lib/rateLimiter';
import { IntakeResponseSchema } from '@/lib/types';

const MAX_INPUT_LENGTH = 1500;

const SYSTEM_PROMPT = `You are a structured workload extractor for an LLM Cost Optimizer.
Convert the user's plain-English description into JSON matching this exact schema:
{
  "lines": [
    {
      "label": "Short name for this workload",
      "provider": "openai" | "anthropic" | "google" | "mistral" | "deepseek" | "groq",
      "modelId": "gpt-4o" | "gpt-4.1" | "gpt-4o-mini" | "claude-sonnet-4" | "claude-3-5-sonnet" | "claude-3-5-haiku" | "gemini-2.5-pro" | "gemini-2.5-flash" | "gemini-2.0-flash-lite" | "mistral-large" | "mistral-small" | "ministral-8b" | "deepseek-r1" | "deepseek-v3" | "deepseek-chat-lite" | "llama-3.3-70b-groq" | "llama-4-scout-groq" | "llama-3.1-8b-groq",
      "monthlyRequests": number (integer >= 1),
      "avgInputTokens": number (integer >= 1),
      "avgOutputTokens": number (integer >= 1),
      "taskType": "chat" | "classification" | "summarisation" | "code_generation" | "rag_qa" | "agentic",
      "qualityRequirement": "frontier" | "good_enough" | "cheapest",
      "repeatedPrefixShare": number (0 to 1),
      "batchShare": number (0 to 1),
      "inferredFields": string[] (list every field you had to estimate or assume)
    }
  ]
}
Return ONLY valid JSON with no markdown fences.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!text) {
      return NextResponse.json(
        { error: 'Please enter a workload description.' },
        { status: 400 }
      );
    }

    if (text.length > MAX_INPUT_LENGTH) {
      return NextResponse.json(
        { error: `Description must be ${MAX_INPUT_LENGTH} characters or fewer.` },
        { status: 400 }
      );
    }

    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const limit = checkAndConsumeRateLimit(ip);
    if (!limit.allowed) {
      return NextResponse.json({ error: limit.reason }, { status: 429 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            'AI intake is currently turned off (no GEMINI_API_KEY set). Please fill in the manual form below.',
        },
        { status: 503 }
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      }
    );

    clearTimeout(timeout);

    if (!response.ok) {
      return NextResponse.json(
        { error: 'AI service returned an error. Please use the manual form.' },
        { status: 502 }
      );
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    let json: unknown;
    try {
      json = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        { error: 'AI returned invalid JSON. Please use the manual form.' },
        { status: 422 }
      );
    }

    const parsed = IntakeResponseSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            'AI output did not match the required workload schema. Please use the manual form.',
        },
        { status: 422 }
      );
    }

    const linesWithIds = parsed.data.lines.map((line, index) => ({
      ...line,
      id: `intake-${Date.now()}-${index}`,
    }));

    return NextResponse.json({ lines: linesWithIds });
  } catch {
    return NextResponse.json(
      {
        error:
          'Plain-English intake timed out or failed. Please enter your workload manually below.',
      },
      { status: 500 }
    );
  }
}
