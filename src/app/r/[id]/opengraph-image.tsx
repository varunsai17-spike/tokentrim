import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0f172a',
          color: '#f8fafc',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ fontSize: 28, color: '#38bdf8', fontWeight: 700 }}>
          TokenTrim by Meterline
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>
            LLM Cost Optimization Report
          </div>
          <div style={{ fontSize: 30, color: '#94a3b8' }}>
            Report ID: #{id} • Verified 6-provider pricing breakdown
          </div>
        </div>
        <div style={{ fontSize: 24, color: '#10b981', fontWeight: 600 }}>
          Model Downgrade • Prompt Caching • Batch Pricing • Smart Routing
        </div>
      </div>
    ),
    { ...size }
  );
}
