'use strict';
const $ = (s, r = document) => r.querySelector(s), app = $('#app'), dlg = $('#dlg');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const P = c => (c < 0 ? '-' : '') + '₱' + (Math.abs(c) / 100).toLocaleString('en-PH', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const peso = c => `<span class="num">${P(c)}</span>`;
const uid = () => crypto.randomUUID();
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
// "160", "1,200.50" -> centavos; '' -> null; invalid -> NaN
const cents = s => { s = String(s).replace(/[,₱\s]/g, ''); return s === '' ? null : /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(s * 100) : NaN; };
const show = c => c == null ? '' : String(c / 100);
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fd = d => { const x = new Date(d); return `${DAY[x.getUTCDay()]}, ${MON[x.getUTCMonth()]} ${x.getUTCDate()}`; };
const addDay = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const manila = () => new Date(Date.now() + 288e5).toISOString();
const today = () => manila().slice(0, 10);
const ampm = t => t ? `${(+t.slice(0, 2) + 11) % 12 + 1}:${t.slice(3)} ${+t.slice(0, 2) < 12 ? 'AM' : 'PM'}` : '';
function period(d) {
  const m = d.slice(0, 8), first = +d.slice(8) <= 15, [y, mo] = d.split('-').map(Number);
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return { from: m + (first ? '01' : '16'), to: m + (first ? '15' : last), label: `${MON[mo - 1]} ${first ? '1–15' : '16–' + last}, ${y}` };
}

let B = null, S = { grp: 'staff', per: null, day: null, range: 'kinsenas', enc: null, q: '', cat: '', w: null, setup: 'people' }, V = {}, seq = 0;
const name = p => esc(p?.name), person = id => B.people.find(p => p.id === id);

async function api(path, body) {
  let r, d;
  try {
    r = await fetch('/api/' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
    d = await r.json();
  } catch { throw new Error('No signal. Not saved yet. Try again.'); }
  if (r.status === 401 && path !== 'login') { login(); throw new Error('PIN required.'); }
  if (!r.ok) throw new Error(d.error || 'Something went wrong.');
  return d;
}
let tt;
function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = bad ? 'bad' : ''; clearTimeout(tt); tt = setTimeout(() => t.textContent = '', bad ? 5000 : 2500); }
const boot = async () => { B = await api('boot'); };

// ---------- shell ----------
const ICON = {
  utang: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  sales: '<path d="M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2"/>',
  carwash: '<path d="M4 17v-4l2-5h12l2 5v4zM4 13h16M7 17v2M17 17v2M8 2v2M12 2v2M16 2v2"/>',
  kwenta: '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
  setup: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
};
const tabs = cur => `<nav class="tabs">${[['utang', 'Debts'], ['sales', 'Sales'], ['carwash', 'Car Wash'], ['kwenta', 'Reports'], ['setup', 'Setup']].map(([k, l]) => `<a href="#/${k}"${k === cur ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${l}</a>`).join('')}</nav>`;
const page = (title, body, { tab, back } = {}) => { app.className = ''; app.innerHTML = `<header class="top">${back ? `<button class="back" data-a="go" data-to="${back}" aria-label="Back">‹</button>` : ''}<h1>${title}</h1></header><main>${body}</main>${tab ? tabs(tab) : ''}`; };
const seg = (a, cur, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const go = h => { if (location.hash === h) route(); else location.hash = h; };

function login() {
  B = null; if (dlg.open) dlg.close(); app.className = '';
  app.innerHTML = `<form class="login" data-f="login"><img src="/icon-192.png" alt=""><h1>Lola's Ledger</h1><p class="mute">Enter your 6-digit PIN</p><input name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" aria-label="PIN" required><p class="err"></p><button class="btn go wide">Log in</button></form>`;
}

async function route() {
  const n = ++seq, [, r = 'utang', id] = location.hash.split('/');
  if (dlg.open) dlg.close();
  try {
    if (!B) await boot();
    if (n !== seq) return;
    if (r === 'tao' && person(id)) {
      const per = S.per ||= period(today()), d = await api(`person?id=${id}&from=${per.from}&to=${per.to}`);
      if (n === seq) { V = { id, d }; personPage(); }
    } else if (r === 'encode' && person(id)) { S.q = ''; encodePage(id); }
    else if (r === 'sales') {
      const day = S.sday || today(), d = await api('sales?date=' + day);
      if (n === seq) salesPage(day, d.sales);
    } else if (r === 'newsale') { S.q = ''; salePage(); }
    else if (r === 'invoice') { const d = await api('sale?id=' + id); if (n === seq) { V = { sale: d }; invoicePage(); } }
    else if (r === 'carwash') {
      const day = S.day || today(), d = await api('day?date=' + day);
      if (n === seq) { V = { day, d }; dayPage(); }
    } else if (r === 'wash') washPage();
    else if (r === 'kwenta') {
      const R = range(), d = await api(`summary?from=${R.from}&to=${R.to}`);
      if (n === seq) kwentaPage(R, d);
    } else if (r === 'setup') setupPage();
    else utangPage();
    window.scrollTo(0, 0);
  } catch (e) {
    if (n !== seq || $('.login')) return;
    page('Lola\'s Ledger', `<div class="empty"><p>${esc(e.message)}</p><div class="actions"><button class="btn go" data-a="retry">Try again</button></div></div>`, { tab: r });
  }
}
const refresh = async () => { await boot(); await route(); };

// ---------- utang ----------
function utangPage() {
  const list = B.people.filter(p => p.grp === S.grp && (p.active || p.balance));
  page('Store debts', seg('grp', S.grp, [['staff', 'Lot for Less'], ['boy', 'Car wash boys']]) +
    (list.length ? `<div class="list"><div class="sum big"><span>All debts</span><span class="red">${peso(sum(list, p => Math.max(0, p.balance)))}</span></div>` +
      list.map(p => `<button class="item" data-a="go" data-to="#/tao/${p.id}"><b class="grow">${name(p)}</b><span class="${p.balance > 0 ? 'red' : 'grn'}">${peso(p.balance)}</span><span aria-hidden="true">›</span></button>`).join('') + '</div>'
      : `<p class="empty">No names here yet. Add the first person.</p>`) +
    `<button class="btn ${list.length ? '' : 'go'} wide" data-a="edit" data-t="people" data-grp="${S.grp}">+ Add person</button>`, { tab: 'utang' });
}
const groupBy = (a, k) => { const m = new Map(); for (const x of a) m.has(x[k]) ? m.get(x[k]).push(x) : m.set(x[k], [x]); return [...m]; };
const datebar = (a, mid) => `<div class="datebar"><button data-a="${a}" data-v="-1" aria-label="Previous">‹</button><div class="mid">${mid}</div><button data-a="${a}" data-v="1" aria-label="Next">›</button></div>`;

function statement() {
  const { d } = V, u = sum(d.utang, x => x.qty * x.price), b = sum(d.payments, x => x.amount);
  return { u, b, end: d.prev + u - b };
}
function personPage() {
  const p = person(V.id), { d } = V, t = statement();
  page(name(p), `<div class="list"><div class="sum big"><span>Owes now</span><span class="${d.balance > 0 ? 'red' : 'grn'}">${peso(d.balance)}</span></div></div>
  <div class="actions"><button class="btn go" data-a="go" data-to="#/encode/${p.id}">+ Add debt</button><button class="btn" data-a="pay">Record payment</button></div>
  ${datebar('per', S.per.label)}
  <div class="list">
    <div class="sum"><span>Previous balance</span>${peso(d.prev)}</div>
    ${groupBy(d.utang, 'date').map(([day, xs]) => `<div><div class="dayh"><span>${fd(day)}</span>${peso(sum(xs, x => x.qty * x.price))}</div>${xs.map(x => `<div class="item"><span class="grow">${x.qty} × ${esc(x.name)}</span>${peso(x.qty * x.price)}<button class="x" data-a="del" data-k="utang-del" data-id="${x.id}" data-n="${esc(x.qty + ' × ' + x.name)}" aria-label="Delete ${esc(x.name)}">×</button></div>`).join('')}</div>`).join('') || '<p class="empty">No debts in this period.</p>'}
    ${d.payments.map(x => `<div class="item grn"><span class="grow">${x.payout_id ? 'Deducted from pay' : 'Payment'}, ${fd(x.date)}</span>${peso(-x.amount)}${x.payout_id ? '' : `<button class="x" data-a="del" data-k="pay-del" data-id="${x.id}" data-n="payment of ${P(x.amount)}" aria-label="Delete payment">×</button>`}</div>`).join('')}
    <div class="sum"><span>Added this period</span>${peso(t.u)}</div>
    <div class="sum big"><span>Total owed</span>${peso(t.end)}</div>
  </div>
  <div class="actions"><button class="btn" data-a="share">Send this list</button><button class="btn" data-a="print">Print</button></div>`, { back: '#/utang', tab: 'utang' });
}
function shareText() {
  const { d } = V, t = statement();
  return [`DEBT: ${person(V.id).name}`, S.per.label, '', d.prev ? `Previous balance: ${P(d.prev)}` : null,
    ...groupBy(d.utang, 'date').flatMap(([day, xs]) => [fd(day), ...xs.map(x => `  ${x.qty} × ${x.name} = ${P(x.qty * x.price)}`)]),
    ...d.payments.map(x => `${x.payout_id ? 'Deducted from pay' : 'Payment'} ${fd(x.date)}: ${P(-x.amount)}`), '', `TOTAL OWED: ${P(t.end)}`].filter(x => x !== null).join('\n');
}

// The unsaved cart lives on the phone so a call or a closed tab does not lose it.
const cart = id => { try { return JSON.parse(localStorage.getItem('cart-' + id)) || []; } catch { return []; } };
const setCart = (id, c) => c.length ? localStorage.setItem('cart-' + id, JSON.stringify(c)) : localStorage.removeItem('cart-' + id);
function encodePage(id) {
  V = { id }; S.enc ||= today();
  page('+ Add debt: ' + name(person(id)), `<label>Date on the paper<input type="date" data-c="enc" value="${S.enc}" max="${today()}"></label>
  ${picker}`, { back: '#/tao/' + id });
  prods(); cartBox();
}
// Known categories keep this order; ones Lola types herself follow.
const CATS = ['Meals', 'Drinks', 'Junk food', 'Bread & sweets', 'Noodles & canned', 'Cooking', 'Cigarettes', 'Soap & toiletries'];
const cats = () => { const have = new Set(B.products.map(p => p.cat).filter(Boolean)); return [...CATS.filter(c => have.has(c)), ...[...have].filter(c => !CATS.includes(c)).sort()]; };
const picker = '<input type="search" data-i="prod" placeholder="Search items" aria-label="Search items"><div class="chips slide" id="cats"></div><div class="grid" id="prods"></div><div id="cart"></div>';
function prods() {
  const q = S.q.trim().toLowerCase(), c = cart(V.id), cs = cats();
  if (!cs.includes(S.cat)) S.cat = '';
  const box = $('#cats'), x = box.scrollLeft;
  box.innerHTML = ['', ...cs].map(k => `<button data-a="cat" data-v="${esc(k)}" aria-pressed="${!q && k === S.cat}">${esc(k) || 'All'}</button>`).join('');
  box.scrollLeft = x;
  $('#prods').innerHTML = B.products.filter(p => q ? p.name.toLowerCase().includes(q) : !S.cat || p.cat === S.cat).map(p => `<button class="tile${c.some(x => x.product_id === p.id) ? ' on' : ''}" data-a="add" data-id="${p.id}">${esc(p.name)}<small class="num">${p.price == null ? 'No price' : P(p.price)}</small></button>`).join('') +
    `<button class="tile" data-a="other"><b>+ Other item</b></button>`;
}
function cartBox() {
  const c = cart(V.id); app.className = c.length ? 'cart' : '';
  $('#cart').innerHTML = c.length ? `<div class="cartbox"><ul>${c.map((x, i) => `<li><button class="grow cp" data-a="cprice" data-i="${i}" aria-label="Change price of ${esc(x.name)}">${esc(x.name)}<br><span class="mute num">${P(x.price)} each ✎</span></button><button class="qty" data-a="qty" data-i="${i}" data-v="-1" aria-label="One less ${esc(x.name)}">−</button><b class="num">${x.qty}</b><button class="qty" data-a="qty" data-i="${i}" data-v="1" aria-label="One more ${esc(x.name)}">+</button></li>`).join('')}</ul><button class="btn go wide" data-a="${V.id === 'sale' ? 'paysale' : 'saveutang'}">${V.id === 'sale' ? 'Take payment' : 'Save'} ${P(sum(c, x => x.price * x.qty))}</button></div>` : '';
}
function addCart(p, price) {
  const c = cart(V.id), f = c.find(x => x.product_id === p.id && x.price === price);
  if (f) f.qty++; else c.push({ id: uid(), product_id: p.id, name: p.name, price, qty: 1 });
  setCart(V.id, c); prods(); cartBox();
}

// ---------- sales to walk-in customers ----------
const invNo = n => 'No. ' + String(n).padStart(5, '0');
function salesPage(day, list) {
  const ok = list.filter(x => !x.voided);
  page('Store sales', `${datebar('sday', `<label class="mid">${day === today() ? 'Today' : fd(day)}<input type="date" data-c="sday" value="${day}" max="${today()}"></label>`)}
  <button class="btn go wide" data-a="go" data-to="#/newsale">+ New sale</button>
  ${list.length ? `<div class="list" id="sales"><div class="sum big"><span>Total sales</span>${peso(sum(ok, x => x.total))}</div>${list.map(x => `<button class="item" data-a="go" data-to="#/invoice/${x.id}"><span class="grow"><b>${x.customer ? esc(x.customer) : 'Customer'}</b><br><span class="mute">${[invNo(x.no), ampm(x.time)].filter(Boolean).join(' · ')}</span></span>${x.voided ? '<span class="mute">Cancelled</span>' : peso(x.total)}<span aria-hidden="true">›</span></button>`).join('')}</div>` : '<p class="empty">No sales recorded for this day.</p>'}`, { tab: 'sales' });
}
function salePage() {
  V = { id: 'sale' };
  page('New sale', `<p class="mute">${fd(S.sday || today())}</p>${picker}`, { back: '#/sales' });
  prods(); cartBox();
}
function invoicePage() {
  const s = V.sale, { shop_name, shop_info } = B.settings;
  page('Invoice', `<div class="inv"><h2>${esc(shop_name)}</h2>${shop_info ? `<p>${esc(shop_info)}</p>` : ''}<p class="ttl">INVOICE${s.voided ? ' (CANCELLED)' : ''}</p>
  <div class="ln"><span>${invNo(s.no)}</span><span>${fd(s.date)}, ${s.date.slice(0, 4)}</span></div><div class="ln"><span>${s.customer ? 'Customer: ' + esc(s.customer) : ''}</span><span>${ampm(s.time)}</span></div><hr>
  ${s.items.map(i => `<div class="ln"><span>${esc(i.name)}<br>${i.qty} × ${peso(i.price)}</span>${peso(i.qty * i.price)}</div>`).join('')}<hr>
  <div class="ln tot"><span>TOTAL</span>${peso(s.total)}</div><div class="ln"><span>Cash</span>${peso(s.cash)}</div><div class="ln"><span>Change</span>${peso(s.cash - s.total)}</div><hr><p>Thank you!</p><p class="fine">This is not an official BIR invoice.</p></div>
  <div class="actions"><button class="btn go" data-a="print">Print</button><button class="btn" data-a="shareinv">Send</button><button class="btn" data-a="go" data-to="#/newsale">+ New sale</button></div>
  ${s.voided ? '' : `<button class="btn del wide noprint" data-a="voidsale">Cancel this sale</button>`}`, { back: '#/sales', tab: 'sales' });
}

// ---------- car wash ----------
function dayPage() {
  const { d, day } = V, all = [...d.earlier, ...d.washes], ids = new Set([...all, ...d.payouts].map(w => w.person_id));
  const boys = B.people.filter(p => ids.has(p.id)), pct = B.settings.pct;
  page('Car Wash', `${datebar('day', `<label class="mid">${day === today() ? 'Today' : fd(day)}<input type="date" data-c="day" value="${day}" max="${today()}"></label>`)}
  <button class="btn go wide" data-a="newwash">+ Add washed vehicle</button>
  ${boys.map(p => {
    const today_ = d.washes.filter(w => w.person_id === p.id), old = d.earlier.filter(w => w.person_id === p.id), unpaid = [...old, ...today_.filter(w => !w.payout_id)], due = sum(unpaid, w => w.share);
    return `<div class="list"><div class="dayh"><span>${name(p)}</span><span class="mute">${today_.length} vehicle(s)</span></div>
    ${old.length ? `<div class="sum"><span>Unpaid from earlier days (${old.length} vehicle(s))</span>${peso(sum(old, w => w.share))}</div>` : ''}
    ${today_.map(w => `<div class="item"><span class="grow"><b>${esc(w.vehicle)}</b>${JSON.parse(w.addons).map(a => ' + ' + esc(a.name)).join('')}<br><span class="mute">${[ampm(w.time), w.note && esc(w.note), 'price ' + P(w.price + w.addon_total)].filter(Boolean).join(' · ')}</span></span><b>${peso(w.share)}</b>${w.payout_id ? '' : `<button class="x" data-a="del" data-k="wash-del" data-id="${w.id}" data-n="${esc(w.vehicle)}" aria-label="Delete ${esc(w.vehicle)}">×</button>`}</div>`).join('')}
    ${d.payouts.filter(x => x.person_id === p.id).map(x => `<div class="item"><span class="grow"><span class="tag">✓ Paid ${P(x.gross - x.deduct)}</span><br><span class="mute">Pay ${P(x.gross)}${x.deduct ? `, debt deducted ${P(x.deduct)}` : ''}</span></span><button class="btn" data-a="undo" data-id="${x.id}">Undo</button></div>`).join('')}
    ${unpaid.length ? `<div class="sum big"><span>Pay</span>${peso(due)}</div><div class="item"><span class="grow">${p.balance > 0 ? `Store debt: <b class="red">${peso(p.balance)}</b>` : 'No debt'}</span><button class="btn" data-a="payout" data-id="${p.id}">Pay now</button></div>` : ''}</div>`;
  }).join('') || '<p class="empty">No washes recorded for this day.</p>'}
  ${d.washes.length ? `<div class="list"><div class="sum"><span>Car wash income</span>${peso(sum(d.washes, w => w.price + w.addon_total))}</div><div class="sum"><span>Boys' share (${pct}%)</span>${peso(sum(d.washes, w => w.share))}</div><div class="sum big"><span>Lola keeps</span>${peso(sum(d.washes, w => w.price + w.addon_total - w.share))}</div></div>` : ''}`, { tab: 'carwash' });
}
const vname = v => v.brand === 'Other' ? v.model : `${v.brand} ${v.model}`;
const vprice = v => v.price ?? B.types.find(t => t.id === v.type)?.price ?? null;
function washPage() {
  const day = S.day || today();
  const w = S.w ||= { id: uid(), person_id: S.lastBoy || null, v: null, pk: null, price: '', adds: {}, note: '', time: day === today() ? manila().slice(11, 16) : '', q: '', remember: true };
  const boys = B.people.filter(p => p.grp === 'boy' && p.active);
  page('Washed vehicle', `<p class="mute">${fd(day)}</p><span class="lbl">Who washed it?</span><div class="chips">${boys.map(p => `<button data-a="wboy" data-id="${p.id}" aria-pressed="${p.id === w.person_id}">${name(p)}</button>`).join('')}<button data-a="edit" data-t="people" data-grp="boy">+ New</button></div>
  <span class="lbl">Which vehicle?</span>${w.v ? `<div class="list"><div class="item"><b class="grow">${esc(vname(w.v))}</b><button class="btn" data-a="wclear">Change</button></div></div>
  <span class="lbl">Which service?</span><div class="chips">${[{ id: '', name: 'Regular wash' }, ...B.packages].map(k => `<button data-a="wpack" data-id="${k.id}" aria-pressed="${k.id === (w.pk || '')}">${esc(k.name)}${k.price != null ? ' ' + peso(k.price) : ''}</button>`).join('')}</div>
  <label>Price<input inputmode="decimal" data-i="wprice" value="${esc(w.price)}" placeholder="0"></label><div id="rem"></div>
  <span class="lbl">Extras</span><div class="chips">${B.addons.map(a => `<button data-a="wadd" data-id="${a.id}" aria-pressed="${a.id in w.adds}">${esc(a.name)}</button>`).join('')}</div>
  ${B.addons.filter(a => a.id in w.adds).map(a => `<label>Price for ${esc(a.name)}<input inputmode="decimal" data-i="waddp" data-id="${a.id}" value="${esc(w.adds[a.id])}" placeholder="0"></label>`).join('')}
  <div class="cols"><label>Time<input type="time" data-i="wtime" value="${w.time}"></label><label>Plate (optional)<input data-i="wnote" maxlength="40" value="${esc(w.note)}"></label></div>
  <div class="share"><span>Boy's share (${B.settings.pct}%)</span><span id="wshare"></span></div><button class="btn go wide" data-a="savewash">Save</button>`
    : `<input type="search" data-i="veh" placeholder="Search: Hilux, Navara, Vios…" aria-label="Search vehicles" value="${esc(w.q)}"><div class="grid" id="vehs"></div>`}`, { back: '#/carwash' });
  w.v ? washCalc() : vehs();
}
function vehs() {
  const words = S.w.q.toLowerCase().split(/\s+/).filter(Boolean);
  const hit = B.vehicles.filter(v => words.every(x => vname(v).toLowerCase().includes(x)));
  $('#vehs').innerHTML = hit.slice(0, 60).map(v => `<button class="tile" data-a="wveh" data-id="${v.id}">${esc(vname(v))}<small class="num">${vprice(v) == null ? 'No price' : P(vprice(v))}</small></button>`).join('') +
    `<button class="tile" data-a="edit" data-t="vehicles"><b>+ Not in the list</b></button>`;
}
function washCalc() {
  const w = S.w, price = cents(w.price), def = vprice(w.v), adds = Object.values(w.adds).map(cents);
  const base = (price || 0) + (B.settings.addon_shared ? sum(adds, x => x || 0) : 0);
  $('#wshare').innerHTML = peso(Math.round(base * B.settings.pct / 100));
  $('#rem').innerHTML = price != null && price === price && !w.pk && price !== def ? `<label class="check"><input type="checkbox" data-c="wrem"${w.remember ? ' checked' : ''}>Remember this price for ${esc(vname(w.v))}</label>` : '';
}

// ---------- kwenta ----------
function range() {
  const t = today();
  if (S.range === 'karon') return { from: t, to: t, label: fd(t) };
  if (S.range === 'bulan') { const [y, m] = t.split('-').map(Number); return { from: t.slice(0, 8) + '01', to: t.slice(0, 8) + new Date(Date.UTC(y, m, 0)).getUTCDate(), label: `${MON[m - 1]} ${y}` }; }
  return period(t);
}
function kwentaPage(R, d) {
  const g = sum(d.days, x => x.gross), s = sum(d.days, x => x.share), u = k => d.utang.find(x => x.grp === k)?.total || 0, y = k => d.payments.find(x => x.salary === k)?.total || 0;
  page('Reports', seg('range', S.range, [['karon', 'Today'], ['kinsenas', 'Half-month'], ['bulan', 'Month']]) + `<p class="lbl">${R.label}</p>
  <div class="list"><div class="dayh">Car wash</div><div class="sum"><span>Income (${sum(d.days, x => x.n)} vehicle(s))</span>${peso(g)}</div><div class="sum"><span>Boys' share</span>${peso(-s)}</div><div class="sum big"><span>Lola keeps</span>${peso(g - s)}</div></div>
  ${d.boys.length ? `<div class="list"><div class="dayh">Per boy</div>${d.boys.map(b => `<div class="sum"><span>${esc(b.name)}<br><span class="mute">${b.n} vehicle(s)</span></span><b>${peso(b.share)}</b></div>`).join('')}</div>` : ''}
  <div class="list"><div class="dayh">Store</div><div class="sum"><span>Cash sales (${d.sales.n})</span>${peso(d.sales.total)}</div><div class="sum"><span>New debt, Lot for Less</span>${peso(u('staff'))}</div><div class="sum"><span>New debt, car wash boys</span>${peso(u('boy'))}</div><div class="sum"><span>Paid in cash</span>${peso(y(0))}</div><div class="sum"><span>Deducted from pay</span>${peso(y(1))}</div><div class="sum big"><span>All debts now</span><span class="red">${peso(sum(B.people, p => Math.max(0, p.balance)))}</span></div></div>
  ${d.days.length > 1 ? `<div class="list"><div class="dayh">Car wash per day</div>${d.days.map(x => `<div class="sum"><span>${fd(x.date)}<br><span class="mute">${x.n} vehicle(s)</span></span>${peso(x.gross)}</div>`).join('')}</div>` : ''}`, { tab: 'kwenta' });
}

// ---------- setup ----------
function setupPage() {
  page('Setup', `<label>What do you want to change?<select data-c="setup">${[['people', 'People'], ['products', 'Store items and prices'], ['vehicles', 'Vehicles and prices'], ['types', 'Prices by vehicle type'], ['packages', 'Packages (Premium Care)'], ['addons', 'Armor and other extras'], ['pct', 'Boys\' percentage'], ['shop', 'Store name (on invoices)'], ['pin', 'PIN and backup']].map(([k, l]) => `<option value="${k}"${k === S.setup ? ' selected' : ''}>${l}</option>`).join('')}</select></label><div id="set"></div>`, { tab: 'setup' });
  S.sq = ''; setBody();
}
function setBody() {
  const t = S.setup, el = $('#set');
  if (t === 'types') el.innerHTML = `<p class="mute">Used when a vehicle has no price of its own.</p><form data-f="types">${B.types.map(x => `<label>${esc(x.name)}<input name="${x.id}" inputmode="decimal" value="${show(x.price)}" placeholder="No price"></label>`).join('')}<p class="err"></p><button class="btn go wide">Save</button></form>`;
  else if (t === 'pct') el.innerHTML = `<form data-f="pct"><label>What percent goes to the boy?<input name="pct" inputmode="decimal" value="${B.settings.pct}"></label><label class="check"><input type="checkbox" name="sh"${B.settings.addon_shared ? ' checked' : ''}>Include Armor and other extras in the split</label><p class="mute">Washes already recorded do not change. This applies to new ones only.</p><p class="err"></p><button class="btn go wide">Save</button></form>`;
  else if (t === 'shop') el.innerHTML = `<form data-f="shop"><label>Store name<input name="shop" maxlength="80" value="${esc(B.settings.shop_name)}"></label><label>Address or phone (optional)<input name="info" maxlength="160" value="${esc(B.settings.shop_info)}"></label><p class="mute">This is printed at the top of every invoice.</p><p class="err"></p><button class="btn go wide">Save</button></form>`;
  else if (t === 'pin') el.innerHTML = `<form data-f="pin"><label>Current PIN<input name="old" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password" required></label><label>New PIN (6 digits)<input name="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></label><p class="err"></p><button class="btn go wide">Change PIN</button></form><span class="lbl">Backup (opens in Excel or Sheets)</span><div class="actions"><button class="btn" data-a="dl" data-v="utang">Debts</button><button class="btn" data-a="dl" data-v="sales">Sales</button><button class="btn" data-a="dl" data-v="washes">Car wash</button></div><button class="btn del wide" data-a="logout">Log out</button>`;
  else { el.innerHTML = `<button class="btn go wide" data-a="edit" data-t="${t}">+ Add</button><input type="search" data-i="set" placeholder="Search" aria-label="Search"><div id="rows"></div>`; setRows(); }
}
function setRows() {
  const t = S.setup, label = x => t === 'vehicles' ? vname(x) : x.name;
  const rows = B[t].filter(x => x.active !== 0 && label(x).toLowerCase().includes((S.sq || '').toLowerCase()));
  const line = x => `<button class="item" data-a="edit" data-t="${t}" data-id="${x.id}"><span class="grow">${esc(label(x))}</span><span class="mute num">${t === 'people' ? (x.grp === 'boy' ? 'Car wash' : 'Lot for Less') : x.price != null ? P(x.price) : t === 'vehicles' && vprice(x) != null ? P(vprice(x)) + ' (by type)' : 'No price'}</span><span aria-hidden="true">›</span></button>`;
  const groups = t === 'products' ? [...cats(), ''].map(c => [c || 'Other', rows.filter(x => x.cat === c)]).filter(g => g[1].length) : [['', rows]];
  $('#rows').innerHTML = rows.length ? groups.map(([h, xs]) => `<div class="list">${h ? `<div class="dayh">${esc(h)}</div>` : ''}${xs.map(line).join('')}</div>`).join('') : '<p class="empty">Nothing found.</p>';
}

// ---------- dialogs ----------
let onOk = null;
function ask(title, body, ok, fn, danger) {
  onOk = fn;
  dlg.innerHTML = `<form data-f="dlg"><h2>${title}</h2>${body}<p class="err"></p><div class="row"><button type="button" class="btn" data-a="close">Back</button><button class="btn grow ${danger ? 'del' : 'go'}">${ok}</button></div></form>`;
  if (!dlg.open) dlg.showModal();
  $('input:not([type=checkbox]):not([type=date])', dlg)?.focus();
}
const need = (v, l, min = 0) => { const c = cents(v); if (c == null || c !== c || c < min) throw new Error(`Enter a valid ${l}.`); return c; };
const opt = v => cents(v) == null ? null : need(v, 'price');
const priceIn = (v, l = 'Price') => `<label>${l}<input name="price" inputmode="decimal" value="${show(v)}"></label>`;
const catIn = v => `<label>Category<input name="cat" list="catl" maxlength="40" value="${esc(v)}" placeholder="Drinks"></label><datalist id="catl">${[...new Set([...CATS, ...cats()])].map(c => `<option value="${esc(c)}">`).join('')}</datalist>`;
function edit(t, id, grp) {
  const x = B[t].find(r => r.id === id), typed = !x && t === 'vehicles' && S.w ? S.w.q : '';
  const body = t === 'vehicles' ? `<label>Brand<input name="brand" list="brands" maxlength="80" value="${esc(x?.brand)}" placeholder="Toyota"></label><datalist id="brands">${[...new Set(B.vehicles.map(v => v.brand))].map(b => `<option value="${esc(b)}">`).join('')}</datalist><label>Model<input name="model" maxlength="80" value="${esc(x?.model ?? typed)}" placeholder="Hilux"></label><label>Type<select name="type">${B.types.map(y => `<option value="${y.id}"${y.id === (x?.type || 'sedan') ? ' selected' : ''}>${esc(y.name)}</option>`).join('')}</select></label>`
    : `<label>Name<input name="name" maxlength="80" value="${esc(x?.name)}"></label>` + (t === 'people' ? `<label>Which group?<select name="grp"><option value="staff">Lot for Less</option><option value="boy"${(x?.grp || grp) === 'boy' ? ' selected' : ''}>Car wash boy</option></select></label>` : t === 'products' ? catIn(x?.cat) : '');
  const nid = id || uid();
  ask(x ? 'Edit' : 'Add', body + (t === 'people' ? '' : priceIn(x?.price, 'Price (can be blank)')) + (x ? `<button type="button" class="btn del wide" data-a="remove" data-t="${t}" data-id="${x.id}">Remove from list</button>` : ''), 'Save', async f => {
    const row = { table: t, id: nid, ...Object.fromEntries(new FormData(f)) };
    if (t !== 'people') row.price = opt(row.price);
    await api('save', row); await boot(); dlg.close(); toast('Saved');
    if (S.w && location.hash.startsWith('#/wash')) { if (t === 'vehicles') pickVeh(nid); if (row.grp === 'boy') S.w.person_id = nid; washPage(); }
    else if (location.hash.startsWith('#/setup')) setRows(); else route();
  });
}
function pickVeh(id) { const v = B.vehicles.find(x => x.id === id), p = vprice(v); Object.assign(S.w, { v, pk: null, price: show(p), remember: p == null }); }

async function sendText(text) {
  if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied. Paste it in Messenger.'); } catch { ask('Copy this', `<p>${esc(text).replace(/\n/g, '<br>')}</p>`, 'OK', async () => dlg.close()); }
}
const busy = async (btn, fn) => { if (btn.disabled) return; btn.disabled = true; try { await fn(); } catch (e) { toast(e.message, true); } finally { btn.disabled = false; } };
const A = {
  go: d => go(d.to), retry: () => route(), close: () => dlg.close(),
  grp: d => { S.grp = d.v; utangPage(); }, range: d => { S.range = d.v; route(); },
  per: d => { S.per = period(+d.v < 0 ? addDay(S.per.from, -1) : addDay(S.per.to, 1)); route(); },
  day: d => { const n = addDay(S.day || today(), +d.v); if (n <= today()) { S.day = n === today() ? null : n; route(); } },
  sday: d => { const n = addDay(S.sday || today(), +d.v); if (n <= today()) { S.sday = n === today() ? null : n; route(); } },
  edit: d => edit(d.t, d.id, d.grp), print: () => window.print(),
  add: d => {
    const p = B.products.find(x => x.id === d.id);
    if (p.price != null) return addCart(p, p.price);
    ask(esc(p.name), priceIn(null, 'Price each'), 'Add', async f => { const c = need(f.price.value, 'price'); p.price = c; dlg.close(); addCart(p, c); });
  },
  other: () => {
    const nid = uid();
    ask('Other item', `<label>Name<input name="name" maxlength="80" value="${esc(S.q)}"></label>${catIn(S.cat)}${priceIn(null, 'Price each')}`, 'Add', async f => {
      const row = { table: 'products', id: nid, name: f.elements.name.value.trim(), cat: f.cat.value.trim(), price: need(f.price.value, 'price') };
      await api('save', row); await boot(); dlg.close(); S.q = ''; $('[data-i=prod]').value = ''; addCart(row, row.price);
    });
  },
  cat: d => { S.cat = d.v; S.q = ''; $('[data-i=prod]').value = ''; prods(); },
  cprice: d => {
    const id = V.id, x = cart(id)[d.i], p = B.products.find(y => y.id === x.product_id);
    ask(esc(x.name), priceIn(x.price, 'Price each') + (p ? '<label class="check"><input type="checkbox" name="keep" checked>Also change it in the item list</label>' : ''), 'Save', async f => {
      const price = need(f.price.value, 'price'), c = cart(id), y = c.find(z => z.id === x.id);
      if (p && f.keep.checked && p.price !== price) { await api('save', { table: 'products', id: p.id, name: p.name, cat: p.cat, price }); p.price = price; }
      if (y) y.price = price; setCart(id, c); dlg.close(); prods(); cartBox();
    });
  },
  wpack: d => { const w = S.w, k = B.packages.find(x => x.id === d.id); w.pk = k ? k.id : null; w.price = show(k ? k.price : vprice(w.v)); washPage(); },
  qty: d => { const c = cart(V.id), x = c[d.i]; x.qty = Math.min(999, x.qty + +d.v); if (x.qty < 1) c.splice(d.i, 1); setCart(V.id, c); prods(); cartBox(); },
  saveutang: (d, b) => busy(b, async () => {
    const id = V.id, c = cart(id); await api('utang', { person_id: id, date: S.enc, items: c });
    setCart(id, []); toast(`Saved ${P(sum(c, x => x.qty * x.price))} for ${person(id).name}`);
    S.per = period(S.enc); await boot(); go('#/tao/' + id);
  }),
  paysale: () => {
    const c = cart('sale'), total = sum(c, x => x.qty * x.price), day = S.sday || today();
    // Reusing the first line's id means a retry after a lost signal cannot save the sale twice.
    const sid = c[0].id;
    ask('Payment ' + P(total), `<label>Cash received<input name="price" inputmode="decimal" value="${show(total)}" data-i="cash" data-g="${total}"></label><div class="chips">${[...new Set([total, ...[2000, 5000, 10000, 20000, 50000, 100000].filter(x => x > total)])].slice(0, 5).map(x => `<button type="button" data-a="cash" data-v="${show(x)}">${x === total ? 'Exact' : P(x)}</button>`).join('')}</div><div class="share"><span>Change</span><span id="chg">${peso(0)}</span></div><label>Customer name (optional)<input name="cust" maxlength="80"></label>`, 'Save and show invoice', async f => {
      const cash = need(f.price.value, 'amount'); if (cash < total) throw new Error('Not enough cash.');
      await api('sale', { id: sid, date: day, time: day === today() ? manila().slice(11, 16) : null, customer: f.cust.value.trim(), items: c, cash });
      setCart('sale', []); dlg.close(); toast('Saved'); boot().catch(() => {}); go('#/invoice/' + sid);
    });
    $('[name=price]', dlg).select();
  },
  cash: d => { const i = $('[data-i=cash]'); i.value = d.v; I.cash(i); },
  voidsale: () => ask('Cancel this sale?', '<p>The invoice number stays on record, but the sale is no longer counted in the total.</p>', 'Cancel sale', async () => { await api('sale-void', { id: V.sale.id }); dlg.close(); await route(); }, true),
  shareinv: () => {
    const s = V.sale;
    sendText([B.settings.shop_name, B.settings.shop_info, `INVOICE ${invNo(s.no)}${s.voided ? ' (CANCELLED)' : ''}`, `${fd(s.date)}, ${s.date.slice(0, 4)} ${ampm(s.time)}`, s.customer && 'Customer: ' + s.customer, '-', ...s.items.map(i => `${i.qty} × ${i.name} = ${P(i.qty * i.price)}`), '-', `TOTAL: ${P(s.total)}`, `Cash: ${P(s.cash)}`, `Change: ${P(s.cash - s.total)}`, 'This is not an official BIR invoice.'].filter(Boolean).join('\n'));
  },
  pay: () => {
    const t = statement(), nid = uid(), v = Math.max(0, Math.min(t.end, V.d.balance));
    ask('Payment from ' + name(person(V.id)), `<p>Owes now: <b>${peso(V.d.balance)}</b></p>${priceIn(v || null, 'How much was paid?')}<label>Date<input type="date" name="date" value="${today()}" max="${today()}"></label>`, 'Save payment', async f => {
      const c = need(f.price.value, 'amount', 1); if (c > V.d.balance) throw new Error('That is more than the debt.');
      await api('pay', { id: nid, person_id: V.id, date: f.date.value, amount: c }); dlg.close(); toast('Payment saved'); await refresh();
    });
  },
  del: d => ask('Delete this?', `<p>${esc(d.n)}</p>`, 'Delete', async () => { await api(d.k, { id: d.id }); dlg.close(); await refresh(); }, true),
  undo: d => ask('Undo this pay?', '<p>The washes go back to unpaid, and the deducted debt is added back.</p>', 'Undo', async () => { await api('payout-del', { id: d.id }); dlg.close(); await refresh(); }, true),
  remove: async (d, b) => busy(b, async () => {
    if (d.t === 'people' && person(d.id).balance > 0) throw new Error('This person still owes money. Settle it first.');
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure? Tap again'; return; }
    await api('remove', { table: d.t, id: d.id }); await boot(); dlg.close(); toast('Removed'); route();
  }),
  share: () => sendText(shareText()),
  newwash: () => { S.w = null; go('#/wash'); },
  wboy: d => { S.w.person_id = d.id; washPage(); }, wveh: d => { pickVeh(d.id); washPage(); window.scrollTo(0, 0); },
  wclear: () => { S.w.v = null; S.w.q = ''; washPage(); },
  wadd: d => { const w = S.w; if (d.id in w.adds) delete w.adds[d.id]; else w.adds[d.id] = show(B.addons.find(a => a.id === d.id).price); washPage(); },
  savewash: (d, b) => busy(b, async () => {
    const w = S.w; if (!w.person_id) throw new Error('Choose who washed it.');
    const pk = B.packages.find(k => k.id === w.pk), price = need(w.price, 'price', 1), addons = Object.entries(w.adds).map(([id, v]) => { const n = B.addons.find(a => a.id === id).name; return { id, name: n, price: need(v, 'price for ' + n) }; });
    await api('wash', { id: w.id, person_id: w.person_id, date: S.day || today(), time: w.time || null, vehicle_id: w.v.id, vehicle: vname(w.v) + (pk ? ', ' + pk.name : ''), price, addons, note: w.note.trim(), remember: !pk && w.remember && price !== vprice(w.v) });
    S.lastBoy = w.person_id; S.w = null; toast('Saved'); await boot(); go('#/carwash');
  }),
  payout: d => {
    const p = person(d.id), ws = [...V.d.earlier, ...V.d.washes].filter(w => w.person_id === p.id && !w.payout_id), gross = sum(ws, w => w.share), nid = uid(), max = Math.max(0, Math.min(p.balance, gross)), day = V.day;
    ask('Pay ' + name(p), `<div class="sum"><span>${ws.length} vehicle(s)</span><b>${peso(gross)}</b></div>${p.balance > 0 ? `<div class="sum"><span>Store debt</span><b class="red">${peso(p.balance)}</b></div><label>How much to deduct?<input name="price" inputmode="decimal" value="${show(max)}" data-i="ded" data-g="${gross}"></label><div class="chips"><button type="button" data-a="ded" data-v="0">Do not deduct</button><button type="button" data-a="ded" data-v="${show(max)}">${P(max)}</button></div>` : ''}<div class="share"><span>Cash to hand over</span><span id="net">${peso(gross - max)}</span></div>`, 'Paid', async f => {
      const deduct = f.price ? need(f.price.value || '0', 'deduction') : 0; if (deduct > max) throw new Error(`You can deduct up to ${P(max)} only.`);
      await api('payout', { id: nid, person_id: p.id, date: day, gross, deduct, washes: ws.map(w => w.id) }); dlg.close(); toast('Pay saved'); await refresh();
    });
  },
  ded: d => { const i = $('[data-i=ded]'); i.value = d.v; I.ded(i); },
  dl: d => { location.href = '/api/export?kind=' + d.v; },
  logout: (d, b) => busy(b, async () => { await api('logout', {}); login(); }),
};
const I = {
  cash: e => { $('.err', dlg).textContent = ''; const n = (cents(e.value) || 0) - e.dataset.g; $('#chg').innerHTML = n >= 0 ? peso(n) : 'Not enough'; },
  prod: e => { S.q = e.value; prods(); }, veh: e => { S.w.q = e.value; vehs(); }, set: e => { S.sq = e.value; setRows(); },
  wprice: e => { S.w.price = e.value; washCalc(); }, waddp: e => { S.w.adds[e.dataset.id] = e.value; washCalc(); },
  wtime: e => { S.w.time = e.value; }, wnote: e => { S.w.note = e.value; },
  ded: e => { const n = +e.dataset.g - (cents(e.value) || 0); $('#net').innerHTML = n >= 0 ? peso(n) : '—'; },
};
const C = {
  enc: e => { if (e.value && e.value <= today()) S.enc = e.value; else e.value = S.enc; },
  day: e => { if (e.value && e.value <= today()) S.day = e.value === today() ? null : e.value; route(); },
  sday: e => { if (e.value && e.value <= today()) S.sday = e.value === today() ? null : e.value; route(); },
  wrem: e => { S.w.remember = e.checked; }, setup: e => { S.setup = e.value; S.sq = ''; setBody(); },
};
const F = {
  login: async f => { await api('login', { pin: f.pin.value }); await route(); },
  dlg: f => onOk(f),
  types: async f => { await api('settings', { types: B.types.map(t => ({ id: t.id, price: opt(f.elements[t.id].value) })) }); await boot(); toast('Saved'); },
  pct: async f => { const n = Number(f.pct.value); if (f.pct.value.trim() === '' || !(n >= 0 && n <= 100)) throw new Error('The percentage must be 0 to 100.'); await api('settings', { pct: n, addon_shared: f.sh.checked }); await boot(); toast('Saved'); },
  shop: async f => { await api('shop', { name: f.shop.value, info: f.info.value.trim() }); await boot(); toast('Saved'); },
  pin: async f => { await api('pin', { old: f.old.value, pin: f.pin.value }); f.reset(); toast('PIN changed'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset, b); });
document.addEventListener('input', e => { const k = e.target.dataset.i; if (k) I[k](e.target); });
document.addEventListener('change', e => { const k = e.target.dataset.c; if (k) C[k](e.target); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, b = $('button:not([type=button])', f), er = $('.err', f);
  if (b.disabled) return; b.disabled = true; er.textContent = '';
  try { await F[f.dataset.f](f); } catch (x) { er.textContent = x.message; } finally { b.disabled = false; }
});
addEventListener('hashchange', route);
// Another family member may have added entries while this phone was asleep.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && B && !dlg.open && !/^#\/(encode|wash|setup|newsale|invoice)/.test(location.hash)) refresh().catch(() => {}); });
route();
