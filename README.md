# Vaultly — Premium Expense Tracker (Multi-User SaaS)

Vaultly is a complete personal finance web app that **anyone can sign up for**.
Each user gets their own account and their own private data: dashboard with
charts, transactions, categories, budgets with warnings, analytics & reports,
recurring payments, savings goals, search, notifications, dark/light theme,
and a mobile app-like layout with a bottom tab bar.

**Tech:** Node.js + Express, PostgreSQL in production (free Neon database),
SQLite automatically when running locally, bcrypt password hashing, JWT login
in a secure httpOnly cookie. The frontend is plain HTML/CSS/JS — no build step.

**How the database is chosen:** if the `DATABASE_URL` environment variable is
set, the app uses PostgreSQL. If it is not set, the app uses a local SQLite
file. Tables are created automatically on first start in both cases.

---

## 1. Run it on your own computer

You need [Node.js 18 or newer](https://nodejs.org).

```bash
cd vaultly-saas
npm install
npm start
```

Open **http://localhost:3000** and create your account. No database setup is
needed locally — a SQLite file is created automatically in `data/`.

Optional: copy `.env.example` to `.env` and change `JWT_SECRET` to a long
random text, and `PORT` if you want a different port.

---

## 2. Put it on the internet for FREE (so others can register)

This takes about 10 minutes and uses two free services. **No credit card is
needed for either of them.**

- **Neon** — free PostgreSQL database. This is where user accounts and data
  live, safely, even when the hosting restarts.
- **Vercel** — free hosting that runs the app and gives you a public link
  like `https://vaultly.vercel.app`.

> Why a separate database? Free hosts wipe their local disk on every restart,
> so a database file stored on the host would be lost. Neon keeps the data
> outside the host, so nothing is ever lost.

### Step 1 — Create the free database on Neon

1. Go to [neon.tech](https://neon.tech) and click **Sign up** (you can sign
   in with GitHub or Google).
2. Click **Create project**. Give it a name like `vaultly`, leave the other
   options as they are, and click **Create project**.
3. Neon shows a **Connection string** that looks like
   `postgresql://user:password@ep-xxxx.neon.tech/neondb?sslmode=require`.
   Click the **Copy** button next to it and keep it somewhere safe (for
   example in your Notes app) — you will paste it in Step 3. (If you lose
   it: open your project, click **Connect**, and copy the connection string
   again.)
4. **Never share this connection string with anyone and never upload it to
   GitHub** — anyone who has it can read your whole database. It only goes
   into Vercel's Environment Variables in Step 3.

### Step 2 — Put the code on GitHub

1. Create a free account at [github.com](https://github.com) if you don't
   have one.
2. Click **New repository**, name it `vaultly`, and click
   **Create repository**.
3. Upload all the files of this project to the repository (on the repository
   page: **Add file → Upload files**, drag the files in, then
   **Commit changes**). Make sure the `api` folder, the `public` folder and
   `vercel.json` are included — Vercel needs them. Do **not** upload
   `node_modules`, the `data` folder, or a `.env` file if you made one.

### Step 3 — Deploy on Vercel (free, no credit card)

1. Go to [vercel.com](https://vercel.com) and click **Sign Up**. Choose
   **Continue with GitHub** and click **Authorize Vercel** — this connects
   Vercel to the GitHub account from Step 2. (The free "Hobby" plan needs
   no credit card.)
2. On the Vercel dashboard, click **Add New...** (top right) → **Project**.
3. Under **Import Git Repository**, find your `vaultly` repository and click
   **Import**. (If it is not listed, click **Adjust GitHub App Permissions**
   and give Vercel access to the `vaultly` repository.)
4. On the **New Project** page:
   - **Project Name:** `vaultly` (this becomes part of your link)
   - **Framework Preset:** **Other**
   - Leave **Root Directory**, **Build Command** and **Output Directory**
     exactly as they are — the included `vercel.json` already tells Vercel
     how to run the app.
5. Open the **Environment Variables** section and add these three, one by
   one (type the **Name**, paste/type the **Value**, click **Add**):
   - `DATABASE_URL` = the Neon connection string you copied in Step 1
   - `JWT_SECRET` = a long random secret you make up (30+ characters of
     letters and numbers)
   - `NODE_ENV` = `production`
   - `ADMIN_EMAIL` = your own email address (the one you will register
     with). This account gets the **Admin Panel** inside the app: total
     users, new signups and the full user list. If you skip it, nobody
     is an admin and the panel stays hidden for everyone.
6. Click **Deploy** and wait a minute or two. When Vercel says
   **Congratulations**, click **Continue to Dashboard**, then click the
   **Visit** button (or the link under **Domains**). Your public link looks
   like `https://vaultly.vercel.app`.
7. **Share that link with anyone** — they open it, click "Create an account",
   and start using their own private Vaultly. Their data is stored in your
   Neon database and survives restarts and redeploys.

Notes:

- Vercel runs the app as a serverless function. After a quiet period the
  first visit can take a few extra seconds ("cold start") while it wakes
  up and reconnects to Neon. Data is not affected.
- Neon's free plan is plenty for a personal launch (0.5 GB storage).
- If you change an environment variable later, redeploy so it takes effect:
  **Deployments → ⋯ menu on the latest deployment → Redeploy**.
- To check the app is running, open `https://your-link.vercel.app/api/health`
  — it should say `{"ok":true,"app":"vaultly","database":"postgres"}`. If it
  says `"database":"sqlite"`, the `DATABASE_URL` variable is missing — add
  it and redeploy.

### Step 4: Turn on "Forgot password" emails for every user (Brevo, free)

The login page has a **Forgot password?** link. For the reset email to
reach **every** user for free, without buying or verifying a domain,
connect the free email service **Brevo**. Brevo lets you send from your
own verified email address to anyone.

1. Go to [brevo.com](https://www.brevo.com) and sign up for the free
   plan (no credit card). Confirm your account email if Brevo asks.
2. Verify your sender address: in Brevo open **Settings** (your name or
   the gear icon), then **Senders, Domains & Dedicated IPs** (in some
   layouts just **Senders**), click **Add a sender**, enter a name like
   `Vaultly` and **your own email address** (for example your Gmail),
   and save. Brevo sends a verification email to that inbox: open it
   and click the confirmation link. The sender must show as verified.
3. Create an API key: in Brevo open **SMTP & API** (under Settings in
   some layouts), go to the **API Keys** tab, click **Generate a new
   API key**, name it `vaultly`, and copy the key (it starts with
   `xkeysib-`). You only see it once, and never paste it into chat.
4. In Vercel, open your project, then **Settings**, then **Environment
   Variables**, and add:
   - `BREVO_API_KEY` = the key you just copied
   - `EMAIL_FROM` = your verified sender email from step 2, exactly as
     verified (for example `you@gmail.com`)
   - `APP_URL` = your public link, for example
     `https://vaultly-alpha-eosin.vercel.app` (no slash at the end)
5. Redeploy so the new variables take effect: **Deployments**, then the
   **...** menu on the latest deployment, then **Redeploy**.
6. Test it with a **different** email than your own: register a test
   account with another email address, log out, click **Forgot
   password?**, enter that email, and check that inbox (and its spam
   folder) for "Reset your Vaultly password".

Important limits, honestly:

- Brevo's free plan has a daily sending allowance. It is normally
  plenty for password resets on a personal launch; check Brevo's
  pricing page for the current number before you rely on it.
- Because the email comes from a personal address instead of your own
  domain, some inboxes may put it in spam at first. Ask users to check
  spam, and marking it "not spam" helps future emails.
- If neither `BREVO_API_KEY` nor `RESEND_API_KEY` is set, no email is
  sent. Instead the reset link is written to the server logs: in Vercel
  open your project, then **Logs**, and search for
  `PASSWORD RESET LINK`. You can copy that link and send it to the user
  yourself as an interim. The same log fallback happens if sending
  fails. Treat log links like passwords: anyone with the link can reset
  that account within 1 hour.
- Resend is still supported as an alternative (`RESEND_API_KEY`), and
  Brevo is used first if both keys are set. But until you verify your
  own domain in Resend, Resend only delivers to your own Resend account
  email, so real users will not receive reset emails through Resend.
  That is why Brevo is the recommended setup above.

How the reset flow protects accounts: the emailed link contains a random
token, only its SHA-256 hash is stored in the database, it expires after
1 hour, it works exactly once, asking for a new link cancels older ones,
and resetting the password logs the account out on every device. The
"Forgot password?" form always shows the same message whether or not the
email has an account, so it cannot be used to discover registered emails.

### Alternative: Render (or any Node host)

The same code also runs as a normal long-running server. On
[render.com](https://render.com): **New +** → **Web Service** → connect the
`vaultly` repository → **Build Command:** `npm install`,
**Start Command:** `npm start`, **Instance Type:** **Free** → add the same
three environment variables (`DATABASE_URL`, `JWT_SECRET`, `NODE_ENV`) →
**Create Web Service**. Note that Render may ask for a credit card even on
the free plan, and its free apps sleep after about 15 minutes without
visitors (first visit can take up to a minute to wake). Supabase's free
PostgreSQL also works as the database — copy its connection string
(**Project Settings → Database → Connection string**) into `DATABASE_URL`.

---

## 3. Features

- **Accounts:** register / login / logout (with a Yes/No confirmation),
  hashed passwords, private data per user. Clicking your profile opens a
  profile window where you can change your password; changing it logs out
  all your other devices.
- **Forgot password:** the login page links to a reset form that emails a
  one-time reset link (expires in 1 hour, stored only as a hash, resetting
  logs out every device). Email is sent through Brevo when
  `BREVO_API_KEY` is set (free, reaches every user, no domain needed),
  otherwise through Resend when `RESEND_API_KEY` is set; see Step 4
  above for the exact setup and the no-email interim (link in the
  server logs).
- **Admin Panel:** the account whose email is set in the `ADMIN_EMAIL`
  environment variable sees an Admin Panel with total users, new signups
  (today / 7 days / 30 days), platform totals and a searchable user list.
  Nobody else can open it: the API checks admin status on the server and
  returns 403 for regular users. To enable it on Vercel: Project ->
  Settings -> Environment Variables -> add `ADMIN_EMAIL` with your email,
  then redeploy (Deployments -> latest deployment -> Redeploy), then log
  in with that email.
- **Dashboard:** balance, income, expenses, savings, savings rate, budget
  remaining (with last-month comparison), income-vs-expenses bars, expense
  donut, daily spending trend, monthly cash flow, recent transactions
- **Transactions:** add / edit / delete / view, search, filters (date,
  category, type, payment method), sorting, CSV export
- **Categories:** 12 expense + 4 income categories ready-made, custom
  categories with color + icon
- **Budgets:** overall and per-category monthly limits, progress bars,
  80% warning, over-budget alert
- **Analytics:** weekly / monthly / yearly / custom ranges, category analysis,
  average daily spending, savings rate, CSV export, PDF via print
- **Recurring payments:** daily / weekly / monthly / yearly, auto-post when due
- **Savings goals:** targets, deadlines, add funds, progress cards
- **Search & notifications:** global search; budget, recurring and goal alerts
- **Settings:** profile name, currency (PKR default, USD/EUR/GBP + more),
  date format, light/dark theme, notification toggles
- **Mobile:** bottom tab bar with center add button; add to home screen from
  the browser menu to use it like an app

## 4. Project structure

```
vaultly-saas/
├── server.js        # Express API + auth (all routes); `npm start` locally/Render
├── api/index.js     # Vercel serverless entry point (exports the Express app)
├── vercel.json      # Vercel routing: public/ served by CDN, /api/* -> api/index.js
├── db.js            # Database adapter: PostgreSQL if DATABASE_URL is set,
│                    # otherwise local SQLite; schema auto-created on start
├── package.json
├── .env.example     # PORT, JWT_SECRET, DATABASE_URL, DB_PATH, ADMIN_EMAIL,
│                    # RESEND_API_KEY, EMAIL_FROM, APP_URL
├── public/
│   ├── index.html   # app shell
│   ├── style.css    # design system (light/dark, responsive)
│   └── app.js       # single-page app (all screens + SVG charts)
└── data/            # SQLite database file (local runs only, auto-created)
```

## 5. Security notes

- Passwords are hashed with bcrypt — never stored in plain text.
- Login uses an httpOnly cookie, so page scripts cannot steal the token.
- Every database query filters by the logged-in `user_id`; users cannot see
  or modify each other's records.
- Always set a strong `JWT_SECRET` and `NODE_ENV=production` when hosting.
- Admin access comes only from the `ADMIN_EMAIL` environment variable,
  checked on the server for every admin request. There is no admin
  password in the code or database, and the admin user list never
  includes password hashes.
- Password reset tokens are random, stored only as SHA-256 hashes, expire
  after 1 hour, work once, and are rate-limited per email and per IP.
  Keep your `RESEND_API_KEY` secret like any other credential.
- Keep your `DATABASE_URL` secret — anyone who has it can read the database.
  Never commit it to GitHub; only paste it into Vercel's (or Render's)
  Environment Variables.
