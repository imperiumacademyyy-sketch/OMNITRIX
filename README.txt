OMNITRIX — AUTHENTICATION FOUNDATION (STAGE 1)

Contents:
- public/index.html, style.css, script.js: original site retained with account entry point
- public/auth.html, auth.js: Supabase email registration/login/password reset and account view
- netlify/functions/health.mjs: backend connectivity check
- netlify.toml, package.json: Netlify project setup

Supabase:
The frontend uses the supplied project URL and publishable key. Publishable keys are designed for browser use; never add a service_role/secret key or AI provider key here.
The existing profiles table and on_auth_user_created trigger are expected. Registration sends username and full_name as auth metadata; the trigger creates a free profile.
Set Supabase Authentication > URL Configuration > Site URL to your deployed Netlify URL and add that URL plus https://YOUR-SITE.netlify.app/auth.html to Redirect URLs.
Enable email provider and email confirmation.

Important current limitations:
- Login uses email + password; username login needs a secure server-side lookup endpoint and should be added next.
- Admin role bootstrap and admin actions are NOT implemented yet. Do not make a user admin by editing browser code.
- AI provider routing is NOT implemented yet. Provider API keys belong only in Netlify environment variables.
- The landing page visual redesign is not yet complete; this stage adds authentication while preserving the supplied original site.
- Deploy as a Netlify project connected to Git or upload the extracted folder using Netlify's deploy flow. Do not upload the ZIP as the deployed site.

OMNITRIX ADMIN COMMAND CENTRE
============================

Admin page: /admin.html
Backend function: /.netlify/functions/admin

REQUIRED NETLIFY ENVIRONMENT VARIABLES
--------------------------------------
SUPABASE_URL = https://wwazowqehgktefmjkhta.supabase.co
SUPABASE_PUBLISHABLE_KEY = your existing sb_publishable_... key
SUPABASE_SERVICE_ROLE_KEY = Supabase service_role secret (server-side ONLY)
SITE_ORIGIN = your deployed site origin, e.g. https://your-site.netlify.app

Never put SUPABASE_SERVICE_ROLE_KEY in public files, chat, GitHub, or a client-side environment variable.
The admin function checks the signed-in user's JWT and verifies membership in admin_users on every request.

FIRST ADMIN BOOTSTRAP
---------------------
1. Deploy the project and set the Netlify environment variables above.
2. Register your own account through /auth.html and complete email confirmation.
3. In Supabase SQL Editor, run the following after replacing the email with the exact email used for your account:

INSERT INTO public.admin_users (user_id)
SELECT id FROM auth.users WHERE lower(email) = lower('YOUR-LOGIN-EMAIL@example.com')
ON CONFLICT (user_id) DO NOTHING;

4. Confirm exactly one row was inserted into public.admin_users.
5. Visit /admin.html and sign in with that account.

Do not make admin_users writable from the browser. Do not add a public signup path to admin_users.

ADMIN FEATURES
--------------
- Search profiles by username, name, email, or user ID.
- Activate Premium with optional expiry date.
- Remove Premium.
- Suspend and reactivate accounts.
- Server-side authorization for every admin request.

LIMITATIONS / NEXT HARDENING
----------------------------
- The directory currently loads up to 500 profiles and up to 1,000 Auth users per request; add pagination before a large public launch.
- Add audit logging, rate limits, stronger abuse controls, and server-side enforcement of suspended/plan entitlements before public launch.
- The current dashboard is an admin control panel foundation, not a payment/subscription billing system.
- Keep provider API keys in Netlify environment variables only. Do not commit secrets.


OMNITRIX LIVE AI CONNECTION — STAGE 2
=====================================
Netlify Function: /.netlify/functions/omni

Add this private Netlify environment variable (Production scope) to test Groq first:
- GROQ_API_KEY

Optional fallback providers (only add when you have their keys):
- GEMINI_API_KEY
- OPENROUTER_API_KEY

Optional model overrides:
- GROQ_MODEL (default: llama-3.3-70b-versatile)
- GEMINI_MODEL (default: gemini-2.5-flash)
- OPENROUTER_MODEL (default: openai/gpt-4o-mini)

The chat endpoint tries Groq, then Gemini, then OpenRouter. If a provider is not configured or fails, it tries the next provider. The browser never receives provider keys. Provider availability, model availability, account quota and pricing depend on each provider. This first integration is text chat only; it does not yet implement Collective parallel review, image understanding, web research, code execution, or voice conversations.

SECURITY: provider keys previously pasted into chat should be treated as exposed. Rotate them at their provider dashboards before public use, then add the replacement values only in Netlify environment variables. Never commit keys to GitHub or place them in public files. IMPORTANT: This initial endpoint does not yet include production-grade per-user rate limiting or subscription enforcement. Do not share the public site widely yet; provider calls may consume your API quota and could incur charges depending on provider terms.
