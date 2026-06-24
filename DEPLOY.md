# GitPad Deployment Guide — gitpad.online

Target topology:

```
gitpad.online       → Vercel        (React frontend)
api.gitpad.online   → Railway       (FastAPI backend)
                      MongoDB Atlas (M0 free tier)
```

---

## 1 · MongoDB Atlas (free, 5 minutes)

1. https://cloud.mongodb.com → Sign up
2. Create a free **M0** cluster (any region close to Railway region)
3. Database Access → Add user · username `gitpad` · generate strong password
4. Network Access → Add IP → **Allow access from anywhere** (`0.0.0.0/0`)
   - Required because Railway IPs are dynamic
5. Connect → Drivers → Python → copy the connection string, eg:
   `mongodb+srv://gitpad:<password>@cluster0.xxx.mongodb.net/?retryWrites=true&w=majority`
6. Save this — you will paste it into Railway as `MONGO_URL`

---

## 2 · Backend → Railway

1. https://railway.app → Sign in with GitHub
2. New Project → Deploy from GitHub repo → pick `GitPad-dev/gitpad`
3. Settings → **Root Directory** = `backend`
4. Variables:
   - `MONGO_URL` = (Atlas string from step 1)
   - `DB_NAME` = `gitpad`
   - `CORS_ORIGINS` = `https://gitpad.online,https://www.gitpad.online`
5. Deploy. First build runs `nixpacks.toml`, installs `requirements-prod.txt`.
6. Settings → Networking → **Generate Domain** (gives you `xyz.up.railway.app`)
7. Verify: `curl https://xyz.up.railway.app/api/` → should return GitPad JSON.
8. Settings → Networking → **Custom Domain** → `api.gitpad.online`
   - Railway shows a CNAME target like `xyz.up.railway.app`. Note it.

---

## 3 · Frontend → Vercel

1. https://vercel.com/new → Import `GitPad-dev/gitpad`
2. **Root Directory** = leave blank (root). `vercel.json` handles the build.
   - Or override: Root Directory = `frontend`, then delete `vercel.json` from
     repo. Either path works, but the committed `vercel.json` already does it.
3. Environment Variables:
   - `REACT_APP_BACKEND_URL` = `https://api.gitpad.online`
4. Deploy. Vercel runs `cd frontend && yarn install && yarn build`.
5. Project Settings → Domains → Add `gitpad.online` and `www.gitpad.online`
6. Vercel will tell you to set DNS (see step 4 below).

---

## 4 · DNS at Spaceship

Open Spaceship → Manage `gitpad.online` → Advanced DNS. Replace defaults with:

| Type  | Host  | Value                                      | TTL |
|-------|-------|--------------------------------------------|-----|
| A     | @     | `76.76.21.21`                              | Auto |
| CNAME | www   | `cname.vercel-dns.com.`                    | Auto |
| CNAME | api   | `<your-railway-domain>.up.railway.app.`    | Auto |

Vercel may instead show you a different A record value during onboarding —
**always trust what Vercel's UI tells you to set**, the values above are the
current defaults but they update.

After DNS propagates (few minutes to ~1 hour):

- `https://gitpad.online` → frontend
- `https://api.gitpad.online/api/` → backend JSON
- Vercel auto-issues SSL on both
- Railway auto-issues SSL on `api.gitpad.online`

---

## 5 · Smoke test

```bash
curl https://api.gitpad.online/api/
curl "https://api.gitpad.online/api/network/overview" | jq '.nodes_online'
curl "https://api.gitpad.online/api/network/pulse?limit=3" | jq '.count'
```

Open `https://gitpad.online` and confirm:
- Hero loads
- Network status pill shows `3/3 nodes online`
- Pulse, Trending, DID Explorer sections populate

---

## Troubleshooting

- **CORS error in browser** — backend `CORS_ORIGINS` is missing the domain.
  Add it in Railway Variables, redeploy.
- **`MONGO_URL` not set** — Railway crashes at import. Set the var in Variables.
- **Vercel build fails on `dotenv`** — only used in `craco.config.js`, already
  in devDependencies, no action needed.
- **`api.gitpad.online` SSL pending** — Railway SSL takes 1-3 min after the
  CNAME resolves. Refresh the Domains page.
