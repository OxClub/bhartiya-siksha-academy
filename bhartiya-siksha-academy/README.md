# Bhartiya Siksha Academy

A responsive React + Vite education-platform starter for Netlify, with Supabase authentication/database integration scaffolding.

## Included
- Responsive public website and course catalogue
- Classes 6–12 and JEE/NEET pathway landing sections
- Signup/login wired to Supabase Auth when environment variables are configured
- Student dashboard starter
- Supabase schema for profiles, courses, sections, lessons, enrollments, purchases, progress, bookmarks, announcements and support tickets
- Netlify SPA routing and Functions directory
- Contact information supplied for the academy

## Local setup
1. Install Node.js 20 or newer.
2. Extract this ZIP and run `npm install`.
3. Copy `.env.example` to `.env`.
4. Create a Supabase project and add its URL and anon key to `.env`.
5. In Supabase SQL Editor, run `supabase/schema.sql`.
6. Run `npm run dev`.
7. Run `npm run build` before deployment.

Without Supabase keys, the public website still runs, but registration/login will show a backend-not-connected message.

## GitHub + Netlify
1. Create a new GitHub repository, for example `bhartiya-siksha-academy`.
2. Upload the extracted project files to the repository root.
3. In Netlify, choose **Add new site → Import an existing project** and connect the repository.
4. Build command: `npm run build`; publish directory: `dist`.
5. Add these environment variables in Netlify:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Trigger a new deploy.

## Important backend setup
The Supabase SQL schema is included, but the live Supabase project must be created and configured by the owner. The frontend anon key is designed for browser use with Row Level Security enabled. The service-role key is server-only and must never be added to any `VITE_` variable or committed to GitHub.

Before opening registrations:
- Configure Supabase Auth email confirmation and allowed redirect URLs.
- Configure a custom SMTP provider for reliable account emails.
- Review and publish a privacy policy and terms.
- Restrict admin role assignment to trusted owners.
- Test student and admin permissions using separate accounts.
- Configure storage buckets and private file access for paid course PDFs/videos.
- Add rate limits, backups and monitoring.

## 1,000–2,000+ content pages
Do not create thousands of separate HTML files. Store courses, subjects, sections and lessons in the database and render them through reusable routes. This starter includes the schema and route pattern; sample catalogue content is illustrative and must be replaced with the academy's actual syllabus and teaching material.

## Payments
No live payment processing is enabled in this starter. Do not collect course fees until a payment provider account, server-side order creation, verified webhook, refund process and payment-to-enrollment flow are configured and tested. Never trust a payment-success redirect from the browser alone. Cashfree credentials belong only in server-side Netlify environment variables.

## Contact details
- Email: bhartiyasikshaacademy@gmail.com
- Phone: +91 79825 13144
- Phone: +91 82878 79521

## Launch checklist
- [ ] Verify email spelling and ownership.
- [ ] Add official logo, brand imagery and real faculty information.
- [ ] Add actual syllabus, course content and pricing.
- [ ] Configure database, auth, SMTP and storage.
- [ ] Configure payment gateway and webhook.
- [ ] Complete privacy policy, terms, refund policy and child/student data safeguards.
- [ ] Test mobile layout, accessibility, performance and security.
