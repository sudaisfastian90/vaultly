'use strict';
/**
 * Vaultly SaaS - multi-user premium expense tracker.
 * Node + Express. JWT auth in httpOnly cookie.
 * EVERY query is scoped by user_id so users can never see each other's data.
 *
 * Database (see db.js):
 *   DATABASE_URL set     -> PostgreSQL (production: Neon/Supabase free tier,
 *                           data survives restarts on free hosts)
 *   DATABASE_URL not set -> SQLite file (zero-setup local development)
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ---------- config ----------
try { // tiny .env loader (no dependency needed)
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split('\n')) {
      const m = line.match(/^\s*([\w.]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch (_) {}
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-in-production';
if (!process.env.JWT_SECRET) console.warn('[vaultly] WARNING: JWT_SECRET not set - using dev secret. Set it in production!');
// Admin accounts are decided ONLY by the ADMIN_EMAIL environment variable
// (one email, or several separated by commas). If it is not set, nobody is
// an admin: the admin API fails closed with 403 for every account.
const ADMIN_EMAILS = new Set(String(process.env.ADMIN_EMAIL || '')
  .split(',').map(e => e.trim().toLowerCase()).filter(Boolean));
const isAdmin = email => ADMIN_EMAILS.has(String(email || '').trim().toLowerCase());

const db = require('./db');

const DEFAULT_CATEGORIES = [
  ['Food & Dining', 'expense', '#f59e0b', 'utensils'], ['Shopping', 'expense', '#ec4899', 'bag'],
  ['Transportation', 'expense', '#3b82f6', 'car'], ['Housing & Rent', 'expense', '#8b5cf6', 'home'],
  ['Bills & Utilities', 'expense', '#06b6d4', 'bolt'], ['Entertainment', 'expense', '#f43f5e', 'film'],
  ['Health', 'expense', '#10b981', 'heart'], ['Education', 'expense', '#6366f1', 'book'],
  ['Travel', 'expense', '#14b8a6', 'plane'], ['Subscriptions', 'expense', '#a855f7', 'repeat'],
  ['Personal Care', 'expense', '#fb7185', 'sparkles'], ['Other', 'expense', '#64748b', 'tag'],
  ['Salary', 'income', '#10b981', 'briefcase'], ['Business', 'income', '#0ea5e9', 'chart'],
  ['Freelance', 'income', '#84cc16', 'laptop'], ['Other Income', 'income', '#22c55e', 'coins'],
];
async function seedUser(userId) {
  await db.tx(async () => {
    for (const c of DEFAULT_CATEGORIES)
      await db.run('INSERT INTO categories (user_id,name,type,color,icon,is_default) VALUES (?,?,?,?,?,1)', [userId, ...c]);
    await db.run('INSERT OR IGNORE INTO settings (user_id) VALUES (?)', [userId]);
  });
}

// ---------- helpers ----------
const app = express();
app.set('trust proxy', 1); // behind Vercel/Render HTTPS proxy
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Express 4 does not catch async errors; wrap every async handler.
const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const today = () => new Date().toISOString().slice(0, 10);
const monthOf = d => d.slice(0, 7);
function addPeriod(dateStr, freq) {
  const d = new Date(dateStr + 'T00:00:00Z');
  if (freq === 'daily') d.setUTCDate(d.getUTCDate() + 1);
  else if (freq === 'weekly') d.setUTCDate(d.getUTCDate() + 7);
  else if (freq === 'monthly') d.setUTCMonth(d.getUTCMonth() + 1);
  else if (freq === 'yearly') d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const isMonth = s => typeof s === 'string' && /^\d{4}-\d{2}$/.test(s);
const round2 = n => Math.round((Number(n) || 0) * 100) / 100;
// Route ids must be integers; anything else simply does not exist (404),
// which also keeps PostgreSQL from erroring on a non-numeric id parameter.
const idParam = req => {
  const n = Number(req.params.id);
  return Number.isInteger(n) && n > 0 ? n : -1;
};

function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
function setAuthCookie(res, userId, tokenVersion = 0) {
  const token = jwt.sign({ sub: userId, tv: tokenVersion || 0 }, JWT_SECRET, { expiresIn: '30d' });
  res.setHeader('Set-Cookie',
    `vaultly_token=${token}; HttpOnly; Path=/; Max-Age=${30 * 24 * 3600}; SameSite=Lax` +
    (process.env.NODE_ENV === 'production' ? '; Secure' : ''));
}
const requireAuth = h(async (req, res, next) => {
  let payload;
  try {
    const token = parseCookies(req).vaultly_token;
    if (!token) return res.status(401).json({ error: 'Please log in first.' });
    payload = jwt.verify(token, JWT_SECRET);
  } catch (_) { return res.status(401).json({ error: 'Session expired. Please log in again.' }); }
  const user = await db.get('SELECT id,name,email,created_at,token_version FROM users WHERE id=?', [payload.sub]);
  if (!user) return res.status(401).json({ error: 'Session expired. Please log in again.' });
  // Changing the password bumps token_version, which instantly invalidates
  // every session token issued before the change (other devices included).
  // Tokens issued before this feature existed have no tv and count as 0.
  if ((payload.tv || 0) !== (user.token_version || 0))
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  req.user = user;
  next();
});
const requireAdmin = (req, res, next) => {
  if (!isAdmin(req.user && req.user.email))
    return res.status(403).json({ error: 'Admin access only.' });
  next();
};
const publicUser = u => ({ id: u.id, name: u.name, email: u.email, created_at: u.created_at, is_admin: isAdmin(u.email) });
async function getSettings(userId) {
  let s = await db.get('SELECT * FROM settings WHERE user_id=?', [userId]);
  if (!s) {
    await db.run('INSERT INTO settings (user_id) VALUES (?)', [userId]);
    s = await db.get('SELECT * FROM settings WHERE user_id=?', [userId]);
  }
  return s;
}

/** Auto-post due recurring transactions for a user (called on dashboard load). */
async function runDueRecurring(userId) {
  const due = await db.all('SELECT * FROM recurring WHERE user_id=? AND active=1 AND next_date<=?', [userId, today()]);
  let posted = 0;
  await db.tx(async () => {
    for (const r of due) {
      let next = r.next_date, guard = 0;
      while (next <= today() && guard++ < 366) {
        await db.run(`INSERT INTO transactions (user_id,title,amount,type,category_id,date,payment_method,description)
                      VALUES (?,?,?,?,?,?,?,?)`,
          [userId, r.title, r.amount, r.type, r.category_id, next, r.payment_method, 'Recurring payment']);
        posted++;
        next = addPeriod(next, r.frequency);
      }
      await db.run('UPDATE recurring SET next_date=? WHERE id=? AND user_id=?', [next, r.id, userId]);
    }
  });
  return posted;
}

// ---------- auth ----------
app.post('/api/auth/register', h(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Please enter your name.' });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim()))
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (!password || String(password).length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const cleanEmail = String(email).trim().toLowerCase();
  if (await db.get('SELECT id FROM users WHERE email=?', [cleanEmail]))
    return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
  const hash = bcrypt.hashSync(String(password), 10);
  let userId;
  try {
    userId = await db.insert('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)',
      [String(name).trim(), cleanEmail, hash]);
  } catch (err) {
    // Unique-email race between the check above and the insert.
    if (err.code === '23505' || /UNIQUE/i.test(err.message || ''))
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    throw err;
  }
  await seedUser(userId);
  const user = await db.get('SELECT * FROM users WHERE id=?', [userId]);
  setAuthCookie(res, user.id, user.token_version);
  res.status(201).json({ user: publicUser(user), settings: await getSettings(user.id) });
}));

app.post('/api/auth/login', h(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Please enter your email and password.' });
  const user = await db.get('SELECT * FROM users WHERE email=?', [String(email).trim().toLowerCase()]);
  // Same message either way - never reveal whether the email exists.
  if (!user || !bcrypt.compareSync(String(password), user.password_hash))
    return res.status(401).json({ error: 'Invalid email or password.' });
  setAuthCookie(res, user.id, user.token_version);
  res.json({ user: publicUser(user), settings: await getSettings(user.id) });
}));

app.post('/api/auth/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'vaultly_token=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax' +
    (process.env.NODE_ENV === 'production' ? '; Secure' : ''));
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, h(async (req, res) => {
  res.json({ user: publicUser(req.user), settings: await getSettings(req.user.id) });
}));

app.post('/api/auth/change-password', requireAuth, h(async (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password) return res.status(400).json({ error: 'Please enter your current password.' });
  if (!new_password || String(new_password).length < 6)
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  if (String(new_password) === String(current_password))
    return res.status(400).json({ error: 'New password must be different from your current password.' });
  const user = await db.get('SELECT * FROM users WHERE id=?', [req.user.id]);
  if (!user || !bcrypt.compareSync(String(current_password), user.password_hash))
    return res.status(401).json({ error: 'Current password is incorrect.' });
  const hash = bcrypt.hashSync(String(new_password), 10);
  await db.run('UPDATE users SET password_hash=?, token_version=COALESCE(token_version,0)+1 WHERE id=?',
    [hash, req.user.id]);
  const updated = await db.get('SELECT * FROM users WHERE id=?', [req.user.id]);
  // Re-issue this session's cookie with the new token version so the user
  // stays logged in here, while every other session is invalidated.
  setAuthCookie(res, updated.id, updated.token_version);
  res.json({ ok: true, user: publicUser(updated) });
}));

// ---------- forgot / reset password ----------
// The reset token itself is never stored: only its SHA-256 hash goes in the
// password_resets table, so a database leak does not hand out working
// reset links. Tokens expire after 1 hour and work exactly once.
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const hashResetToken = token => crypto.createHash('sha256').update(String(token)).digest('hex');

// Best-effort in-memory rate limit for reset requests: at most 3 per email
// and 10 per IP in any 15 minutes. On serverless each warm instance keeps
// its own counters, so this slows abuse down rather than stopping it
// completely; that is acceptable for a personal launch.
const resetAttempts = new Map();
function resetRateLimited(email, ip) {
  const now = Date.now(), windowMs = 15 * 60 * 1000;
  const check = (key, max) => {
    const hits = (resetAttempts.get(key) || []).filter(t => now - t < windowMs);
    hits.push(now);
    resetAttempts.set(key, hits);
    return hits.length > max;
  };
  const emailLimited = check('email:' + email, 3);
  const ipLimited = check('ip:' + ip, 10);
  if (resetAttempts.size > 5000) { // keep the map from growing forever
    for (const [key, hits] of resetAttempts)
      if (!hits.some(t => now - t < windowMs)) resetAttempts.delete(key);
  }
  return emailLimited || ipLimited;
}

function resetEmailHtml(name, link) {
  const safeName = String(name || 'there').replace(/[<>&"]/g, '');
  return `<!DOCTYPE html>
<html><body style="margin:0;padding:32px 16px;background:#f4f6fa;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#0b1530">
  <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e3e9f2;border-radius:20px;padding:36px 32px">
    <div style="font-size:22px;font-weight:800;letter-spacing:-.02em;margin-bottom:24px">
      <span style="display:inline-block;background:#10b981;color:#ffffff;border-radius:8px;padding:4px 11px;margin-right:8px">V</span>Vaultly
    </div>
    <h1 style="font-size:22px;margin:0 0 12px">Reset your password</h1>
    <p style="color:#33415e;line-height:1.6;margin:0 0 16px">Hi ${safeName}, we received a request to reset the password for your Vaultly account. Click the button below to choose a new password.</p>
    <p style="margin:24px 0"><a href="${link}" style="display:inline-block;background:#0da678;color:#ffffff;text-decoration:none;font-weight:700;padding:13px 26px;border-radius:12px">Reset password</a></p>
    <p style="color:#64748b;font-size:14px;line-height:1.6;margin:0 0 8px">This link expires in 1 hour and can be used only once. If you did not ask for this, you can safely ignore this email. Your password will not change.</p>
    <p style="color:#94a3b8;font-size:13px;line-height:1.6;margin:16px 0 0;word-break:break-all">Button not working? Copy this link into your browser:<br>${link}</p>
  </div>
</body></html>`;
}

// EMAIL_FROM may be "Vaultly <addr@example.com>" or a bare address.
// Brevo needs the bare verified sender address plus a display name.
function parseEmailFrom(value) {
  const raw = String(value || '').trim();
  const match = raw.match(/^(.*?)\s*<\s*([^<>\s]+@[^<>\s]+)\s*>$/);
  if (match) return { name: match[1].replace(/^"|"$/g, '').trim() || 'Vaultly', email: match[2] };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return { name: 'Vaultly', email: raw };
  return { name: 'Vaultly', email: '' };
}

async function sendResetEmail(user, link) {
  const subject = 'Reset your Vaultly password';
  const html = resetEmailHtml(user.name, link);
  const text = `Hi ${user.name || 'there'},\n\nWe received a request to reset the password for your Vaultly account.\nOpen this link to choose a new password (it expires in 1 hour and works only once):\n\n${link}\n\nIf you did not ask for this, you can safely ignore this email. Your password will not change.\n\nVaultly`;
  // Provider priority: Brevo first (its free plan can email any user from a
  // verified sender address, no domain needed), then Resend, then the log
  // fallback below. See README Step 4 for setup.
  const brevoKey = process.env.BREVO_API_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  if (!brevoKey && !resendKey) {
    // No email service configured yet. Do not fail the request: log the
    // link with a clear marker so the owner can find it in the hosting
    // logs (Vercel: Project -> Logs) and pass it to the user as an
    // interim. Set BREVO_API_KEY to send real emails (see README).
    console.log(`[vaultly] PASSWORD RESET LINK (email not configured) for ${user.email}: ${link}`);
    return;
  }
  try {
    let res;
    if (brevoKey) {
      const sender = parseEmailFrom(process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_FROM);
      if (!sender.email) {
        console.error('[vaultly] Password reset email failed: EMAIL_FROM must be the verified Brevo sender address (see README).');
        console.log(`[vaultly] PASSWORD RESET LINK (email send failed) for ${user.email}: ${link}`);
        return;
      }
      res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': brevoKey, 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          sender: { email: sender.email, name: sender.name },
          to: [{ email: user.email }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
    } else {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'Vaultly <onboarding@resend.dev>',
          to: [user.email],
          subject,
          html,
          text,
        }),
      });
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error(`[vaultly] Password reset email failed (${res.status}): ${detail.slice(0, 300)}`);
      console.log(`[vaultly] PASSWORD RESET LINK (email send failed) for ${user.email}: ${link}`);
    }
  } catch (err) {
    console.error('[vaultly] Password reset email failed:', err.message);
    console.log(`[vaultly] PASSWORD RESET LINK (email send failed) for ${user.email}: ${link}`);
  }
}

app.post('/api/auth/forgot-password', h(async (req, res) => {
  // Always the same generic answer, whether or not the email has an
  // account, so this endpoint cannot be used to probe registered emails.
  const generic = { ok: true, message: 'If an account exists for this email, a password reset link has been sent.' };
  const email = String((req.body || {}).email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.json(generic);
  if (resetRateLimited(email, req.ip || 'unknown')) return res.json(generic);
  const user = await db.get('SELECT id,name,email FROM users WHERE email=?', [email]);
  if (user) {
    const token = crypto.randomBytes(32).toString('base64url');
    const now = new Date();
    await db.tx(async () => {
      // Any earlier unused link for this account stops working.
      await db.run('UPDATE password_resets SET used_at=? WHERE user_id=? AND used_at IS NULL',
        [now.toISOString(), user.id]);
      await db.run('INSERT INTO password_resets (user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?)',
        [user.id, hashResetToken(token), new Date(now.getTime() + RESET_TOKEN_TTL_MS).toISOString(), now.toISOString()]);
    });
    const appUrl = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
    const base = /^https?:\/\//.test(appUrl) ? appUrl : `${req.protocol}://${req.get('host')}`;
    await sendResetEmail(user, `${base}/?reset_token=${encodeURIComponent(token)}`);
  }
  res.json(generic);
}));

app.post('/api/auth/reset-password', h(async (req, res) => {
  const { token, password } = req.body || {};
  if (!password || String(password).length < 6)
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const invalid = () => res.status(400).json({
    error: 'This password reset link is invalid or has expired. Please request a new one.',
  });
  if (!token || typeof token !== 'string') return invalid();
  const row = await db.get('SELECT * FROM password_resets WHERE token_hash=?', [hashResetToken(token)]);
  if (!row || row.used_at || Date.parse(row.expires_at) <= Date.now()) return invalid();
  const hash = bcrypt.hashSync(String(password), 10);
  const nowIso = new Date().toISOString();
  await db.tx(async () => {
    // Bumping token_version kills every existing session for the account,
    // exactly like changing the password from the profile window.
    await db.run('UPDATE users SET password_hash=?, token_version=COALESCE(token_version,0)+1 WHERE id=?',
      [hash, row.user_id]);
    await db.run('UPDATE password_resets SET used_at=? WHERE id=?', [nowIso, row.id]);
    await db.run('UPDATE password_resets SET used_at=? WHERE user_id=? AND used_at IS NULL',
      [nowIso, row.user_id]);
  });
  // Clear any session cookie this browser still holds; it is invalid now.
  res.setHeader('Set-Cookie', 'vaultly_token=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax' +
    (process.env.NODE_ENV === 'production' ? '; Secure' : ''));
  res.json({ ok: true, message: 'Your password has been reset. Please log in with your new password.' });
}));

// ---------- admin (ADMIN_EMAIL accounts only) ----------
app.get('/api/admin/stats', requireAuth, requireAdmin, h(async (req, res) => {
  const dayAgo = days => new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  const count = async (sql, args = []) => (await db.get(sql, args)).n;
  res.json({
    total_users: await count('SELECT COUNT(*) AS n FROM users'),
    users_today: await count('SELECT COUNT(*) AS n FROM users WHERE substr(created_at,1,10)=?', [today()]),
    users_7d: await count('SELECT COUNT(*) AS n FROM users WHERE substr(created_at,1,10)>=?', [dayAgo(6)]),
    users_30d: await count('SELECT COUNT(*) AS n FROM users WHERE substr(created_at,1,10)>=?', [dayAgo(29)]),
    total_transactions: await count('SELECT COUNT(*) AS n FROM transactions'),
    total_budgets: await count('SELECT COUNT(*) AS n FROM budgets'),
    total_goals: await count('SELECT COUNT(*) AS n FROM goals'),
    total_recurring: await count('SELECT COUNT(*) AS n FROM recurring'),
  });
}));
app.get('/api/admin/users', requireAuth, requireAdmin, h(async (req, res) => {
  // Explicit column list: password hashes are never selected or returned.
  const users = await db.all(`SELECT u.id, u.name, u.email, u.created_at,
      (SELECT COUNT(*) FROM transactions t WHERE t.user_id=u.id) AS transaction_count
    FROM users u ORDER BY u.created_at DESC, u.id DESC LIMIT 1000`);
  res.json({ users: users.map(u => ({ ...u, is_admin: isAdmin(u.email) })) });
}));

// ---------- transactions ----------
function validateTx(body) {
  const { title, amount, type, date } = body || {};
  if (!title || !String(title).trim()) return 'Please enter a title.';
  if (!(Number(amount) > 0)) return 'Amount must be greater than 0.';
  if (!['income', 'expense'].includes(type)) return 'Type must be income or expense.';
  if (!isDate(date)) return 'Please pick a valid date.';
  return null;
}
async function txQuery(userId, q) {
  const where = ['t.user_id=?'], args = [userId];
  if (q.type && ['income', 'expense'].includes(q.type)) { where.push('t.type=?'); args.push(q.type); }
  if (q.category_id) { where.push('t.category_id=?'); args.push(Number(q.category_id)); }
  if (q.payment_method) { where.push('t.payment_method=?'); args.push(q.payment_method); }
  if (isDate(q.from)) { where.push('t.date>=?'); args.push(q.from); }
  if (isDate(q.to)) { where.push('t.date<=?'); args.push(q.to); }
  if (q.q) { where.push('(t.title LIKE ? OR t.description LIKE ? OR t.notes LIKE ?)'); const like = `%${q.q}%`; args.push(like, like, like); }
  const sorts = { date_desc: 't.date DESC, t.id DESC', date_asc: 't.date ASC, t.id ASC',
                  amount_desc: 't.amount DESC', amount_asc: 't.amount ASC' };
  const order = sorts[q.sort] || sorts.date_desc;
  return db.all(`SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
                 FROM transactions t LEFT JOIN categories c ON c.id=t.category_id AND c.user_id=t.user_id
                 WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT 1000`, args);
}
app.get('/api/transactions', requireAuth, h(async (req, res) =>
  res.json({ transactions: await txQuery(req.user.id, req.query) })));

app.get('/api/transactions/export.csv', requireAuth, h(async (req, res) => {
  const rows = await txQuery(req.user.id, req.query);
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = ['Date,Title,Type,Category,Amount,Payment Method,Description,Notes',
    ...rows.map(r => [r.date, r.title, r.type, r.category_name || '', r.amount, r.payment_method, r.description, r.notes].map(esc).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="vaultly-transactions.csv"');
  res.send(csv);
}));

async function validCategoryId(req, res) {
  const categoryId = req.body.category_id ? Number(req.body.category_id) : null;
  if (categoryId && !(await db.get('SELECT id FROM categories WHERE id=? AND user_id=?', [categoryId, req.user.id]))) {
    res.status(400).json({ error: 'Invalid category.' });
    return undefined;
  }
  return categoryId;
}
app.post('/api/transactions', requireAuth, h(async (req, res) => {
  const err = validateTx(req.body);
  if (err) return res.status(400).json({ error: err });
  const b = req.body;
  const categoryId = await validCategoryId(req, res);
  if (categoryId === undefined) return;
  const id = await db.insert(`INSERT INTO transactions (user_id,title,amount,type,category_id,date,payment_method,description,notes)
                              VALUES (?,?,?,?,?,?,?,?,?)`,
    [req.user.id, String(b.title).trim(), round2(b.amount), b.type, categoryId, b.date,
     b.payment_method || 'Cash', b.description || '', b.notes || '']);
  res.status(201).json({ transaction: (await txQuery(req.user.id, {})).find(t => t.id === id) });
}));

app.put('/api/transactions/:id', requireAuth, h(async (req, res) => {
  const err = validateTx(req.body);
  if (err) return res.status(400).json({ error: err });
  const b = req.body;
  const categoryId = await validCategoryId(req, res);
  if (categoryId === undefined) return;
  const info = await db.run(`UPDATE transactions SET title=?,amount=?,type=?,category_id=?,date=?,payment_method=?,description=?,notes=?
                             WHERE id=? AND user_id=?`,
    [String(b.title).trim(), round2(b.amount), b.type, categoryId, b.date,
     b.payment_method || 'Cash', b.description || '', b.notes || '', idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Transaction not found.' });
  res.json({ ok: true });
}));

app.delete('/api/transactions/:id', requireAuth, h(async (req, res) => {
  const info = await db.run('DELETE FROM transactions WHERE id=? AND user_id=?', [idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Transaction not found.' });
  res.json({ ok: true });
}));

// ---------- categories ----------
app.get('/api/categories', requireAuth, h(async (req, res) => {
  const cats = await db.all(`SELECT c.*,
      (SELECT COUNT(*) FROM transactions t WHERE t.category_id=c.id AND t.user_id=c.user_id) AS tx_count,
      (SELECT COALESCE(SUM(amount),0) FROM transactions t WHERE t.category_id=c.id AND t.user_id=c.user_id
         AND substr(t.date,1,7)=?) AS month_total
    FROM categories c WHERE c.user_id=? ORDER BY c.type, c.name`, [monthOf(today()), req.user.id]);
  res.json({ categories: cats });
}));
app.post('/api/categories', requireAuth, h(async (req, res) => {
  const { name, type, color, icon } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Please enter a category name.' });
  if (!['income', 'expense'].includes(type)) return res.status(400).json({ error: 'Invalid category type.' });
  const id = await db.insert('INSERT INTO categories (user_id,name,type,color,icon) VALUES (?,?,?,?,?)',
    [req.user.id, String(name).trim(), type, color || '#6366f1', icon || 'tag']);
  res.status(201).json({ category: await db.get('SELECT * FROM categories WHERE id=?', [id]) });
}));
app.put('/api/categories/:id', requireAuth, h(async (req, res) => {
  const { name, color, icon } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Please enter a category name.' });
  const info = await db.run('UPDATE categories SET name=?,color=?,icon=? WHERE id=? AND user_id=?',
    [String(name).trim(), color || '#6366f1', icon || 'tag', idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Category not found.' });
  res.json({ ok: true });
}));
app.delete('/api/categories/:id', requireAuth, h(async (req, res) => {
  const info = await db.run('DELETE FROM categories WHERE id=? AND user_id=?', [idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Category not found.' });
  res.json({ ok: true });
}));

// ---------- budgets ----------
async function budgetsWithSpent(userId, month) {
  return db.all(`SELECT b.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
      (SELECT COALESCE(SUM(amount),0) FROM transactions t
        WHERE t.user_id=b.user_id AND t.type='expense' AND substr(t.date,1,7)=b.month
          AND (b.category_id IS NULL OR t.category_id=b.category_id)) AS spent
    FROM budgets b LEFT JOIN categories c ON c.id=b.category_id AND c.user_id=b.user_id
    WHERE b.user_id=? AND b.month=? ORDER BY b.category_id IS NOT NULL, c.name`, [userId, month]);
}
app.get('/api/budgets', requireAuth, h(async (req, res) => {
  const month = isMonth(req.query.month) ? req.query.month : monthOf(today());
  res.json({ month, budgets: await budgetsWithSpent(req.user.id, month) });
}));
app.post('/api/budgets', requireAuth, h(async (req, res) => {
  const { month, category_id, limit_amount } = req.body || {};
  if (!isMonth(month)) return res.status(400).json({ error: 'Invalid month.' });
  if (!(Number(limit_amount) > 0)) return res.status(400).json({ error: 'Budget limit must be greater than 0.' });
  const catId = category_id ? Number(category_id) : null;
  if (catId && !(await db.get('SELECT id FROM categories WHERE id=? AND user_id=?', [catId, req.user.id])))
    return res.status(400).json({ error: 'Invalid category.' });
  // Upsert by hand: a UNIQUE(user_id,month,category_id) constraint never
  // conflicts when category_id IS NULL (overall budget) in either engine,
  // so ON CONFLICT would create duplicate overall budgets.
  const existing = catId
    ? await db.get('SELECT id FROM budgets WHERE user_id=? AND month=? AND category_id=?', [req.user.id, month, catId])
    : await db.get('SELECT id FROM budgets WHERE user_id=? AND month=? AND category_id IS NULL', [req.user.id, month]);
  if (existing)
    await db.run('UPDATE budgets SET limit_amount=? WHERE id=? AND user_id=?',
      [round2(limit_amount), existing.id, req.user.id]);
  else
    await db.run('INSERT INTO budgets (user_id,month,category_id,limit_amount) VALUES (?,?,?,?)',
      [req.user.id, month, catId, round2(limit_amount)]);
  res.status(201).json({ budgets: await budgetsWithSpent(req.user.id, month) });
}));
app.delete('/api/budgets/:id', requireAuth, h(async (req, res) => {
  const info = await db.run('DELETE FROM budgets WHERE id=? AND user_id=?', [idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Budget not found.' });
  res.json({ ok: true });
}));

// ---------- recurring ----------
app.get('/api/recurring', requireAuth, h(async (req, res) => {
  const rows = await db.all(`SELECT r.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
    FROM recurring r LEFT JOIN categories c ON c.id=r.category_id AND c.user_id=r.user_id
    WHERE r.user_id=? ORDER BY r.active DESC, r.next_date`, [req.user.id]);
  res.json({ recurring: rows });
}));
function validateRecurring(b) {
  if (!b.title || !String(b.title).trim()) return 'Please enter a title.';
  if (!(Number(b.amount) > 0)) return 'Amount must be greater than 0.';
  if (!['income', 'expense'].includes(b.type)) return 'Invalid type.';
  if (!['daily', 'weekly', 'monthly', 'yearly'].includes(b.frequency)) return 'Invalid frequency.';
  if (!isDate(b.next_date)) return 'Please pick a valid start date.';
  return null;
}
app.post('/api/recurring', requireAuth, h(async (req, res) => {
  const err = validateRecurring(req.body || {});
  if (err) return res.status(400).json({ error: err });
  const b = req.body;
  const id = await db.insert(`INSERT INTO recurring (user_id,title,amount,type,category_id,payment_method,frequency,next_date,active)
                              VALUES (?,?,?,?,?,?,?,?,1)`,
    [req.user.id, String(b.title).trim(), round2(b.amount), b.type,
     b.category_id ? Number(b.category_id) : null, b.payment_method || 'Cash', b.frequency, b.next_date]);
  await runDueRecurring(req.user.id);
  res.status(201).json({ id });
}));
app.put('/api/recurring/:id', requireAuth, h(async (req, res) => {
  const err = validateRecurring(req.body || {});
  if (err) return res.status(400).json({ error: err });
  const b = req.body;
  const info = await db.run(`UPDATE recurring SET title=?,amount=?,type=?,category_id=?,payment_method=?,frequency=?,next_date=?,active=?
                             WHERE id=? AND user_id=?`,
    [String(b.title).trim(), round2(b.amount), b.type, b.category_id ? Number(b.category_id) : null,
     b.payment_method || 'Cash', b.frequency, b.next_date, b.active === false || b.active === 0 ? 0 : 1,
     idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Recurring payment not found.' });
  res.json({ ok: true });
}));
app.delete('/api/recurring/:id', requireAuth, h(async (req, res) => {
  const info = await db.run('DELETE FROM recurring WHERE id=? AND user_id=?', [idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Recurring payment not found.' });
  res.json({ ok: true });
}));

// ---------- goals ----------
app.get('/api/goals', requireAuth, h(async (req, res) =>
  res.json({ goals: await db.all('SELECT * FROM goals WHERE user_id=? ORDER BY target_date IS NULL, target_date', [req.user.id]) })));
app.post('/api/goals', requireAuth, h(async (req, res) => {
  const { name, target_amount, saved_amount, target_date, color, icon } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Please enter a goal name.' });
  if (!(Number(target_amount) > 0)) return res.status(400).json({ error: 'Target must be greater than 0.' });
  const id = await db.insert('INSERT INTO goals (user_id,name,target_amount,saved_amount,target_date,color,icon) VALUES (?,?,?,?,?,?,?)',
    [req.user.id, String(name).trim(), round2(target_amount), round2(saved_amount || 0),
     isDate(target_date) ? target_date : null, color || '#10b981', icon || 'target']);
  res.status(201).json({ goal: await db.get('SELECT * FROM goals WHERE id=?', [id]) });
}));
app.put('/api/goals/:id', requireAuth, h(async (req, res) => {
  const { name, target_amount, saved_amount, target_date, color, icon } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Please enter a goal name.' });
  if (!(Number(target_amount) > 0)) return res.status(400).json({ error: 'Target must be greater than 0.' });
  const info = await db.run('UPDATE goals SET name=?,target_amount=?,saved_amount=?,target_date=?,color=?,icon=? WHERE id=? AND user_id=?',
    [String(name).trim(), round2(target_amount), round2(saved_amount || 0),
     isDate(target_date) ? target_date : null, color || '#10b981', icon || 'target', idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Goal not found.' });
  res.json({ ok: true });
}));
app.post('/api/goals/:id/add-funds', requireAuth, h(async (req, res) => {
  const amount = Number((req.body || {}).amount);
  if (!(amount > 0)) return res.status(400).json({ error: 'Amount must be greater than 0.' });
  const info = await db.run('UPDATE goals SET saved_amount=saved_amount+? WHERE id=? AND user_id=?',
    [round2(amount), idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Goal not found.' });
  res.json({ goal: await db.get('SELECT * FROM goals WHERE id=? AND user_id=?', [idParam(req), req.user.id]) });
}));
app.delete('/api/goals/:id', requireAuth, h(async (req, res) => {
  const info = await db.run('DELETE FROM goals WHERE id=? AND user_id=?', [idParam(req), req.user.id]);
  if (!info.changes) return res.status(404).json({ error: 'Goal not found.' });
  res.json({ ok: true });
}));

// ---------- dashboard / analytics / search / notifications ----------
async function monthTotals(userId, month) {
  const row = await db.get(`SELECT
      COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS expenses
    FROM transactions WHERE user_id=? AND substr(date,1,7)=?`, [userId, month]);
  return { income: round2(row.income), expenses: round2(row.expenses), savings: round2(row.income - row.expenses) };
}
function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}
app.get('/api/dashboard', requireAuth, h(async (req, res) => {
  const posted = await runDueRecurring(req.user.id);
  const month = isMonth(req.query.month) ? req.query.month : monthOf(today());
  const cur = await monthTotals(req.user.id, month);
  const prev = await monthTotals(req.user.id, shiftMonth(month, -1));
  const all = await db.get(`SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) AS balance
                            FROM transactions WHERE user_id=?`, [req.user.id]);
  const series = [];
  for (let i = 5; i >= 0; i--) {
    const m = shiftMonth(month, -i);
    series.push({ month: m, ...(await monthTotals(req.user.id, m)) });
  }
  const breakdown = (await db.all(`SELECT c.name, c.color, c.icon, SUM(t.amount) AS total
    FROM transactions t LEFT JOIN categories c ON c.id=t.category_id AND c.user_id=t.user_id
    WHERE t.user_id=? AND t.type='expense' AND substr(t.date,1,7)=?
    GROUP BY t.category_id, c.name, c.color, c.icon ORDER BY total DESC`, [req.user.id, month]))
    .map(r => ({ name: r.name || 'Uncategorized', color: r.color || '#94a3b8', icon: r.icon || 'tag', total: round2(r.total) }));
  const trend = await db.all(`SELECT date, SUM(amount) AS total FROM transactions
    WHERE user_id=? AND type='expense' AND substr(date,1,7)=? GROUP BY date ORDER BY date`, [req.user.id, month]);
  const budgets = await budgetsWithSpent(req.user.id, month);
  const overall = budgets.find(b => !b.category_id);
  res.json({
    month, posted_recurring: posted,
    balance: round2(all.balance), current: cur, previous: prev,
    savings_rate: cur.income > 0 ? round2((cur.savings / cur.income) * 100) : 0,
    budget: overall ? { limit: overall.limit_amount, spent: round2(overall.spent),
                        remaining: round2(overall.limit_amount - overall.spent) } : null,
    series, breakdown, trend,
    recent: (await txQuery(req.user.id, {})).slice(0, 8),
  });
}));

app.get('/api/analytics', requireAuth, h(async (req, res) => {
  const to = isDate(req.query.to) ? req.query.to : today();
  const from = isDate(req.query.from) ? req.query.from : shiftMonth(monthOf(to), -5) + '-01';
  const totals = await db.get(`SELECT
      COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS expenses,
      COUNT(*) AS count
    FROM transactions WHERE user_id=? AND date>=? AND date<=?`, [req.user.id, from, to]);
  const days = Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1);
  const byCategory = (await db.all(`SELECT c.name, c.color, c.icon, SUM(t.amount) AS total, COUNT(*) AS count
    FROM transactions t LEFT JOIN categories c ON c.id=t.category_id AND c.user_id=t.user_id
    WHERE t.user_id=? AND t.type='expense' AND t.date>=? AND t.date<=?
    GROUP BY t.category_id, c.name, c.color, c.icon ORDER BY total DESC`, [req.user.id, from, to]))
    .map(r => ({ name: r.name || 'Uncategorized', color: r.color || '#94a3b8', icon: r.icon || 'tag', total: round2(r.total), count: r.count }));
  const byMonth = await db.all(`SELECT substr(date,1,7) AS month,
      COALESCE(SUM(CASE WHEN type='income' THEN amount END),0) AS income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount END),0) AS expenses
    FROM transactions WHERE user_id=? AND date>=? AND date<=? GROUP BY month ORDER BY month`, [req.user.id, from, to]);
  const income = round2(totals.income), expenses = round2(totals.expenses);
  res.json({
    from, to, days, income, expenses, savings: round2(income - expenses),
    savings_rate: income > 0 ? round2(((income - expenses) / income) * 100) : 0,
    avg_daily_spending: round2(expenses / days), tx_count: totals.count,
    by_category: byCategory, by_month: byMonth,
  });
}));

app.get('/api/search', requireAuth, h(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ transactions: [], categories: [], goals: [] });
  const like = `%${q}%`;
  res.json({
    transactions: (await txQuery(req.user.id, { q })).slice(0, 10),
    categories: await db.all('SELECT * FROM categories WHERE user_id=? AND name LIKE ? LIMIT 10', [req.user.id, like]),
    goals: await db.all('SELECT * FROM goals WHERE user_id=? AND name LIKE ? LIMIT 10', [req.user.id, like]),
  });
}));

app.get('/api/notifications', requireAuth, h(async (req, res) => {
  const s = await getSettings(req.user.id);
  const notes = [];
  if (s.notify_budget) {
    for (const b of await budgetsWithSpent(req.user.id, monthOf(today()))) {
      const pct = b.limit_amount > 0 ? (b.spent / b.limit_amount) * 100 : 0;
      const label = b.category_name || 'Overall';
      if (pct >= 100) notes.push({ kind: 'budget_exceeded', title: `${label} budget exceeded`,
        message: `Spent ${round2(b.spent)} of ${b.limit_amount} this month.` });
      else if (pct >= 80) notes.push({ kind: 'budget_warning', title: `${label} budget at ${Math.round(pct)}%`,
        message: `${round2(b.limit_amount - b.spent)} remaining this month.` });
    }
  }
  if (s.notify_recurring) {
    const soon = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    for (const r of await db.all('SELECT * FROM recurring WHERE user_id=? AND active=1 AND next_date<=? ORDER BY next_date',
        [req.user.id, soon]))
      notes.push({ kind: 'recurring', title: `Upcoming: ${r.title}`,
        message: `${r.type === 'income' ? '+' : '-'}${r.amount} due on ${r.next_date}.` });
  }
  if (s.notify_goals) {
    for (const g of await db.all('SELECT * FROM goals WHERE user_id=?', [req.user.id])) {
      const pct = g.target_amount > 0 ? (g.saved_amount / g.target_amount) * 100 : 0;
      if (pct >= 100) notes.push({ kind: 'goal', title: `Goal reached: ${g.name}`, message: 'You hit your savings target. Well done!' });
      else if (pct >= 75) notes.push({ kind: 'goal', title: `Almost there: ${g.name}`, message: `${Math.round(pct)}% saved.` });
      else if (pct >= 50) notes.push({ kind: 'goal', title: `Halfway: ${g.name}`, message: `${Math.round(pct)}% saved.` });
    }
  }
  res.json({ notifications: notes });
}));

// ---------- settings / profile ----------
app.put('/api/settings', requireAuth, h(async (req, res) => {
  const b = req.body || {};
  const cur = await getSettings(req.user.id);
  const next = {
    currency: b.currency || cur.currency,
    date_format: b.date_format || cur.date_format,
    theme: ['light', 'dark'].includes(b.theme) ? b.theme : cur.theme,
    notify_budget: b.notify_budget === undefined ? cur.notify_budget : (b.notify_budget ? 1 : 0),
    notify_recurring: b.notify_recurring === undefined ? cur.notify_recurring : (b.notify_recurring ? 1 : 0),
    notify_goals: b.notify_goals === undefined ? cur.notify_goals : (b.notify_goals ? 1 : 0),
  };
  await db.run(`UPDATE settings SET currency=?,date_format=?,theme=?,notify_budget=?,notify_recurring=?,notify_goals=?
                WHERE user_id=?`,
    [next.currency, next.date_format, next.theme, next.notify_budget, next.notify_recurring, next.notify_goals, req.user.id]);
  res.json({ settings: await getSettings(req.user.id) });
}));
app.put('/api/profile', requireAuth, h(async (req, res) => {
  const { name } = req.body || {};
  if (!name || !String(name).trim()) return res.status(400).json({ error: 'Please enter your name.' });
  await db.run('UPDATE users SET name=? WHERE id=?', [String(name).trim(), req.user.id]);
  res.json({ user: publicUser(await db.get('SELECT * FROM users WHERE id=?', [req.user.id])) });
}));

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'vaultly', database: db.engine }));
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found.' });
  // On Vercel the CDN serves public/ and this fallback is never reached for
  // page routes; locally/on Render it serves the SPA. If index.html is ever
  // missing (e.g. inside a serverless bundle), answer 404 JSON instead of
  // letting sendFile's error become a bare 500.
  res.sendFile(path.join(__dirname, 'public', 'index.html'), err => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Not found.' });
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[vaultly] Error:', err);
  if (res.headersSent) return;
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

// Two ways this file runs:
//  1. Directly (`npm start`, local or Render): create the schema, then listen.
//  2. Required as a module (Vercel serverless via api/index.js): export the
//     Express app as the request handler. There is no listen() and no
//     startup phase - db.init() is lazy/idempotent and runs on first use.
if (require.main === module) {
  db.init()
    .then(() => app.listen(PORT, () => console.log(`[vaultly] Running at http://localhost:${PORT}`)))
    .catch(err => {
      console.error('[vaultly] Database startup failed:', err.message);
      if (db.engine === 'postgres')
        console.error('[vaultly] Check that DATABASE_URL is the correct PostgreSQL connection string.');
      process.exit(1);
    });
} else {
  // Warm the schema creation on cold start; never crash the function for it -
  // the first real request retries init and surfaces any error properly.
  db.init().catch(err => console.error('[vaultly] Database init failed:', err.message));
}

module.exports = app;
