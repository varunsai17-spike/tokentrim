# Deployment Guide

TokenTrim is built to deploy cleanly on **Vercel** with optional **Supabase** and **Resend** integrations.

## 1. Prerequisites
- GitHub repository: `https://github.com/varunsai17-spike/tokentrim`
- A free [Vercel](https://vercel.com) account
- Optional (for AI intake & report persistence):
  - Google AI Studio API key (`GEMINI_API_KEY`)
  - [Supabase](https://supabase.com) project (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`)
  - [Resend](https://resend.com) API key (`RESEND_API_KEY`)

## 2. Supabase Table Setup (Optional)
Run this SQL in the Supabase SQL Editor if you want shareable reports persisted in Postgres:

```sql
create table if not exists public.reports (
  id text primary key,
  email text not null,
  company text,
  role text,
  spend_band text,
  report_json jsonb not null,
  created_at timestamptz default now()
);
