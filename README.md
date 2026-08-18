# AI Content Team OS — deploy guide

A solo-creator content pipeline (Research → Hook → Script → Design → Schedule →
Publish → Analyze) built with React + Claude. This version is wired up for a
real deployment: your Anthropic key stays server-side, and your content is
saved to a free Upstash Redis database instead of browser-only storage.

## What you need (all free tiers)

- A [GitHub](https://github.com) account
- A [Vercel](https://vercel.com) account (sign in with GitHub)
- An [Upstash](https://upstash.com) account
- An [Anthropic API key](https://console.anthropic.com/settings/keys) — note:
  this is billed separately from any Claude.ai subscription, pay-as-you-go

---

## 1. Create your Upstash Redis database

1. Go to [upstash.com](https://upstash.com) → sign up → **Create Database**.
2. Name it anything (e.g. `content-team-os`), pick the region closest to
   where you'll deploy (Vercel's default is US East, `iad1`, if unsure).
3. Once created, open the database and go to the **REST API** section.
4. Copy the `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` values —
   you'll paste these into Vercel in step 4.

Free tier covers 10,000 commands/day and 256MB — this app uses maybe a
few dozen commands a day, so you won't get close.

## 2. Get an Anthropic API key

1. Go to [console.anthropic.com](https://console.anthropic.com) → **Settings
   → API Keys** → **Create Key**.
2. Copy it — you won't be able to see it again after leaving the page.
3. Add a few dollars of credit under **Billing** (this app's calls are small,
   a few cents will last a long time in testing).

## 3. Push this project to GitHub

```bash
cd ai-content-team-os
git init
git add .
git commit -m "Initial commit"
```

Create a new empty repo on GitHub, then:

```bash
git remote add origin https://github.com/<your-username>/<repo-name>.git
git branch -M main
git push -u origin main
```

## 4. Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new), import the GitHub repo
   you just pushed.
2. Vercel auto-detects Vite — leave the build settings as default.
3. Before clicking Deploy, open **Environment Variables** and add all four:

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | from step 2 |
   | `UPSTASH_REDIS_REST_URL` | from step 1 |
   | `UPSTASH_REDIS_REST_TOKEN` | from step 1 |

4. Click **Deploy**. In about a minute you'll get a live URL like
   `ai-content-team-os.vercel.app` — open it and the app should load, and
   Research/Hook/Script/Design should all actually call Claude now.

## 5. Connect your own domain (optional)

1. In your Vercel project, go to **Settings → Domains** → add your domain
   (e.g. `mycontentstudio.com`).
2. Vercel shows you one or two DNS records to add.
3. Go to wherever you bought the domain (Namecheap, Google Domains, etc.),
   find its DNS settings, and add those records exactly as shown.
4. Wait 10 minutes to a few hours for DNS to propagate. Vercel issues HTTPS
   automatically once it verifies the domain.

Don't have a domain yet? You can buy one directly from Vercel's Domains tab,
or from Namecheap/Porkbun (cheap, no-frills registrars).

---

## Local development

```bash
npm install
npm install -g vercel        # only needed once
cp .env.example .env.local   # then fill in your real keys
vercel dev
```

`vercel dev` runs both the Vite frontend and the `/api` serverless functions
together locally, matching production. Plain `npm run dev` will run the
frontend only — the AI/storage calls will fail since there's no server
for `/api/*` in that mode.

## How data is stored

Everything (ideas, hooks, scripts, captions, design briefs, schedule,
metrics) is saved as one JSON blob under a single Redis key,
`content-items`. There's no login, so this is a single-user tool by
design — anyone who has your URL and hits `/api/storage` reads/writes the
same data. That's the right tradeoff for a personal tool; if you ever want
multiple people using it, you'd add auth and key the storage per user.

## Notes

- `max_tokens` is capped at 1000 in `api/generate.js` to keep costs low and
  match how the prompts were written (short-form scripts/captions). Raise
  it in that file if you want longer YouTube scripts.
- The model in `api/generate.js` is `claude-sonnet-5`. Swap it for a
  different model string if you want faster/cheaper (`claude-haiku-4-5`) or
  more capable (`claude-opus-4-8`) generations.
