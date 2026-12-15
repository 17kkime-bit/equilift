# Equilift

Lifting, macros, and meditation in one app. Made for MIS325.

- **Workouts:** log sets, estimated 1RM (Epley), PR badges, progress chart
- **Food:** USDA FoodData Central search, macro rings, recent foods
- **Meditate:** guided timer with breathing animation, stress rating before/after, streak
- **Today:** daily dashboard and weekly insights across all three

Built with Next.js, Supabase, and Vercel.

## Setup

1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. In Supabase, turn off **Confirm email** (Authentication → Sign In / Providers → Email).
3. Copy `.env.example` to `.env.local` and fill in your Supabase URL, publishable key, and USDA API key.
4. `npm install` then `npm run dev`.

On Vercel, add the same three environment variables in Project Settings → Environment Variables.
