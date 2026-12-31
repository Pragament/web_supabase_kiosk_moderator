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
the CSV export. The database needs migration `20261230000200` of `java_pc_kiosk`
first. Without it, detailed activity cannot be loaded.

To keep Supabase usage low, the dashboard has no timed refresh. It loads data
when the teacher opens or changes something, and with **Sync Latest Activity** for
the report and **Refresh** for the class part. Without a connection it closes
after 15 minutes and opens again when the connection is back.

The included tests exercise the browser-side IndexedDB cache and sync logic.
Database and extension integration tests stay in the original repository.

## GitHub Pages

Under Settings > Pages, select GitHub Actions as the source. In Settings >
Secrets and variables > Actions > Variables, set VITE_SUPABASE_URL and
VITE_SUPABASE_PUBLISHABLE_KEY using the shared intranet quiz project values.
Run "Deploy teacher dashboard to GitHub Pages" from Actions, or push to main.
The workflow builds and publishes dist. Use only the publishable API key.
