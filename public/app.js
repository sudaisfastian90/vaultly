'use strict';
/* Vaultly SPA - vanilla JS, no build step, no external dependencies. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => new Date().toISOString().slice(0, 10);
const monthStr = () => todayStr().slice(0, 7);

const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z', list: 'M4 6h16M4 12h16M4 18h10',
  wallet: 'M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2H6a2 2 0 0 0 0 4h13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', repeat: 'M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3',
  target: 'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zm0-6a4 4 0 1 1 0-8 4 4 0 0 1 0 8z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  bell: 'M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.3 21a2 2 0 0 0 3.4 0',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.3-4.3',
  plus: 'M12 5v14M5 12h14', sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  utensils: 'M7 2v20M7 2v6a2 2 0 0 0 2 2V2M17 2c-1.7 0-3 2.2-3 5s1.3 5 3 5v10',
  bag: 'M6 8h15l-1.5 13h-12zM6 8l-1-5h4l1 5M9 8V6a3 3 0 0 1 6 0v2',
  car: 'M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16M5 16h14M5 16v4h2v-2h10v2h2v-4M7.5 13.5h.01M16.5 13.5h.01',
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6z', film: 'M4 4h16v16H4zM4 9h16M4 15h16M9 4v16M15 4v16',
  heart: 'M12 21C7 16.5 3 13 3 8.8A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 2.8C21 13 17 16.5 12 21z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5z',
  plane: 'M22 2 11 13M22 2l-7 20-4-9-9-4z', sparkles: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z',
  tag: 'M20.6 13.4 11 3H4v7l9.6 10.4a2 2 0 0 0 2.8 0l4.2-4.2a2 2 0 0 0 0-2.8zM7.5 7.5h.01',
  briefcase: 'M3 8h18v12H3zM9 8V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v3M3 13h18',
  laptop: 'M5 5h14v10H5zM2 19h20', coins: 'M12 22a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 8v8M9.5 10.5c.6-.8 4.4-.8 5 .4.5 1-.8 1.6-2.5 2s-3 .9-2.5 2c.6 1.2 4.4 1.2 5 .4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 21h16',
  edit: 'M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5z', trash: 'M4 7h16M9 7V4h6v3m-8 0 1 14h8l1-14',
  x: 'M18 6 6 18M6 6l12 12', check: 'M20 6 9 17l-5-5', more: 'M5 12h.01M12 12h.01M19 12h.01',
  calendar: 'M5 5h14v16H5zM5 10h14M8 3v4M16 3v4',
  shield: 'M12 3l8 3v5c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6zM9 12l2 2 4-4',
  lock: 'M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4M12 15.5v2',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4.5 21c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5',
};
const icon = (name, size = 20) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name] || ICONS.tag}"/></svg>`;

const state = { user: null, settings: null, categories: [], route: 'dashboard', notifications: [] };
const CURRENCIES = ['PKR', 'USD', 'EUR', 'GBP', 'INR', 'AED', 'SAR', 'CAD', 'AUD', 'JPY'];
const PAYMENTS = ['Cash', 'Bank Transfer', 'Debit Card', 'Credit Card', 'Mobile Wallet', 'Other'];
const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6', '#06b6d4', '#f43f5e', '#14b8a6', '#64748b'];
const CAT_ICONS = ['utensils', 'bag', 'car', 'home', 'bolt', 'film', 'heart', 'book', 'plane', 'repeat', 'sparkles', 'tag', 'briefcase', 'chart', 'laptop', 'coins', 'target', 'wallet'];

async function api(method, url, body) {
  const res = await fetch(url, {
    method, credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}
function money(n) {
  const cur = (state.settings && state.settings.currency) || 'PKR';
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency: cur, maximumFractionDigits: Math.abs(n) % 1 ? 2 : 0 }).format(n);
  } catch (_) { return cur + ' ' + Number(n).toLocaleString(); }
}
function fmtDate(d) {
  if (!d) return '';
  const dt = new Date(d + 'T00:00:00');
  const f = (state.settings && state.settings.date_format) || 'DD MMM YYYY';
  const dd = String(dt.getDate()).padStart(2, '0'), mm = String(dt.getMonth() + 1).padStart(2, '0'), yyyy = dt.getFullYear();
  const mon = dt.toLocaleString('en', { month: 'short' });
  if (f === 'MM/DD/YYYY') return `${mm}/${dd}/${yyyy}`;
  if (f === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  if (f === 'DD/MM/YYYY') return `${dd}/${mm}/${yyyy}`;
  return `${dd} ${mon} ${yyyy}`;
}
const monthLabel = m => new Date(m + '-01T00:00:00').toLocaleString('en', { month: 'short', year: 'numeric' });
const monthShort = m => new Date(m + '-01T00:00:00').toLocaleString('en', { month: 'short' });

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function toast(msg, isErr) {
  const t = document.createElement('div');
  t.className = 'toast' + (isErr ? ' err' : '');
  t.setAttribute('role', 'status');
  t.innerHTML = `<span class="toast-ico">${icon(isErr ? 'x' : 'check', 13)}</span><span>${esc(msg)}</span>`;
  $('#toast-root').appendChild(t);
  setTimeout(() => { t.classList.add('leaving'); setTimeout(() => t.remove(), 240); }, 3200);
}
function openModal(html) {
  $('#modal-root').innerHTML =
    `<div class="modal-back"><div class="modal" role="dialog" aria-modal="true"><div class="modal-grab"></div>${html}</div></div>`;
  $('.modal-back').addEventListener('click', e => { if (e.target.classList.contains('modal-back')) closeModal(); });
  const first = $('.modal input, .modal select, .modal textarea');
  if (first && window.innerWidth >= 640) setTimeout(() => first.focus({ preventScroll: true }), 60);
}
function closeModal() {
  const root = $('#modal-root'), back = $('.modal-back', root);
  if (!back || reducedMotion()) { root.innerHTML = ''; return; }
  back.classList.add('closing');
  setTimeout(() => { if (back.isConnected && back.parentNode === root) root.innerHTML = ''; }, 185);
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
function confirmDialog(title, message, confirmLabel = 'Delete', cancelLabel = 'Cancel') {
  return new Promise(resolve => {
    openModal(`<h2>${esc(title)}</h2><p class="muted">${esc(message)}</p>
      <div class="actions"><button class="btn btn-ghost" id="cf-no">${esc(cancelLabel)}</button>
      <button class="btn btn-danger" id="cf-yes">${esc(confirmLabel)}</button></div>`);
    let settled = false;
    const settle = value => {
      if (settled) return;
      settled = true;
      document.removeEventListener('keydown', onKey);
      closeModal();
      resolve(value);
    };
    const onKey = e => { if (e.key === 'Escape') settle(false); };
    document.addEventListener('keydown', onKey);
    // Backdrop click counts as "No" (openModal already closes the sheet).
    $('.modal-back').addEventListener('click', e => {
      if (e.target.classList.contains('modal-back')) settle(false);
    });
    $('#cf-no').onclick = () => settle(false);
    $('#cf-yes').onclick = () => settle(true);
  });
}
const catById = id => state.categories.find(c => c.id === id);
function catBadge(tx) {
  const color = tx.category_color || '#94a3b8';
  return `<span class="tx-ico" style="background:${color}22;color:${color}">${icon(tx.category_icon || 'tag', 19)}</span>`;
}
function txRow(tx) {
  return `<button class="tx-row" data-tx="${tx.id}">${catBadge(tx)}
    <span class="tx-main"><b>${esc(tx.title)}</b>
    <span>${esc(tx.category_name || 'Uncategorized')} · ${fmtDate(tx.date)} · ${esc(tx.payment_method)}</span></span>
    <span class="tx-amt ${tx.type === 'income' ? 'in' : 'out'}">${tx.type === 'income' ? '+' : '−'}${money(tx.amount)}</span></button>`;
}
function emptyState(title, sub) {
  return `<div class="empty"><div class="empty-ico">${icon('wallet', 26)}</div><b>${esc(title)}</b>${esc(sub)}</div>`;
}
function skeletonHtml() {
  return `<div class="skeleton" aria-hidden="true">
    <div class="sk-stats">${'<div class="sk sk-stat"></div>'.repeat(4)}</div>
    <div class="grid grid-2"><div class="card"><div class="sk sk-title"></div><div class="sk sk-chart"></div></div>
    <div class="card"><div class="sk sk-title"></div><div class="sk sk-chart"></div></div></div>
    <div class="card" style="margin-top:16px">${'<div class="sk sk-row"></div>'.repeat(3)}</div></div>`;
}
/* Animated number counters (dashboard / analytics stat cards). */
function animateCounters(root) {
  $$('[data-count]', root).forEach(el => {
    const target = Number(el.dataset.count) || 0;
    const fmt = v => el.dataset.format === 'pct' ? Math.round(v) + '%'
      : el.dataset.format === 'num' ? Math.round(v).toLocaleString()
      : money(v);
    if (reducedMotion() || !target) { el.textContent = fmt(target); return; }
    const dur = 850, t0 = performance.now();
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = fmt(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
function deltaHtml(cur, prev, invert) {
  if (!prev) return `<span class="delta flat">No data vs last month</span>`;
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  const good = invert ? pct <= 0 : pct >= 0;
  const arrow = pct > 0.05 ? '▲' : pct < -0.05 ? '▼' : '•';
  return `<span class="delta ${good ? 'up' : 'down'}">${arrow} ${Math.abs(pct).toFixed(1)}% vs last month</span>`;
}

/* ---------------- charts (inline SVG) ---------------- */
function barChart(series) {
  const W = 560, H = 220, pad = 34, max = Math.max(1, ...series.flatMap(s => [s.income, s.expenses]));
  const bw = (W - pad * 2) / series.length;
  let bars = '', labels = '';
  series.forEach((s, i) => {
    const x = pad + i * bw;
    const ih = (s.income / max) * (H - 50), eh = (s.expenses / max) * (H - 50);
    bars += `<rect class="bar" style="animation-delay:${i * 70}ms" x="${x + bw * 0.16}" y="${H - 28 - ih}" width="${bw * 0.3}" height="${ih}" rx="5" fill="#10b981"><title>${monthLabel(s.month)} income ${money(s.income)}</title></rect>`;
    bars += `<rect class="bar" style="animation-delay:${i * 70 + 90}ms" x="${x + bw * 0.52}" y="${H - 28 - eh}" width="${bw * 0.3}" height="${eh}" rx="5" fill="#f43f5e"><title>${monthLabel(s.month)} expenses ${money(s.expenses)}</title></rect>`;
    labels += `<text x="${x + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--muted)">${monthShort(s.month)}</text>`;
  });
  const grid = [0.25, 0.5, 0.75, 1].map(f =>
    `<line class="grid-line" x1="${pad}" x2="${W - pad}" y1="${H - 28 - f * (H - 50)}" y2="${H - 28 - f * (H - 50)}"/>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">${grid}${bars}${labels}</svg>
    <div class="legend"><span><i style="background:#10b981"></i>Income</span><span><i style="background:#f43f5e"></i>Expenses</span></div>`;
}
function donutChart(parts) {
  const total = parts.reduce((a, p) => a + p.total, 0);
  if (!total) return emptyState('No expenses yet', 'Add an expense to see the breakdown.');
  const R = 70, C = 2 * Math.PI * R;
  let off = 0, segs = '', segIdx = 0;
  for (const p of parts) {
    const frac = p.total / total;
    segs += `<circle class="donut-seg" style="animation-delay:${segIdx++ * 110}ms" cx="90" cy="90" r="${R}" fill="none" stroke="${p.color}" stroke-width="26"
      stroke-dasharray="${Math.max(0, frac * C - 2)} ${C}" stroke-dashoffset="${-off * C}"
      transform="rotate(-90 90 90)"><title>${esc(p.name)} ${money(p.total)}</title></circle>`;
    off += frac;
  }
  const legend = parts.slice(0, 7).map(p =>
    `<span><i style="background:${p.color}"></i>${esc(p.name)} · ${Math.round((p.total / total) * 100)}%</span>`).join('');
  return `<div class="donut-wrap"><svg width="184" height="184" viewBox="0 0 180 180">
    <circle cx="90" cy="90" r="${R}" fill="none" stroke="var(--surface2)" stroke-width="26"/>${segs}
    <g class="donut-center"><text x="90" y="86" text-anchor="middle" font-size="12" fill="var(--muted)">Total</text>
    <text x="90" y="107" text-anchor="middle" font-size="15.5" font-weight="800" fill="var(--text)">${money(total)}</text></g></svg>
    <div class="legend">${legend}</div></div>`;
}
function lineChart(points, color = '#6366f1') {
  if (!points.length) return emptyState('No spending yet', 'Your daily spending trend will appear here.');
  const W = 560, H = 200, pad = 30;
  const max = Math.max(1, ...points.map(p => p.total));
  const stepX = points.length > 1 ? (W - pad * 2) / (points.length - 1) : 0;
  const pts = points.map((p, i) => [pad + i * stepX, H - 26 - (p.total / max) * (H - 56)]);
  const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = `${path} L${pts[pts.length - 1][0]} ${H - 26} L${pts[0][0]} ${H - 26} Z`;
  const dots = pts.map((p, i) => `<circle class="chart-dot" style="animation-delay:${350 + i * 45}ms" cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${color}" stroke="var(--surface)" stroke-width="1.6"><title>${fmtDate(points[i].date)}: ${money(points[i].total)}</title></circle>`).join('');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}">
    <path class="line-area" d="${area}" fill="${color}22"/>
    <path class="line-path" pathLength="1" d="${path}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>${dots}
    <text x="${pad}" y="${H - 6}" font-size="11" fill="var(--muted)">${fmtDate(points[0].date)}</text>
    <text x="${W - pad}" y="${H - 6}" text-anchor="end" font-size="11" fill="var(--muted)">${fmtDate(points[points.length - 1].date)}</text></svg>`;
}
function cashflowChart(series) {
  const W = 560, H = 200, pad = 34;
  const max = Math.max(1, ...series.map(s => Math.abs(s.savings)));
  const mid = H / 2, bw = (W - pad * 2) / series.length;
  let bars = '', labels = '';
  series.forEach((s, i) => {
    const h = (Math.abs(s.savings) / max) * (H / 2 - 34);
    const y = s.savings >= 0 ? mid - h : mid;
    bars += `<rect class="bar ${s.savings >= 0 ? '' : 'neg'}" style="animation-delay:${i * 80}ms" x="${pad + i * bw + bw * 0.22}" y="${y}" width="${bw * 0.56}" height="${Math.max(h, 2)}" rx="5"
      fill="${s.savings >= 0 ? '#10b981' : '#f43f5e'}"><title>${monthLabel(s.month)} savings ${money(s.savings)}</title></rect>`;
    labels += `<text x="${pad + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--muted)">${monthShort(s.month)}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}"><line x1="${pad}" x2="${W - pad}" y1="${mid}" y2="${mid}" stroke="var(--border)"/>${bars}${labels}</svg>`;
}

/* ---------------- auth screens ---------------- */
function renderAuth(mode, opts = {}) {
  const isLogin = mode === 'login';
  const isForgot = mode === 'forgot';
  const isReset = mode === 'reset';
  const titles = {
    login: 'Welcome back', register: 'Create your account',
    forgot: 'Forgot your password?', reset: 'Set a new password',
  };
  const subs = {
    login: 'Log in to see your money at a glance.',
    register: 'Start tracking income, expenses, budgets and goals, free.',
    forgot: 'Enter your account email and we will send you a link to reset your password.',
    reset: 'Choose a new password for your Vaultly account.',
  };
  document.title = titles[mode] + ' - Vaultly';
  const fields = isForgot
    ? `<div class="field"><label for="f-email">Email</label>
        <input id="f-email" type="email" autocomplete="email" placeholder="you@example.com" required></div>`
    : isReset
    ? `<div class="field"><label for="f-pass">New password</label>
        <input id="f-pass" type="password" autocomplete="new-password" placeholder="At least 6 characters" required minlength="6"></div>
      <div class="field"><label for="f-pass2">Confirm new password</label>
        <input id="f-pass2" type="password" autocomplete="new-password" placeholder="Repeat the new password" required minlength="6"></div>`
    : `${isLogin ? '' : `<div class="field"><label for="f-name">Full name</label>
        <input id="f-name" autocomplete="name" placeholder="e.g. Ahmed Khan" required></div>`}
      <div class="field"><label for="f-email">Email</label>
        <input id="f-email" type="email" autocomplete="email" placeholder="you@example.com" required></div>
      <div class="field"><div class="field-label-row"><label for="f-pass">Password</label>
        ${isLogin ? '<a href="#" id="auth-forgot" class="auth-forgot">Forgot password?</a>' : ''}</div>
        <input id="f-pass" type="password" autocomplete="${isLogin ? 'current-password' : 'new-password'}"
          placeholder="${isLogin ? 'Your password' : 'At least 6 characters'}" required minlength="6"></div>`;
  const btnLabel = isLogin ? 'Log in'
    : isForgot ? 'Send reset link'
    : isReset ? 'Set new password' : 'Create free account';
  $('#app').innerHTML = `<div class="auth-wrap">
  <aside class="auth-brand">
    <div class="brand"><div class="logo-mark">V</div><span class="brand-name">Vaultly</span></div>
    <div class="auth-brand-mid">
      <h2>Your money,<br><em>beautifully clear.</em></h2>
      <p>Track income and expenses, stay inside your budgets, and watch your savings goals grow, all in one premium dashboard.</p>
      <ul class="auth-feats">
        ${['Smart budgets with early warnings', 'Beautiful charts & monthly reports', 'Savings goals that keep you motivated', 'Works on phone & computer, light or dark']
          .map(f => `<li><span class="tick">${icon('check', 14)}</span>${f}</li>`).join('')}
      </ul>
    </div>
    <div class="auth-brand-foot">Free forever for personal use · Your data stays private to your account</div>
  </aside>
  <div class="auth-side"><div class="auth-card">
    <div class="brand"><div class="logo-mark">V</div><span class="brand-name">Vaultly</span></div>
    <h1>${titles[mode]}</h1>
    <p class="sub">${subs[mode]}</p>
    <div class="form-error" id="auth-error"></div>
    <div class="form-ok" id="auth-ok"></div>
    <form id="auth-form">
      ${fields}
      <button class="btn btn-primary" id="auth-btn" type="submit">${btnLabel}</button>
    </form>
    <p class="auth-switch">${isLogin
      ? `New to Vaultly? <a href="#" id="auth-switch">Create an account</a>`
      : isForgot || isReset
      ? `Remembered it? <a href="#" id="auth-switch">Back to log in</a>`
      : `Already have an account? <a href="#" id="auth-switch">Log in</a>`}</p>
    ${isReset ? '<p class="auth-switch" style="margin-top:8px">Link expired? <a href="#" id="auth-new-link">Request a new reset link</a></p>' : ''}
  </div></div></div>`;
  $('#auth-switch').onclick = e => {
    e.preventDefault();
    renderAuth(isLogin ? 'register' : 'login');
  };
  const forgotLink = $('#auth-forgot');
  if (forgotLink) forgotLink.onclick = e => { e.preventDefault(); renderAuth('forgot'); };
  const newLink = $('#auth-new-link');
  if (newLink) newLink.onclick = e => { e.preventDefault(); renderAuth('forgot'); };
  $('#auth-form').onsubmit = async e => {
    e.preventDefault();
    const btn = $('#auth-btn'), errBox = $('#auth-error'), okBox = $('#auth-ok');
    errBox.classList.remove('show'); okBox.classList.remove('show');
    const fail = msg => {
      errBox.textContent = msg; errBox.classList.add('show');
      btn.disabled = false; btn.textContent = btnLabel;
    };
    btn.disabled = true; btn.textContent = 'Please wait…';
    try {
      if (isForgot) {
        const data = await api('POST', '/api/auth/forgot-password', { email: $('#f-email').value });
        okBox.textContent = data.message ||
          'If an account exists for this email, a password reset link has been sent.';
        okBox.classList.add('show');
        btn.disabled = false; btn.textContent = 'Send again';
        return;
      }
      if (isReset) {
        const password = $('#f-pass').value, confirm = $('#f-pass2').value;
        if (!password || password.length < 6) return fail('Password must be at least 6 characters.');
        if (password !== confirm) return fail('Passwords do not match. Please try again.');
        await api('POST', '/api/auth/reset-password', { token: opts.token, password });
        toast('Password reset. Please log in with your new password.');
        renderAuth('login');
        return;
      }
      const body = { email: $('#f-email').value, password: $('#f-pass').value };
      if (!isLogin) body.name = $('#f-name').value;
      const data = await api('POST', isLogin ? '/api/auth/login' : '/api/auth/register', body);
      state.user = data.user; state.settings = data.settings;
      applyTheme();
      toast(isLogin ? `Welcome back, ${data.user.name.split(' ')[0]}!` : 'Account created. Welcome to Vaultly!');
      await enterApp();
    } catch (err) {
      fail(err.message);
    }
  };
}
function applyTheme() {
  const theme = (state.settings && state.settings.theme) || localStorage.getItem('vaultly-theme') || 'light';
  document.documentElement.dataset.theme = theme;
}

/* ---------------- app shell ---------------- */
const NAV = [
  ['dashboard', 'Dashboard', 'home'], ['transactions', 'Transactions', 'list'],
  ['budgets', 'Budgets', 'wallet'], ['categories', 'Categories', 'grid'],
  ['analytics', 'Analytics', 'chart'], ['recurring', 'Recurring', 'repeat'],
  ['goals', 'Savings Goals', 'target'], ['settings', 'Settings', 'settings'],
];
const navItems = () => state.user && state.user.is_admin
  ? [...NAV.slice(0, -1), ['admin', 'Admin Panel', 'shield'], NAV[NAV.length - 1]]
  : NAV;
function renderShell() {
  const initials = state.user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  $('#app').innerHTML = `<div class="shell">
    <aside class="sidebar">
      <div class="brand"><div class="logo-mark sm">V</div><span class="brand-name" style="font-size:19px">Vaultly</span></div>
      <div class="nav-label">Menu</div>
      ${navItems().map(([r, label, ic]) => `<button class="nav-item ${state.route === r ? 'active' : ''}" data-route="${r}">${icon(ic, 19)}${label}</button>`).join('')}
      <div class="spacer"></div>
      <div class="user-chip">
        <button class="user-chip-main" id="profile-btn" title="View profile" aria-label="View profile">
          <span class="avatar">${esc(initials)}</span>
          <span class="who"><b>${esc(state.user.name)}</b><span>${esc(state.user.email)}</span></span>
        </button>
        <button class="icon-btn" id="logout-btn" title="Log out" aria-label="Log out">${icon('logout', 17)}</button></div>
    </aside>
    <main class="main">
      <div class="topbar">
        <div class="titles"><h1 id="page-title"></h1><div class="page-sub" id="page-sub"></div></div>
        <div class="search-box">${icon('search', 17)}
          <input id="global-search" placeholder="Search transactions, categories, goals…" autocomplete="off">
          <div id="search-results"></div>
        </div>
        <button class="icon-btn" id="theme-btn" title="Toggle theme" aria-label="Toggle light or dark theme">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', 18)}</button>
        <button class="icon-btn" id="bell-btn" title="Notifications" aria-label="Notifications">${icon('bell', 18)}${state.notifications.length ? '<span class="badge-dot"></span>' : ''}</button>
        <button class="avatar avatar-btn" id="topbar-profile-btn" title="View profile" aria-label="View profile">${esc(initials)}</button>
        <button class="btn btn-indigo no-print" id="add-btn">${icon('plus', 16)} Add</button>
      </div>
      <div id="view"></div>
    </main>
    <nav class="tabbar">
      <button data-route="dashboard" class="${state.route === 'dashboard' ? 'active' : ''}">${icon('home', 21)}Home</button>
      <button data-route="transactions" class="${state.route === 'transactions' ? 'active' : ''}">${icon('list', 21)}Activity</button>
      <button class="fab" id="fab-add" aria-label="Add transaction">${icon('plus', 26)}</button>
      <button data-route="budgets" class="${state.route === 'budgets' ? 'active' : ''}">${icon('wallet', 21)}Budgets</button>
      <button data-route="more" class="${['categories','analytics','recurring','goals','settings','admin'].includes(state.route) ? 'active' : ''}">${icon('more', 21)}More</button>
    </nav>
  </div>`;
  $$('[data-route]').forEach(b => b.onclick = () => go(b.dataset.route));
  $('#add-btn').onclick = () => openTxForm();
  $('#fab-add').onclick = () => openQuickAdd();
  $('#logout-btn').onclick = logout;
  $('#profile-btn').onclick = openProfile;
  $('#topbar-profile-btn').onclick = openProfile;
  $('#theme-btn').onclick = toggleTheme;
  $('#bell-btn').onclick = openNotifications;
  const search = $('#global-search');
  let timer;
  search.oninput = () => { clearTimeout(timer); timer = setTimeout(() => doSearch(search.value), 250); };
  search.onblur = () => setTimeout(() => { $('#search-results').innerHTML = ''; }, 200);
}
async function logout() {
  const yes = await confirmDialog('Log out?', 'Are you sure you want to log out of Vaultly?', 'Yes, log out', 'No');
  if (!yes) return;
  await api('POST', '/api/auth/logout').catch(() => {});
  state.user = null; state.settings = null; state.categories = [];
  renderAuth('login');
}
function openProfile() {
  const u = state.user;
  const initials = u.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const memberSince = u.created_at ? fmtDate(String(u.created_at).slice(0, 10)) : '';
  openModal(`<div class="profile-head">
      <span class="avatar avatar-lg">${esc(initials)}</span>
      <div class="profile-who"><h2>${esc(u.name)}${u.is_admin ? ' <span class="pill ok">Admin</span>' : ''}</h2>
      <div class="muted">${esc(u.email)}</div>
      ${memberSince ? `<div class="muted">Member since ${memberSince}</div>` : ''}</div>
    </div>
    <div class="section-head" style="margin:20px 0 12px"><h2 style="font-size:16px">${icon('lock', 16)} Change password</h2></div>
    <div class="form-error" id="pw-error"></div>
    <div class="field"><label for="pw-current">Current password</label>
      <input id="pw-current" type="password" autocomplete="current-password" placeholder="Your current password"></div>
    <div class="field"><label for="pw-new">New password</label>
      <input id="pw-new" type="password" autocomplete="new-password" placeholder="At least 6 characters"></div>
    <div class="field"><label for="pw-confirm">Confirm new password</label>
      <input id="pw-confirm" type="password" autocomplete="new-password" placeholder="Repeat the new password"></div>
    <p class="muted" style="font-size:13px">Changing your password logs you out on all other devices.</p>
    <div class="actions"><button class="btn btn-ghost" id="pw-close">Close</button>
      <button class="btn btn-primary" id="pw-save" style="width:auto">Change password</button></div>`);
  $('#pw-close').onclick = closeModal;
  $('#pw-save').onclick = async () => {
    const errBox = $('#pw-error');
    const fail = msg => { errBox.textContent = msg; errBox.classList.add('show'); };
    const current = $('#pw-current').value, next = $('#pw-new').value, confirm = $('#pw-confirm').value;
    if (!current) return fail('Please enter your current password.');
    if (!next || next.length < 6) return fail('New password must be at least 6 characters.');
    if (next !== confirm) return fail('New passwords do not match. Please try again.');
    if (next === current) return fail('New password must be different from your current password.');
    const btn = $('#pw-save');
    btn.disabled = true; btn.textContent = 'Please wait...';
    try {
      const data = await api('POST', '/api/auth/change-password',
        { current_password: current, new_password: next });
      if (data.user) state.user = data.user;
      closeModal();
      toast('Password changed successfully.');
    } catch (err) {
      fail(err.message);
      btn.disabled = false; btn.textContent = 'Change password';
    }
  };
}
async function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.classList.add('theme-anim');
  setTimeout(() => document.documentElement.classList.remove('theme-anim'), 420);
  document.documentElement.dataset.theme = next;
  localStorage.setItem('vaultly-theme', next);
  if (state.settings) state.settings.theme = next;
  $('#theme-btn').innerHTML = icon(next === 'dark' ? 'sun' : 'moon', 18);
  api('PUT', '/api/settings', { theme: next }).catch(() => {});
}
async function doSearch(q) {
  const box = $('#search-results');
  if (!q.trim()) { box.innerHTML = ''; return; }
  try {
    const r = await api('GET', '/api/search?q=' + encodeURIComponent(q));
    let html = '';
    if (r.transactions.length) html += `<div class="grp">Transactions</div>` + r.transactions.map(t =>
      `<button data-s-tx="${t.id}">${catBadge(t)}<span style="flex:1">${esc(t.title)}</span><b>${t.type === 'income' ? '+' : '−'}${money(t.amount)}</b></button>`).join('');
    if (r.categories.length) html += `<div class="grp">Categories</div>` + r.categories.map(c =>
      `<button data-s-route="categories"><span class="tx-ico" style="background:${c.color}22;color:${c.color}">${icon(c.icon, 17)}</span>${esc(c.name)}</button>`).join('');
    if (r.goals.length) html += `<div class="grp">Goals</div>` + r.goals.map(g =>
      `<button data-s-route="goals"><span class="tx-ico" style="background:${g.color}22;color:${g.color}">${icon(g.icon || 'target', 17)}</span>${esc(g.name)}</button>`).join('');
    box.innerHTML = html ? `<div class="search-results">${html}</div>`
      : `<div class="search-results"><div class="grp">No results for “${esc(q)}”</div></div>`;
    $$('[data-s-route]', box).forEach(b => b.onclick = () => { box.innerHTML = ''; go(b.dataset.sRoute); });
    $$('[data-s-tx]', box).forEach(b => b.onclick = async () => {
      box.innerHTML = '';
      const { transactions } = await api('GET', '/api/transactions');
      const tx = transactions.find(t => t.id == b.dataset.sTx);
      if (tx) openTxDetail(tx);
    });
  } catch (_) {}
}
function openNotifications() {
  const items = state.notifications.length
    ? state.notifications.map(n => `<div class="setting-row"><div><b>${esc(n.title)}</b><div class="muted">${esc(n.message)}</div></div></div>`).join('')
    : emptyState('All clear', 'No budget warnings or upcoming payments right now.');
  openModal(`<h2>Notifications</h2>${items}
    <div class="actions"><button class="btn btn-ghost" onclick="closeModal()">Close</button></div>`);
}
function openQuickAdd() {
  openModal(`<h2>Quick add</h2><div class="qa-grid">
    ${[['expense', 'Expense', 'wallet', '#f43f5e'], ['income', 'Income', 'coins', '#10b981'], ['budget', 'Budget', 'chart', '#6366f1'],
       ['goal', 'Goal', 'target', '#f59e0b'], ['recurring', 'Recurring', 'repeat', '#06b6d4'], ['category', 'Category', 'grid', '#8b5cf6']]
      .map(([k, label, ic, color], i) => `<button class="qa-tile" data-qa="${k}" style="animation-delay:${i * 55}ms">
        <span class="qa-ico" style="background:${color}1f;color:${color}">${icon(ic, 23)}</span>${label}</button>`).join('')}
    </div>`);
  $$('[data-qa]').forEach(b => b.onclick = () => {
    const k = b.dataset.qa; closeModal();
    if (k === 'expense' || k === 'income') openTxForm(null, k);
    else if (k === 'budget') openBudgetForm();
    else if (k === 'goal') openGoalForm();
    else if (k === 'recurring') openRecurringForm();
    else openCategoryForm();
  });
}
async function refreshMeta() {
  const [cats, notes] = await Promise.all([api('GET', '/api/categories'), api('GET', '/api/notifications')]);
  state.categories = cats.categories;
  state.notifications = notes.notifications;
}
async function enterApp() {
  await refreshMeta();
  state.route = 'dashboard';
  renderShell();
  await renderView();
}
function go(route) {
  if (route === 'more') { openMore(); return; }
  state.route = route;
  renderShell();
  renderView();
  window.scrollTo(0, 0);
}
function openMore() {
  const items = [['categories', 'Categories', 'grid'], ['analytics', 'Analytics & Reports', 'chart'],
    ['recurring', 'Recurring Payments', 'repeat'], ['goals', 'Savings Goals', 'target'], ['settings', 'Settings', 'settings']];
  if (state.user && state.user.is_admin) items.push(['admin', 'Admin Panel', 'shield']);
  openModal(`<h2>More</h2>${items
    .map(([r, label, ic]) => `<button class="nav-item" data-more="${r}">${icon(ic, 19)}${label}</button>`).join('')}
    <button class="nav-item" id="more-profile">${icon('user', 19)}My profile</button>
    <button class="nav-item" id="more-logout">${icon('logout', 19)}Log out</button>`);
  $$('[data-more]').forEach(b => b.onclick = () => { closeModal(); go(b.dataset.more); });
  $('#more-profile').onclick = () => openProfile();
  $('#more-logout').onclick = () => { closeModal(); logout(); };
}
async function renderView() {
  if (state.route === 'admin' && !(state.user && state.user.is_admin)) state.route = 'dashboard';
  const titles = { dashboard: 'Dashboard', transactions: 'Transactions', budgets: 'Budgets', categories: 'Categories',
    analytics: 'Analytics & Reports', recurring: 'Recurring Payments', goals: 'Savings Goals', settings: 'Settings',
    admin: 'Admin Panel' };
  $('#page-title').textContent = titles[state.route] || 'Vaultly';
  document.title = (titles[state.route] || 'Vaultly') + ' - Vaultly';
  const subs = { dashboard: 'Your money at a glance', transactions: 'Every rupee, accounted for',
    budgets: 'Stay inside your limits', categories: 'Organise your spending',
    analytics: 'Insights from your data', recurring: 'Automatic income & bills',
    goals: 'Save for what matters', settings: 'Make Vaultly yours',
    admin: 'Users and platform activity' };
  const subEl = $('#page-sub'); if (subEl) subEl.textContent = subs[state.route] || '';
  const view = $('#view');
  view.classList.remove('view-enter');
  view.innerHTML = skeletonHtml();
  try {
    if (state.route === 'dashboard') await viewDashboard(view);
    else if (state.route === 'transactions') await viewTransactions(view);
    else if (state.route === 'budgets') await viewBudgets(view);
    else if (state.route === 'categories') await viewCategories(view);
    else if (state.route === 'analytics') await viewAnalytics(view);
    else if (state.route === 'recurring') await viewRecurring(view);
    else if (state.route === 'goals') await viewGoals(view);
    else if (state.route === 'settings') viewSettings(view);
    else if (state.route === 'admin') await viewAdmin(view);
    void view.offsetWidth;
    view.classList.add('view-enter');
    animateCounters(view);
  } catch (err) {
    view.innerHTML = `<div class="card">${emptyState('Could not load', err.message)}</div>`;
  }
}
async function afterChange(msg) {
  await refreshMeta();
  renderShell();
  await renderView();
  if (msg) toast(msg);
}

/* ---------------- dashboard ---------------- */
async function viewDashboard(view) {
  const d = await api('GET', '/api/dashboard');
  if (d.posted_recurring) toast(`${d.posted_recurring} recurring payment(s) posted.`);
  const stat = (label, ic, color, count, format, delta) => `<div class="card stat">
    <div class="label"><span class="stat-ico" style="background:${color}1f;color:${color}">${icon(ic, 16)}</span>${label}</div>
    <div class="value" ${count === null ? '' : `data-count="${count}" data-format="${format}"`}>${count === null ? 'Not set' : ''}</div>${delta}</div>`;
  view.innerHTML = `
    <div class="grid grid-stats">
      <div class="card stat hero">
        <div class="label"><span class="stat-ico">${icon('wallet', 16)}</span>Total Balance</div>
        <div class="value" data-count="${d.balance}" data-format="money"></div>
        <span class="delta">All time · ${monthLabel(d.month)}</span>
      </div>
      ${stat('Income · ' + monthShort(d.month), 'coins', '#10b981', d.current.income, 'money', deltaHtml(d.current.income, d.previous.income))}
      ${stat('Expenses · ' + monthShort(d.month), 'bag', '#f43f5e', d.current.expenses, 'money', deltaHtml(d.current.expenses, d.previous.expenses, true))}
      ${stat('Monthly Savings', 'target', '#6366f1', d.current.savings, 'money', deltaHtml(d.current.savings, d.previous.savings))}
      ${stat('Savings Rate', 'chart', '#06b6d4', d.savings_rate, 'pct', `<span class="delta flat">of income kept</span>`)}
      ${stat('Budget Remaining', 'wallet', '#f59e0b', d.budget ? d.budget.remaining : null, 'money',
        d.budget ? `<span class="delta ${d.budget.remaining >= 0 ? 'up' : 'down'}">of ${money(d.budget.limit)} budget</span>`
                 : `<span class="delta flat"><a href="#" id="dash-set-budget">Set a budget</a></span>`)}
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card"><h3>Income vs Expenses</h3><div class="card-sub">Last 6 months</div>${barChart(d.series)}</div>
      <div class="card"><h3>Expense Breakdown</h3><div class="card-sub">${monthLabel(d.month)} by category</div>${donutChart(d.breakdown)}</div>
      <div class="card"><h3>Spending Trend</h3><div class="card-sub">Daily expenses in ${monthLabel(d.month)}</div>${lineChart(d.trend)}</div>
      <div class="card"><h3>Monthly Cash Flow</h3><div class="card-sub">Savings per month (income − expenses)</div>${cashflowChart(d.series)}</div>
    </div>
    <div class="section-head"><h2>Recent Transactions</h2>
      <button class="btn btn-ghost btn-sm" id="dash-all-tx">View all</button></div>
    <div class="card">${d.recent.length ? d.recent.map(txRow).join('')
      : emptyState('No transactions yet', 'Tap Add to record your first income or expense.')}</div>`;
  $('#dash-all-tx').onclick = () => go('transactions');
  const sb = $('#dash-set-budget'); if (sb) sb.onclick = e => { e.preventDefault(); openBudgetForm(); };
  bindTxRows(view, d.recent);
}
function bindTxRows(root, list) {
  $$('[data-tx]', root).forEach(b => b.onclick = () => {
    const tx = list.find(t => t.id == b.dataset.tx);
    if (tx) openTxDetail(tx);
  });
}

/* ---------------- transactions ---------------- */
const txFilters = { q: '', type: '', category_id: '', payment_method: '', from: '', to: '', sort: 'date_desc' };
async function viewTransactions(view) {
  const catOptions = state.categories.map(c => `<option value="${c.id}" ${txFilters.category_id == c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
  view.innerHTML = `
    <div class="filters no-print">
      <input class="grow" id="f-q" placeholder="Search title, description, notes…" value="${esc(txFilters.q)}">
      <select id="f-type"><option value="">All types</option>
        <option value="income" ${txFilters.type === 'income' ? 'selected' : ''}>Income</option>
        <option value="expense" ${txFilters.type === 'expense' ? 'selected' : ''}>Expenses</option></select>
      <select id="f-cat"><option value="">All categories</option>${catOptions}</select>
      <select id="f-pay"><option value="">All payment methods</option>
        ${PAYMENTS.map(p => `<option ${txFilters.payment_method === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <input type="date" id="f-from" value="${txFilters.from}" title="From date">
      <input type="date" id="f-to" value="${txFilters.to}" title="To date">
      <select id="f-sort">
        <option value="date_desc" ${txFilters.sort === 'date_desc' ? 'selected' : ''}>Newest first</option>
        <option value="date_asc" ${txFilters.sort === 'date_asc' ? 'selected' : ''}>Oldest first</option>
        <option value="amount_desc" ${txFilters.sort === 'amount_desc' ? 'selected' : ''}>Amount: high → low</option>
        <option value="amount_asc" ${txFilters.sort === 'amount_asc' ? 'selected' : ''}>Amount: low → high</option>
      </select>
      <button class="btn btn-ghost" id="f-export">${icon('download', 16)} CSV</button>
    </div>
    <div class="card" id="tx-list"><div class="skeleton" aria-hidden="true">${'<div class="sk sk-row"></div>'.repeat(5)}</div></div>`;
  const reload = async () => {
    const params = new URLSearchParams(Object.entries(txFilters).filter(([, v]) => v));
    const { transactions } = await api('GET', '/api/transactions?' + params);
    const inc = transactions.filter(t => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const exp = transactions.filter(t => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    $('#tx-list').innerHTML = transactions.length
      ? `<div class="row-between" style="padding-bottom:8px"><span class="muted">${transactions.length} transaction(s)</span>
         <span class="muted">In <b style="color:var(--accent)">${money(inc)}</b> · Out <b>${money(exp)}</b></span></div>`
        + transactions.map(txRow).join('')
      : emptyState('No transactions found', 'Try different filters, or add a new transaction.');
    bindTxRows($('#tx-list'), transactions);
  };
  let timer;
  $('#f-q').oninput = e => { clearTimeout(timer); timer = setTimeout(() => { txFilters.q = e.target.value; reload(); }, 300); };
  $('#f-type').onchange = e => { txFilters.type = e.target.value; reload(); };
  $('#f-cat').onchange = e => { txFilters.category_id = e.target.value; reload(); };
  $('#f-pay').onchange = e => { txFilters.payment_method = e.target.value; reload(); };
  $('#f-from').onchange = e => { txFilters.from = e.target.value; reload(); };
  $('#f-to').onchange = e => { txFilters.to = e.target.value; reload(); };
  $('#f-sort').onchange = e => { txFilters.sort = e.target.value; reload(); };
  $('#f-export').onclick = () => {
    const params = new URLSearchParams(Object.entries(txFilters).filter(([, v]) => v));
    window.location.href = '/api/transactions/export.csv?' + params;
  };
  await reload();
}
function categoryOptions(type, selectedId) {
  return state.categories.filter(c => c.type === type)
    .map(c => `<option value="${c.id}" ${c.id === selectedId ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
}
function openTxForm(tx = null, presetType = 'expense') {
  let type = tx ? tx.type : presetType;
  openModal(`<h2>${tx ? 'Edit' : 'Add'} transaction</h2>
    <div class="form-error" id="tx-error"></div>
    <div class="seg" style="margin-bottom:16px">
      <button type="button" data-type="expense" class="${type === 'expense' ? 'active' : ''}">Expense</button>
      <button type="button" data-type="income" class="${type === 'income' ? 'active' : ''}">Income</button>
    </div>
    <div class="field"><label>Title</label><input id="tx-title" placeholder="e.g. Groceries" value="${esc(tx ? tx.title : '')}"></div>
    <div class="grid grid-2" style="gap:12px">
      <div class="field"><label>Amount</label><input id="tx-amount" type="number" min="0" step="any" inputmode="decimal" placeholder="0" value="${tx ? tx.amount : ''}"></div>
      <div class="field"><label>Date</label><input id="tx-date" type="date" value="${tx ? tx.date : todayStr()}"></div>
      <div class="field"><label>Category</label><select id="tx-cat">${categoryOptions(type, tx && tx.category_id)}</select></div>
      <div class="field"><label>Payment method</label><select id="tx-pay">
        ${PAYMENTS.map(p => `<option ${tx && tx.payment_method === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>Description (optional)</label><input id="tx-desc" value="${esc(tx ? tx.description : '')}"></div>
    <div class="field"><label>Notes (optional)</label><textarea id="tx-notes" rows="2">${esc(tx ? tx.notes : '')}</textarea></div>
    <div class="actions"><button class="btn btn-ghost" id="tx-cancel">Cancel</button>
      <button class="btn btn-primary" id="tx-save" style="width:auto">${tx ? 'Save changes' : 'Add transaction'}</button></div>`);
  $$('[data-type]').forEach(b => b.onclick = () => {
    type = b.dataset.type;
    $$('[data-type]').forEach(x => x.classList.toggle('active', x === b));
    $('#tx-cat').innerHTML = categoryOptions(type, null);
  });
  $('#tx-cancel').onclick = closeModal;
  $('#tx-save').onclick = async () => {
    const body = { title: $('#tx-title').value, amount: Number($('#tx-amount').value), type,
      date: $('#tx-date').value, category_id: $('#tx-cat').value ? Number($('#tx-cat').value) : null,
      payment_method: $('#tx-pay').value, description: $('#tx-desc').value, notes: $('#tx-notes').value };
    try {
      if (tx) await api('PUT', '/api/transactions/' + tx.id, body);
      else await api('POST', '/api/transactions', body);
      closeModal();
      await afterChange(tx ? 'Transaction updated.' : 'Transaction added.');
    } catch (err) {
      const box = $('#tx-error'); box.textContent = err.message; box.classList.add('show');
    }
  };
}
function openTxDetail(tx) {
  const row = (k, v) => `<div class="setting-row"><span class="muted">${k}</span><b>${v}</b></div>`;
  openModal(`<div class="row-between"><h2 style="margin:0">${esc(tx.title)}</h2>${catBadge(tx)}</div>
    <div style="font-size:28px;font-weight:800;margin:10px 0" class="${tx.type === 'income' ? '' : ''}">
      <span style="color:${tx.type === 'income' ? 'var(--accent)' : 'var(--text)'}">${tx.type === 'income' ? '+' : '−'}${money(tx.amount)}</span></div>
    ${row('Type', tx.type === 'income' ? 'Income' : 'Expense')}
    ${row('Category', esc(tx.category_name || 'Uncategorized'))}
    ${row('Date', fmtDate(tx.date))}
    ${row('Payment method', esc(tx.payment_method))}
    ${tx.description ? row('Description', esc(tx.description)) : ''}
    ${tx.notes ? row('Notes', esc(tx.notes)) : ''}
    <div class="actions">
      <button class="btn btn-ghost" id="tx-del" style="color:var(--danger)">${icon('trash', 16)} Delete</button>
      <button class="btn btn-ghost" id="tx-edit">${icon('edit', 16)} Edit</button>
      <button class="btn btn-indigo" id="tx-close">Close</button>
    </div>`);
  $('#tx-close').onclick = closeModal;
  $('#tx-edit').onclick = () => openTxForm(tx);
  $('#tx-del').onclick = async () => {
    if (await confirmDialog('Delete transaction?', `"${tx.title}" will be permanently deleted.`)) {
      await api('DELETE', '/api/transactions/' + tx.id);
      await afterChange('Transaction deleted.');
    }
  };
}

/* ---------------- budgets ---------------- */
async function viewBudgets(view) {
  const month = view.dataset.month || monthStr();
  const { budgets } = await api('GET', '/api/budgets?month=' + month);
  const card = b => {
    const pct = Math.min(100, b.limit_amount ? (b.spent / b.limit_amount) * 100 : 0);
    const cls = pct >= 100 ? 'over' : pct >= 80 ? 'warn' : '';
    const pill = pct >= 100 ? '<span class="pill over">Over budget</span>'
      : pct >= 80 ? '<span class="pill warn">Near limit</span>' : '<span class="pill ok">On track</span>';
    const color = b.category_color || '#6366f1';
    return `<div class="card">
      <div class="row-between"><span style="display:flex;gap:10px;align-items:center">
        <span class="tx-ico" style="background:${color}22;color:${color}">${icon(b.category_icon || 'wallet', 18)}</span>
        <b>${esc(b.category_name || 'Overall budget')}</b></span>${pill}</div>
      <div class="progress ${cls}"><i style="width:${pct}%"></i></div>
      <div class="row-between"><span class="muted">${money(b.spent)} spent of ${money(b.limit_amount)}</span>
        <b>${Math.round(pct)}%</b></div>
      <div class="row-between" style="margin-top:6px">
        <span class="muted">${b.limit_amount - b.spent >= 0 ? money(b.limit_amount - b.spent) + ' remaining' : money(b.spent - b.limit_amount) + ' over'}</span>
        <span><button class="btn btn-ghost btn-sm" data-b-edit="${b.id}">Edit</button>
        <button class="btn btn-ghost btn-sm" data-b-del="${b.id}" style="color:var(--danger)">Delete</button></span></div>
    </div>`;
  };
  view.innerHTML = `
    <div class="filters no-print">
      <input type="month" id="b-month" value="${month}" style="flex:0 1 200px">
      <span style="flex:1"></span>
      <button class="btn btn-indigo" id="b-add" style="flex:0 1 auto">${icon('plus', 16)} New budget</button>
    </div>
    ${budgets.length ? `<div class="grid grid-2">${budgets.map(card).join('')}</div>`
      : `<div class="card">${emptyState('No budgets for ' + monthLabel(month), 'Set an overall or per-category monthly limit to stay on track.')}</div>`}`;
  $('#b-month').onchange = e => { view.dataset.month = e.target.value; renderView(); };
  $('#b-add').onclick = () => openBudgetForm(null, month);
  $$('[data-b-edit]', view).forEach(btn => btn.onclick = () => openBudgetForm(budgets.find(b => b.id == btn.dataset.bEdit), month));
  $$('[data-b-del]', view).forEach(btn => btn.onclick = async () => {
    if (await confirmDialog('Delete budget?', 'This budget limit will be removed.')) {
      await api('DELETE', '/api/budgets/' + btn.dataset.bDel);
      await afterChange('Budget deleted.');
    }
  });
}
function openBudgetForm(budget = null, month = monthStr()) {
  openModal(`<h2>${budget ? 'Edit' : 'New'} budget</h2>
    <div class="form-error" id="b-error"></div>
    <div class="field"><label>Month</label><input type="month" id="b-m" value="${budget ? budget.month : month}"></div>
    <div class="field"><label>Category</label><select id="b-cat">
      <option value="">Overall (all expenses)</option>${categoryOptions('expense', budget && budget.category_id)}</select></div>
    <div class="field"><label>Monthly limit</label><input type="number" id="b-limit" min="0" step="any" inputmode="decimal"
      placeholder="e.g. 50000" value="${budget ? budget.limit_amount : ''}"></div>
    <div class="actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="b-save" style="width:auto">Save budget</button></div>`);
  $('#b-save').onclick = async () => {
    try {
      await api('POST', '/api/budgets', { month: $('#b-m').value,
        category_id: $('#b-cat').value ? Number($('#b-cat').value) : null,
        limit_amount: Number($('#b-limit').value) });
      closeModal();
      await afterChange('Budget saved.');
    } catch (err) { const box = $('#b-error'); box.textContent = err.message; box.classList.add('show'); }
  };
}

/* ---------------- categories ---------------- */
async function viewCategories(view) {
  await refreshMeta();
  const group = (title, type) => `
    <div class="section-head"><h2>${title}</h2>
      <button class="btn btn-ghost btn-sm no-print" data-cat-add="${type}">${icon('plus', 14)} Add</button></div>
    <div class="grid grid-3">${state.categories.filter(c => c.type === type).map(c => `
      <div class="card"><div class="row-between">
        <span style="display:flex;gap:11px;align-items:center">
          <span class="tx-ico" style="background:${c.color}22;color:${c.color}">${icon(c.icon, 19)}</span>
          <span><b>${esc(c.name)}</b><div class="muted">${c.tx_count} transaction(s)</div></span></span>
        <span><button class="icon-btn" data-cat-edit="${c.id}" title="Edit" aria-label="Edit category">${icon('edit', 15)}</button>
        <button class="icon-btn" data-cat-del="${c.id}" title="Delete" aria-label="Delete category" style="color:var(--danger)">${icon('trash', 15)}</button></span></div>
        <div class="muted" style="margin-top:10px">This month: <b style="color:var(--text)">${money(c.month_total)}</b></div>
      </div>`).join('')}</div>`;
  view.innerHTML = group('Expense categories', 'expense') + group('Income categories', 'income');
  $$('[data-cat-add]', view).forEach(b => b.onclick = () => openCategoryForm(null, b.dataset.catAdd));
  $$('[data-cat-edit]', view).forEach(b => b.onclick = () => openCategoryForm(catById(Number(b.dataset.catEdit))));
  $$('[data-cat-del]', view).forEach(b => b.onclick = async () => {
    const c = catById(Number(b.dataset.catDel));
    if (await confirmDialog('Delete category?', `"${c.name}" will be deleted. Its transactions will become uncategorized.`)) {
      await api('DELETE', '/api/categories/' + c.id);
      await afterChange('Category deleted.');
    }
  });
}
function openCategoryForm(cat = null, presetType = 'expense') {
  let color = cat ? cat.color : COLORS[0];
  let ic = cat ? cat.icon : 'tag';
  openModal(`<h2>${cat ? 'Edit' : 'New'} category</h2>
    <div class="form-error" id="c-error"></div>
    <div class="field"><label>Name</label><input id="c-name" placeholder="e.g. Gym" value="${esc(cat ? cat.name : '')}"></div>
    ${cat ? '' : `<div class="field"><label>Type</label><select id="c-type">
      <option value="expense" ${presetType === 'expense' ? 'selected' : ''}>Expense</option>
      <option value="income" ${presetType === 'income' ? 'selected' : ''}>Income</option></select></div>`}
    <div class="field"><label>Color</label><div class="color-row" id="c-colors">
      ${COLORS.map(c => `<button type="button" class="swatch ${c === color ? 'sel' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}</div></div>
    <div class="field"><label>Icon</label><div class="color-row" id="c-icons">
      ${CAT_ICONS.map(i => `<button type="button" class="icon-btn ${i === ic ? '' : ''}" data-icon="${i}"
        style="${i === ic ? 'border-color:var(--accent);color:var(--accent)' : ''}">${icon(i, 18)}</button>`).join('')}</div></div>
    <div class="actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="c-save" style="width:auto">Save category</button></div>`);
  $$('#c-colors .swatch').forEach(s => s.onclick = () => {
    color = s.dataset.color;
    $$('#c-colors .swatch').forEach(x => x.classList.toggle('sel', x === s));
  });
  $$('#c-icons [data-icon]').forEach(s => s.onclick = () => {
    ic = s.dataset.icon;
    $$('#c-icons [data-icon]').forEach(x => x.style.cssText = x === s ? 'border-color:var(--accent);color:var(--accent)' : '');
  });
  $('#c-save').onclick = async () => {
    try {
      if (cat) await api('PUT', '/api/categories/' + cat.id, { name: $('#c-name').value, color, icon: ic });
      else await api('POST', '/api/categories', { name: $('#c-name').value, type: $('#c-type').value, color, icon: ic });
      closeModal();
      await afterChange('Category saved.');
    } catch (err) { const box = $('#c-error'); box.textContent = err.message; box.classList.add('show'); }
  };
}

/* ---------------- analytics ---------------- */
async function viewAnalytics(view) {
  const now = new Date();
  const presets = {
    week: [new Date(now - 6 * 86400000).toISOString().slice(0, 10), todayStr()],
    month: [monthStr() + '-01', todayStr()],
    year: [now.getFullYear() + '-01-01', todayStr()],
  };
  const from = view.dataset.from || presets.month[0];
  const to = view.dataset.to || presets.month[1];
  const a = await api('GET', `/api/analytics?from=${from}&to=${to}`);
  const stat = (label, ic, color, count, sub) => `<div class="card stat">
    <div class="label"><span class="stat-ico" style="background:${color}1f;color:${color}">${icon(ic, 16)}</span>${label}</div>
    <div class="value" data-count="${count}" data-format="money"></div><span class="delta flat">${sub}</span></div>`;
  view.innerHTML = `
    <div class="filters no-print">
      <button class="btn btn-ghost" data-preset="week">This week</button>
      <button class="btn btn-ghost" data-preset="month">This month</button>
      <button class="btn btn-ghost" data-preset="year">This year</button>
      <input type="date" id="a-from" value="${from}"><input type="date" id="a-to" value="${to}">
      <button class="btn btn-indigo" id="a-apply">Apply range</button>
      <button class="btn btn-ghost" id="a-csv">${icon('download', 16)} CSV</button>
      <button class="btn btn-ghost" id="a-pdf">${icon('download', 16)} PDF (print)</button>
    </div>
    <div class="grid grid-stats">
      ${stat('Income', 'coins', '#10b981', a.income, fmtDate(a.from) + ' → ' + fmtDate(a.to))}
      ${stat('Expenses', 'bag', '#f43f5e', a.expenses, a.tx_count + ' transactions')}
      ${stat('Savings', 'target', '#6366f1', a.savings, a.savings_rate + '% savings rate')}
      ${stat('Avg daily spending', 'calendar', '#f59e0b', a.avg_daily_spending, 'over ' + a.days + ' day(s)')}
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card"><h3>Income vs Expenses</h3><div class="card-sub">By month in selected range</div>
        ${a.by_month.length ? barChart(a.by_month.map(m => ({ month: m.month, income: m.income, expenses: m.expenses })))
          : emptyState('No data', 'No transactions in this range.')}</div>
      <div class="card"><h3>Category analysis</h3><div class="card-sub">Where the money went</div>
        ${donutChart(a.by_category)}</div>
    </div>
    <div class="section-head"><h2>Top spending categories</h2></div>
    <div class="card">${a.by_category.length ? a.by_category.map(c => `
      <div class="tx-row" style="cursor:default">
        <span class="tx-ico" style="background:${c.color}22;color:${c.color}">${icon(c.icon, 18)}</span>
        <span class="tx-main"><b>${esc(c.name)}</b><span>${c.count} transaction(s) · ${a.expenses ? Math.round((c.total / a.expenses) * 100) : 0}% of expenses</span></span>
        <span class="tx-amt">${money(c.total)}</span></div>`).join('')
      : emptyState('No expenses in range', 'Pick a wider date range.')}</div>`;
  $$('[data-preset]', view).forEach(b => b.onclick = () => {
    [view.dataset.from, view.dataset.to] = presets[b.dataset.preset];
    renderView();
  });
  $('#a-apply').onclick = () => { view.dataset.from = $('#a-from').value; view.dataset.to = $('#a-to').value; renderView(); };
  $('#a-csv').onclick = () => { window.location.href = `/api/transactions/export.csv?from=${from}&to=${to}`; };
  $('#a-pdf').onclick = () => window.print();
}

/* ---------------- recurring ---------------- */
async function viewRecurring(view) {
  const { recurring } = await api('GET', '/api/recurring');
  const upcoming = recurring.filter(r => r.active);
  view.innerHTML = `
    <div class="section-head" style="margin-top:0"><h2>Recurring payments</h2>
      <button class="btn btn-indigo no-print" id="r-add">${icon('plus', 16)} New recurring</button></div>
    <p class="muted" style="margin-bottom:14px">Due payments post automatically when you open the dashboard.</p>
    ${recurring.length ? `<div class="grid grid-2">${recurring.map(r => `
      <div class="card">
        <div class="row-between"><span style="display:flex;gap:11px;align-items:center">
          <span class="tx-ico" style="background:${(r.category_color || '#94a3b8')}22;color:${r.category_color || '#94a3b8'}">${icon(r.category_icon || 'repeat', 18)}</span>
          <span><b>${esc(r.title)}</b><div class="muted">${esc(r.category_name || 'Uncategorized')} · ${esc(r.payment_method)}</div></span></span>
          <span class="tx-amt ${r.type === 'income' ? 'in' : ''}">${r.type === 'income' ? '+' : '−'}${money(r.amount)}</span></div>
        <div class="row-between" style="margin-top:12px">
          <span class="muted">${icon('calendar', 14)} ${r.active ? 'Next: ' + fmtDate(r.next_date) : 'Paused'} · ${r.frequency}</span>
          <span><button class="btn btn-ghost btn-sm" data-r-edit="${r.id}">Edit</button>
          <button class="btn btn-ghost btn-sm" data-r-del="${r.id}" style="color:var(--danger)">Delete</button></span></div>
      </div>`).join('')}</div>`
      : `<div class="card">${emptyState('No recurring payments', 'Add rent, subscriptions or salary to automate them.')}</div>`}
    ${upcoming.length ? `<div class="section-head"><h2>Upcoming schedule</h2></div>
      <div class="card">${upcoming.slice().sort((x, y) => x.next_date.localeCompare(y.next_date)).map(r => `
        <div class="tx-row" style="cursor:default">${catBadge(r)}
          <span class="tx-main"><b>${esc(r.title)}</b><span>Due ${fmtDate(r.next_date)} · repeats ${r.frequency}</span></span>
          <span class="tx-amt ${r.type === 'income' ? 'in' : ''}">${r.type === 'income' ? '+' : '−'}${money(r.amount)}</span></div>`).join('')}</div>` : ''}`;
  $('#r-add').onclick = () => openRecurringForm();
  $$('[data-r-edit]', view).forEach(b => b.onclick = () => openRecurringForm(recurring.find(r => r.id == b.dataset.rEdit)));
  $$('[data-r-del]', view).forEach(b => b.onclick = async () => {
    if (await confirmDialog('Delete recurring payment?', 'Future automatic postings will stop. Past transactions stay.')) {
      await api('DELETE', '/api/recurring/' + b.dataset.rDel);
      await afterChange('Recurring payment deleted.');
    }
  });
}
function openRecurringForm(r = null) {
  let type = r ? r.type : 'expense';
  openModal(`<h2>${r ? 'Edit' : 'New'} recurring payment</h2>
    <div class="form-error" id="r-error"></div>
    <div class="seg" style="margin-bottom:16px">
      <button type="button" data-rtype="expense" class="${type === 'expense' ? 'active' : ''}">Expense</button>
      <button type="button" data-rtype="income" class="${type === 'income' ? 'active' : ''}">Income</button></div>
    <div class="field"><label>Title</label><input id="r-title" placeholder="e.g. Netflix" value="${esc(r ? r.title : '')}"></div>
    <div class="grid grid-2" style="gap:12px">
      <div class="field"><label>Amount</label><input id="r-amount" type="number" min="0" step="any" inputmode="decimal" value="${r ? r.amount : ''}"></div>
      <div class="field"><label>Frequency</label><select id="r-freq">
        ${['daily', 'weekly', 'monthly', 'yearly'].map(f => `<option ${r && r.frequency === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div class="field"><label>${r ? 'Next date' : 'Start date'}</label><input type="date" id="r-date" value="${r ? r.next_date : todayStr()}"></div>
      <div class="field"><label>Category</label><select id="r-cat">${categoryOptions(type, r && r.category_id)}</select></div>
      <div class="field"><label>Payment method</label><select id="r-pay">
        ${PAYMENTS.map(p => `<option ${r && r.payment_method === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      ${r ? `<div class="field"><label>Status</label><select id="r-active">
        <option value="1" ${r.active ? 'selected' : ''}>Active</option>
        <option value="0" ${!r.active ? 'selected' : ''}>Paused</option></select></div>` : ''}
    </div>
    <div class="actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="r-save" style="width:auto">Save</button></div>`);
  $$('[data-rtype]').forEach(b => b.onclick = () => {
    type = b.dataset.rtype;
    $$('[data-rtype]').forEach(x => x.classList.toggle('active', x === b));
    $('#r-cat').innerHTML = categoryOptions(type, null);
  });
  $('#r-save').onclick = async () => {
    const body = { title: $('#r-title').value, amount: Number($('#r-amount').value), type,
      frequency: $('#r-freq').value, next_date: $('#r-date').value,
      category_id: $('#r-cat').value ? Number($('#r-cat').value) : null, payment_method: $('#r-pay').value };
    if (r) body.active = $('#r-active').value === '1';
    try {
      if (r) await api('PUT', '/api/recurring/' + r.id, body);
      else await api('POST', '/api/recurring', body);
      closeModal();
      await afterChange('Recurring payment saved.');
    } catch (err) { const box = $('#r-error'); box.textContent = err.message; box.classList.add('show'); }
  };
}

/* ---------------- goals ---------------- */
async function viewGoals(view) {
  const { goals } = await api('GET', '/api/goals');
  view.innerHTML = `
    <div class="section-head" style="margin-top:0"><h2>Savings goals</h2>
      <button class="btn btn-indigo no-print" id="g-add">${icon('plus', 16)} New goal</button></div>
    ${goals.length ? `<div class="grid grid-2">${goals.map(g => {
      const pct = Math.min(100, g.target_amount ? (g.saved_amount / g.target_amount) * 100 : 0);
      return `<div class="card">
        <div class="row-between"><span style="display:flex;gap:11px;align-items:center">
          <span class="tx-ico" style="background:${g.color}22;color:${g.color}">${icon(g.icon || 'target', 19)}</span>
          <span><b>${esc(g.name)}</b><div class="muted">${g.target_date ? 'By ' + fmtDate(g.target_date) : 'No deadline'}</div></span></span>
          ${pct >= 100 ? '<span class="pill ok">Reached</span>' : `<b>${Math.round(pct)}%</b>`}</div>
        <div class="progress"><i style="width:${pct}%;background:${g.color}"></i></div>
        <div class="row-between"><span class="muted">${money(g.saved_amount)} saved of ${money(g.target_amount)}</span>
          <span class="muted">${money(Math.max(0, g.target_amount - g.saved_amount))} to go</span></div>
        <div class="row-between" style="margin-top:12px">
          <button class="btn btn-indigo btn-sm" data-g-fund="${g.id}">${icon('plus', 14)} Add funds</button>
          <span><button class="btn btn-ghost btn-sm" data-g-edit="${g.id}">Edit</button>
          <button class="btn btn-ghost btn-sm" data-g-del="${g.id}" style="color:var(--danger)">Delete</button></span></div>
      </div>`;
    }).join('')}</div>`
      : `<div class="card">${emptyState('No savings goals yet', 'Create a goal for a phone, trip, or emergency fund.')}</div>`}`;
  $('#g-add').onclick = () => openGoalForm();
  $$('[data-g-edit]', view).forEach(b => b.onclick = () => openGoalForm(goals.find(g => g.id == b.dataset.gEdit)));
  $$('[data-g-del]', view).forEach(b => b.onclick = async () => {
    if (await confirmDialog('Delete goal?', 'This savings goal will be removed.')) {
      await api('DELETE', '/api/goals/' + b.dataset.gDel);
      await afterChange('Goal deleted.');
    }
  });
  $$('[data-g-fund]', view).forEach(b => b.onclick = () => {
    const g = goals.find(x => x.id == b.dataset.gFund);
    openModal(`<h2>Add funds: ${esc(g.name)}</h2>
      <div class="field"><label>Amount</label><input type="number" id="gf-amount" min="0" step="any" inputmode="decimal" placeholder="0"></div>
      <div class="actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="gf-save" style="width:auto">Add funds</button></div>`);
    $('#gf-save').onclick = async () => {
      try {
        await api('POST', `/api/goals/${g.id}/add-funds`, { amount: Number($('#gf-amount').value) });
        closeModal();
        await afterChange('Funds added to goal.');
      } catch (err) { toast(err.message, true); }
    };
  });
}
function openGoalForm(g = null) {
  let color = g ? g.color : COLORS[0];
  openModal(`<h2>${g ? 'Edit' : 'New'} savings goal</h2>
    <div class="form-error" id="g-error"></div>
    <div class="field"><label>Goal name</label><input id="g-name" placeholder="e.g. New phone" value="${esc(g ? g.name : '')}"></div>
    <div class="grid grid-2" style="gap:12px">
      <div class="field"><label>Target amount</label><input type="number" id="g-target" min="0" step="any" inputmode="decimal" value="${g ? g.target_amount : ''}"></div>
      <div class="field"><label>Already saved</label><input type="number" id="g-saved" min="0" step="any" inputmode="decimal" value="${g ? g.saved_amount : 0}"></div>
      <div class="field"><label>Target date (optional)</label><input type="date" id="g-date" value="${g && g.target_date ? g.target_date : ''}"></div>
    </div>
    <div class="field"><label>Color</label><div class="color-row" id="g-colors">
      ${COLORS.map(c => `<button type="button" class="swatch ${c === color ? 'sel' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}</div></div>
    <div class="actions"><button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" id="g-save" style="width:auto">Save goal</button></div>`);
  $$('#g-colors .swatch').forEach(s => s.onclick = () => {
    color = s.dataset.color;
    $$('#g-colors .swatch').forEach(x => x.classList.toggle('sel', x === s));
  });
  $('#g-save').onclick = async () => {
    const body = { name: $('#g-name').value, target_amount: Number($('#g-target').value),
      saved_amount: Number($('#g-saved').value || 0), target_date: $('#g-date').value || null, color, icon: 'target' };
    try {
      if (g) await api('PUT', '/api/goals/' + g.id, body);
      else await api('POST', '/api/goals', body);
      closeModal();
      await afterChange('Goal saved.');
    } catch (err) { const box = $('#g-error'); box.textContent = err.message; box.classList.add('show'); }
  };
}

/* ---------------- admin ---------------- */
async function viewAdmin(view) {
  const [stats, data] = await Promise.all([api('GET', '/api/admin/stats'), api('GET', '/api/admin/users')]);
  const users = data.users;
  const stat = (label, ic, color, count, sub) => `<div class="card stat">
    <div class="label"><span class="stat-ico" style="background:${color}1f;color:${color}">${icon(ic, 16)}</span>${label}</div>
    <div class="value" data-count="${count}" data-format="num"></div><span class="delta flat">${sub}</span></div>`;
  const userRow = u => {
    const initials = u.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    return `<tr>
      <td><span class="admin-user"><span class="avatar avatar-sm">${esc(initials)}</span>
        <span class="admin-user-who"><b>${esc(u.name)}</b>${u.is_admin ? ' <span class="pill ok">Admin</span>' : ''}
        <span>${esc(u.email)}</span></span></span></td>
      <td>${u.created_at ? fmtDate(String(u.created_at).slice(0, 10)) : ''}</td>
      <td class="num"><b>${Number(u.transaction_count).toLocaleString()}</b></td></tr>`;
  };
  view.innerHTML = `
    <div class="grid grid-stats">
      ${stat('Total users', 'user', '#6366f1', stats.total_users, 'registered accounts')}
      ${stat('New today', 'calendar', '#10b981', stats.users_today, stats.users_7d + ' in last 7 days')}
      ${stat('New in 30 days', 'chart', '#06b6d4', stats.users_30d, 'recent signups')}
      ${stat('Transactions', 'list', '#f59e0b', stats.total_transactions, 'across all users')}
      ${stat('Budgets', 'wallet', '#8b5cf6', stats.total_budgets, stats.total_goals + ' savings goals')}
      ${stat('Recurring', 'repeat', '#f43f5e', stats.total_recurring, 'automatic payments')}
    </div>
    <div class="section-head"><h2>All users (${users.length})</h2></div>
    <div class="filters no-print">
      <input class="grow" id="admin-search" placeholder="Search by name or email..." autocomplete="off">
    </div>
    <div class="card" style="padding:6px 20px">
      ${users.length ? `<div class="table-wrap"><table class="admin-table">
        <thead><tr><th>User</th><th>Joined</th><th class="num">Transactions</th></tr></thead>
        <tbody id="admin-users-body">${users.map(userRow).join('')}</tbody></table></div>
        <div class="empty" id="admin-no-results" style="display:none"><b>No users match your search</b>Try a different name or email.</div>`
        : emptyState('No users yet', 'Registered users will appear here.')}
    </div>`;
  const search = $('#admin-search');
  if (search) search.oninput = () => {
    const q = search.value.trim().toLowerCase();
    const filtered = users.filter(u => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    $('#admin-users-body').innerHTML = filtered.map(userRow).join('');
    $('#admin-no-results').style.display = filtered.length ? 'none' : '';
  };
}

/* ---------------- settings ---------------- */
function viewSettings(view) {
  const s = state.settings;
  const toggle = (id, label, sub, on) => `<div class="setting-row"><div><b>${label}</b><div class="muted">${sub}</div></div>
    <span class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></span></div>`;
  view.innerHTML = `<div class="grid grid-2">
    <div class="card"><h3>Profile</h3><div class="card-sub">Your account details</div>
      <div class="field"><label>Name</label><input id="s-name" value="${esc(state.user.name)}"></div>
      <div class="field"><label>Email</label><input value="${esc(state.user.email)}" disabled></div>
      <button class="btn btn-indigo" id="s-profile-save">Save profile</button>
      <div class="setting-row" style="margin-top:14px"><div><b>Log out</b><div class="muted">End this session on this device</div></div>
        <button class="btn btn-ghost" id="s-logout">${icon('logout', 15)} Log out</button></div>
    </div>
    <div class="card"><h3>Preferences</h3><div class="card-sub">Currency, dates and theme</div>
      <div class="setting-row"><div><b>Currency</b><div class="muted">Used across the whole app</div></div>
        <select id="s-currency">${CURRENCIES.map(c => `<option ${s.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div class="setting-row"><div><b>Date format</b></div>
        <select id="s-datefmt">${['DD MMM YYYY', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']
          .map(f => `<option ${s.date_format === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
      <div class="setting-row"><div><b>Theme</b></div>
        <select id="s-theme"><option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light</option>
          <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark</option></select></div>
    </div>
    <div class="card"><h3>Notifications</h3><div class="card-sub">Choose what Vaultly alerts you about</div>
      ${toggle('s-n-budget', 'Budget warnings', 'At 80% and when a budget is exceeded', s.notify_budget)}
      ${toggle('s-n-recurring', 'Upcoming recurring payments', 'Due within the next 7 days', s.notify_recurring)}
      ${toggle('s-n-goals', 'Savings goal milestones', 'At 50%, 75% and 100% saved', s.notify_goals)}
    </div>
    <div class="card"><h3>Phone app</h3><div class="card-sub">Use Vaultly like a mobile app</div>
      <p class="muted" style="margin-bottom:12px">Open this site in Chrome on Android, tap the <b>⋮ menu → Add to Home screen</b>.
      On iPhone, tap <b>Share → Add to Home Screen</b>. Vaultly then opens full-screen from your home screen,
      with the same account and data.</p>
      <button class="btn btn-ghost" id="s-install">Add to Home Screen</button>
    </div>
  </div>`;
  const saveSettings = async patch => {
    const data = await api('PUT', '/api/settings', patch);
    state.settings = data.settings;
    applyTheme();
    toast('Settings saved.');
  };
  $('#s-profile-save').onclick = async () => {
    try {
      const data = await api('PUT', '/api/profile', { name: $('#s-name').value });
      state.user = data.user;
      renderShell(); renderView();
      toast('Profile updated.');
    } catch (err) { toast(err.message, true); }
  };
  $('#s-logout').onclick = logout;
  $('#s-currency').onchange = e => saveSettings({ currency: e.target.value }).then(() => renderView());
  $('#s-datefmt').onchange = e => saveSettings({ date_format: e.target.value }).then(() => renderView());
  $('#s-theme').onchange = e => { localStorage.setItem('vaultly-theme', e.target.value); saveSettings({ theme: e.target.value }).then(() => renderShell()).then(() => renderView()); };
  $('#s-n-budget').onchange = e => saveSettings({ notify_budget: e.target.checked });
  $('#s-n-recurring').onchange = e => saveSettings({ notify_recurring: e.target.checked });
  $('#s-n-goals').onchange = e => saveSettings({ notify_goals: e.target.checked });
  $('#s-install').onclick = async () => {
    if (window.__vaultlyInstall) { window.__vaultlyInstall.prompt(); }
    else toast('Use your browser menu: Add to Home screen.');
  };
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__vaultlyInstall = e; });
window.closeModal = closeModal;

/* ---------------- boot ---------------- */
(async function boot() {
  applyTheme();
  const resetToken = new URLSearchParams(location.search).get('reset_token');
  if (resetToken) {
    history.replaceState(null, '', location.pathname);
    renderAuth('reset', { token: resetToken });
    return;
  }
  try {
    const data = await api('GET', '/api/auth/me');
    state.user = data.user; state.settings = data.settings;
    applyTheme();
    await enterApp();
  } catch (_) {
    renderAuth('login');
  }
})();
