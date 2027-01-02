# Lab Control Teacher Dashboard

This standalone Vite frontend uses the shared **intranet quiz** Supabase
project in **umesh1424's Org**. The Java kiosk, browser extension, and database
migrations are maintained in the original Java PC Kiosk repository. This
frontend expects the existing kiosk schema and authorized teacher accounts.

## Run locally

Use Node.js 22.12 or newer. Copy .env.example to .env.local and set
VITE_SUPABASE_URL to https://kvwjpzowmqhwlehrbxwx.supabase.co. Set
VITE_SUPABASE_PUBLISHABLE_KEY to the project's sb_publishable_ key. Keep
passwords and privileged Supabase keys out of frontend files.

    npm ci
    npm test
    npm run dev

Open the localhost URL displayed by Vite and sign in with an enrolled
teacher account.

## Deploy

Use the repository root as the hosting root. Set the same two environment
variables in the hosting environment before building.

    npm run build

Publish the dist directory over HTTPS. Review the existing Supabase project's
Auth redirect configuration with the project administrator if enabling
password recovery on the hosted URL.

The detailed activity shows the title and address of each visited page, also in
the CSV export. Today's list refreshes by itself every minute and fetches only new rows. The database
needs migration `20261230000200` of `java_pc_kiosk` first. Without it, detailed
activity cannot be loaded.

The included tests exercise the browser-side IndexedDB cache and sync logic.
Database and extension integration tests stay in the original repository.

## GitHub Pages

The dashboard is published at
https://pragament.github.io/web_supabase_kiosk_moderator/ with every push to
develop. A pull request only checks that the build works. A repository admin sets
this up once:

1. Settings > Secrets and variables > Actions > **Variables** > New repository
   variable. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY with the
   values from "Run locally". The key must start with sb_publishable_. Never use
   a secret or service_role key: everything in the built page is public.
2. Settings > Pages > Build and deployment > Source: **GitHub Actions**.
3. Settings > Environments > github-pages > Deployment branches: add develop.
4. Push to develop, or run "Deploy teacher dashboard to GitHub Pages" on develop
   from the Actions tab. After a change of a variable, run it again.

The address is fixed in vite.config.js. For another host, change base there.
