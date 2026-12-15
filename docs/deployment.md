# Deployment (going live)

Two supported ways to put the app on the internet. **Option A is recommended for the university demo.**

| | Option A – Cloudflare Tunnel | Option B – Render (cloud hosting) |
|---|---|---|
| Where the app runs | Your laptop | Render's servers |
| Public HTTPS link | Yes (`https://<random>.trycloudflare.com`) | Yes (`https://<name>.onrender.com`) |
| Code changes needed | None | None (uses `render.yaml`) |
| Database | Stays on your laptop (`data/app.db`), data is kept | Free plan: **reset on every restart/redeploy** |
| Uploaded documents | Kept on your laptop | Free plan: lost on restart |
| Cost / account | Free, no account needed for a quick tunnel | Free account on render.com, GitHub login |
| Works when laptop is off | No | Yes (free plan sleeps after ~15 min idle; first visit takes ~1 min) |
| Link stays the same | No – new link each time you start the tunnel | Yes |

**Why not Cloudflare Workers/Pages directly?** Workers do not run this Express + SQLite + file-upload server as-is; it would need a rewrite to D1 (database) and R2 (files). A Cloudflare **Tunnel** gives a Cloudflare-served public HTTPS link to the same app with no changes.

**No extra database setup is needed in either option.** The app creates its SQLite database and tables automatically on start, loads the 28 sample pathways, and creates the Owner/Reviewer accounts from the `SEED_*` settings.

---

## Option A – Cloudflare Tunnel (recommended for the demo)

Prerequisite: `cloudflared` installed (check with `cloudflared --version`; install with `winget install --id Cloudflare.cloudflared` if missing).

1. In `.env`, set `COOKIE_SECURE=1` (the public link is HTTPS). Local `http://localhost:3000` still works in Chrome/Edge.
2. Terminal 1 – start the app (also creates accounts from `.env`):
   ```powershell
   npm start
   ```
3. Terminal 2 – open the tunnel:
   ```powershell
   npm run tunnel
   ```
4. Copy the `https://….trycloudflare.com` link printed in terminal 2. That is your live URL. Open it on your phone to confirm.
5. Keep **both terminals open and the laptop awake** during the demo. Closing either stops the site.
6. After the demo press `Ctrl+C` in both terminals. The link stops working.

Notes
- Each `npm run tunnel` gives a **new** link. Start it shortly before the demo and share that link.
- Anyone with the link can open the site and sign up while it runs. Use synthetic data only, and stop the tunnel after the demo.
- A permanent fixed name (e.g. `demo.yourdomain.com`) needs a free Cloudflare account and a domain you own (`cloudflared tunnel login`, `cloudflared tunnel create`, DNS route). Not needed for the course.

---

## Option B – Render (always-on link)

1. Make sure the latest code is on GitHub (`git push`).
2. Sign in at https://render.com with GitHub.
3. **New → Blueprint** → choose the repository `migration-assessment-platform`. Render reads `render.yaml`.
4. When asked, enter values for `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD`, `SEED_REVIEWER_EMAIL`, `SEED_REVIEWER_PASSWORD` (passwords ≥ 8 characters). Do not reuse real passwords.
5. Click **Apply**. The first build takes a few minutes. The URL is shown at the top of the service page.
6. Test: open `/login`, log in as the owner.

Limitations of the free plan
- Database and uploads reset on every restart/redeploy (accounts and sample rules come back automatically, customer data does not).
- The service sleeps after inactivity; the first request wakes it in about a minute. Open the link a few minutes before the demo.
- For permanent data you need a paid persistent disk (mount it and set `DB_PATH=/var/data/app.db`, `UPLOAD_DIR=/var/data/uploads`).

---

## Option C – Vercel (always-on, no credit card)

Uses `api/index.js` and `vercel.json` from the repo.

1. Sign in at https://vercel.com with GitHub (Hobby plan, free).
2. **Add New… → Project** → import `migration-assessment-platform`. Framework preset: **Other**. Leave build settings empty.
3. Under **Environment Variables** add `SEED_OWNER_EMAIL`, `SEED_OWNER_PASSWORD`, `SEED_REVIEWER_EMAIL`, `SEED_REVIEWER_PASSWORD` (passwords ≥ 8 characters).
4. Click **Deploy**. The URL (`https://<project>.vercel.app`) is shown when it finishes.

Limitations: Vercel runs the app as a serverless function and only `/tmp` is writable, so the database, sessions and uploads are **temporary**. When the function restarts (after some idle time, on redeploy, or occasionally under load) customer data is lost and users must log in again. Staff accounts and sample rules are re-created automatically. Fine for a demo; not for real customers.

---

## Live demo checklist
- [ ] `npm test` passes (56/56) on the machine you demo from
- [ ] App started with `npm start`; owner and reviewer can log in
- [ ] Public link opens on a phone (mobile data, not the same Wi-Fi)
- [ ] 2–3 dummy PDFs ready for upload (no real passports/CNICs)
- [ ] Two browser windows ready (normal + private) for customer and staff
- [ ] Tunnel stopped after the demo (Option A)
