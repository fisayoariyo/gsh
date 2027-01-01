# Motion

Motion is a free community for people pursuing their goals and mentors who have been a few steps ahead. This repository contains the launch landing page and founding-community signup.

The home page introduces Meet and Ask. The founding community page is at `/founding` and shows the current community question and approved responses. Contact is available through the footer.

## Run locally

Install Node.js 22.13 or newer, then run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The page saves signups in a local SQLite database under `data/`. That folder is excluded from Git.

## What works

Visitors can join the founding list as a member, mentor or both. They can also answer the community question. Answers stay private until a team member approves them.

To review answers, run `npm run review`. To publish an answer, run `npm run review -- ID`, replacing ID with the answer number shown in the review list. Only the first name and approved answer appear publicly.

The full community app is planned for later. Accounts, email delivery, mentor verification and private messaging are not included here. Signup consent is recorded so the team can arrange launch updates.

## Production

Run `npm ci`, `npm run build`, then `npm start`. Set `PORT` if your host requires it. Set `MOTION_DB` to a file path on a persistent, private volume. Back up the database securely and restrict access to it. The default database is suitable for local development.

Use HTTPS on your host. If a reverse proxy changes the request host, set `PUBLIC_ORIGIN` to the public origin, such as `https://your-domain.example`. Run one application instance with this SQLite setup. For multiple instances, move storage to a shared database.

GitHub stores the source code. Hosting the running service requires a Node host with persistent storage. This project does not provision a hosting account or send email.

## Vercel

The Vite build and the `/founding` route are configured in `vercel.json`. Vercel uses the functions in `api/` for signups and answers. Those functions need a Supabase project for persistent storage.

1. Run `supabase/schema.sql` in your Supabase project's SQL editor.
2. In the Vercel project settings, add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as server environment variables. Keep the service role key secret. Never put it in a variable beginning with `VITE_`.
3. Redeploy the project. Check `/founding` and submit a test signup.

Review pending answers in the Supabase table editor and set `approved` to true for answers you want to publish. The local `npm run review` command works with SQLite only. Keep the database restricted to your team.

Until the database is configured, the Vercel signup and answer endpoints return an unavailable message. The page can still load. Email delivery remains a separate integration.

## Checks

Run `npm test` for validation and moderation tests. Run `npm run build` to check the production frontend build.

## Privacy

The database contains names, emails, countries, roles, consent timestamps and optional answers. Keep it private. Agree on a retention and deletion process before collecting real signups. Review answers for personal information before publishing them.
