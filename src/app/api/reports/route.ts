import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import { randomUUID } from 'crypto';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const company = typeof body?.company === 'string' ? body.company.trim() : '';
    const role = typeof body?.role === 'string' ? body.role.trim() : '';
    const spendBand =
      typeof body?.spendBand === 'string' ? body.spendBand.trim() : '';
    const report = body?.report;

    if (!email || !email.includes('@') || !report) {
      return NextResponse.json(
        { error: 'Valid email and optimization report are required.' },
        { status: 400 }
      );
    }

    const id = randomUUID().slice(0, 8);
    const origin = req.nextUrl.origin;
    const shareUrl = `${origin}/r/${id}`;

    // Store in Supabase if configured
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (supabaseUrl && supabaseKey) {
      const supabase = createClient(supabaseUrl, supabaseKey);
      await supabase.from('reports').insert({
        id,
        email,
        company,
        role,
        spend_band: spendBand,
        report_json: report,
      });
    }

    // Send transactional email via Resend if configured
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const resend = new Resend(resendKey);
      await resend.emails.send({
        from: 'TokenTrim <onboarding@resend.dev>',
        to: email,
        subject: `Your LLM Cost Optimization Report (Save $${Math.round(report.annualStandardSavings).toLocaleString()}/yr)`,
        html: `
          <h2>Your TokenTrim Cost Report is ready</h2>
          <p>Current monthly spend: <strong>$${report.currentTotalMonthly.toLocaleString()}</strong></p>
          <p>Optimized monthly spend: <strong>$${report.optimizedTotalMonthly.toLocaleString()}</strong></p>
          <p>Annual savings: <strong>$${report.annualStandardSavings.toLocaleString()}</strong></p>
          <p><a href="${shareUrl}">View your shareable report</a></p>
        `,
      });
    }

    return NextResponse.json({ id, shareUrl });
  } catch {
    return NextResponse.json(
      { error: 'Failed to save report. Please try again.' },
      { status: 500 }
    );
  }
}
