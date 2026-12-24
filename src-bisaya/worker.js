import ASSETS from './assets.js';

class Bad extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const json = (d, status = 200, h = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const enc = s => new TextEncoder().encode(s);
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc(s)));
async function hmac(env, s) {
  const k = await crypto.subtle.importKey('raw', enc(env.PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc(s)));
}
const now = () => new Date().toISOString();
const today = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Philippine time, no DST

// --- validation ---
const text = (v, label, max = 80) => { v = String(v ?? '').trim(); if (!v || v.length > max) throw new Bad(`Butangi og sakto nga ${label}.`); return v; };
const id = v => { if (typeof v !== 'string' || !/^[\w-]{4,40}$/.test(v)) throw new Bad('Dili sakto ang ID.'); return v; };
const date = v => { if (!/^\d{4}-\d\d-\d\d$/.test(v || '') || isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw new Bad('Dili sakto ang petsa.'); return v; };
const notFuture = v => { if (date(v) > today()) throw new Bad('Wala pa moabot kana nga petsa.'); return v; };
const int = (v, label, min, max) => { if (!Number.isInteger(v) || v < min || v > max) throw new Bad(`Dili sakto ang ${label}.`); return v; };
const money = (v, label = 'presyo', min = 0) => int(v, label, min, 100000000);
const moneyOrNull = v => v === null || v === undefined ? null : money(v);

const COOKIE = 'lola_s', DAYS = 180;
async function session(req, env) {
  const t = (req.headers.get('cookie') || '').match(/(?:^|;\s*)lola_s=([\w-]+)/)?.[1];
  if (!t) return null;
  const h = await sha(t);
  return await env.DB.prepare('SELECT token FROM sessions WHERE token=? AND expires>?').bind(h, Date.now()).first() ? h : null;
}
async function pinOk(env, pin) {
  const row = await env.DB.prepare("SELECT v FROM settings WHERE k='pin'").first();
  return await hmac(env, String(pin)) === (row ? row.v : await hmac(env, env.INIT_PIN));
}
async function checkPin(req, env, pin) {
  const ip = req.headers.get('cf-connecting-ip') || 'local', t = Date.now();
  const f = await env.DB.prepare('SELECT COUNT(*) allf, COALESCE(SUM(ip=?),0) mine FROM fails WHERE at>?').bind(ip, t - 900e3).first();
  if (f.mine >= 6 || f.allf >= 60) throw new Bad('Daghan kaayong sayop. Sulayi balik human sa 15 minutos.', 429);
  if (!await pinOk(env, pin)) {
    await env.DB.batch([env.DB.prepare('INSERT INTO fails VALUES(?,?)').bind(ip, t), env.DB.prepare('DELETE FROM fails WHERE at<?').bind(t - 86400e3)]);
    throw new Bad('Sayop ang PIN.', 403);
  }
}

const SAVE = {
  people: b => ({ name: text(b.name, 'ngalan'), grp: ['staff', 'boy'].includes(b.grp) ? b.grp : text('', 'grupo') }),
  products: b => ({ name: text(b.name, 'ngalan'), price: moneyOrNull(b.price), cat: b.cat ? text(b.cat, 'kategorya', 40) : '' }),
  packages: b => ({ name: text(b.name, 'ngalan'), price: moneyOrNull(b.price) }),
  addons: b => ({ name: text(b.name, 'ngalan'), price: moneyOrNull(b.price) }),
  vehicles: b => ({ brand: text(b.brand, 'brand'), model: text(b.model, 'model'), type: text(b.type, 'klase'), price: moneyOrNull(b.price) }),
};

const routes = {
  async 'GET boot'({ all }) {
    const [people, products, types, vehicles, addons, packages, settings] = await all([
      `SELECT p.*, COALESCE((SELECT SUM(qty*price) FROM utang WHERE person_id=p.id),0)-COALESCE((SELECT SUM(amount) FROM payments WHERE person_id=p.id),0) balance FROM people p ORDER BY name COLLATE NOCASE`,
      `SELECT p.id,p.name,p.price,p.cat,p.active,COALESCE(u.n,0) uses FROM products p LEFT JOIN (SELECT product_id,COUNT(*) n FROM utang GROUP BY product_id) u ON u.product_id=p.id WHERE p.active=1 ORDER BY uses DESC,p.rowid`,
      `SELECT * FROM types ORDER BY sort`,
      `SELECT v.id,v.brand,v.model,v.type,v.price,COALESCE(w.n,0) uses FROM vehicles v LEFT JOIN (SELECT vehicle_id,COUNT(*) n FROM washes GROUP BY vehicle_id) w ON w.vehicle_id=v.id WHERE v.active=1 ORDER BY uses DESC,v.rowid`,
      `SELECT * FROM addons WHERE active=1 ORDER BY rowid`,
      `SELECT * FROM packages WHERE active=1 ORDER BY rowid`,
      `SELECT k,v FROM settings WHERE k IN('pct','addon_shared','shop_name','shop_info')`,
    ]);
    const s = Object.fromEntries(settings.map(r => [r.k, r.k.startsWith('shop_') ? r.v : Number(r.v)]));
    return { today: today(), people, products, types, vehicles, addons, packages, settings: s };
  },
  async 'GET person'({ q, all }) {
    const p = id(q.get('id')), a = date(q.get('from')), b = date(q.get('to'));
    const [utang, payments, [t]] = await all([
      ['SELECT id,date,name,qty,price FROM utang WHERE person_id=? AND date BETWEEN ? AND ? ORDER BY date,created_at,rowid', p, a, b],
      ['SELECT id,date,amount,payout_id FROM payments WHERE person_id=? AND date BETWEEN ? AND ? ORDER BY date,created_at', p, a, b],
      [`SELECT COALESCE((SELECT SUM(qty*price) FROM utang WHERE person_id=?1 AND date<?2),0)-COALESCE((SELECT SUM(amount) FROM payments WHERE person_id=?1 AND date<?2),0) prev,
        COALESCE((SELECT SUM(qty*price) FROM utang WHERE person_id=?1),0)-COALESCE((SELECT SUM(amount) FROM payments WHERE person_id=?1),0) balance`, p, a],
    ]);
    return { utang, payments, ...t };
  },
  async 'GET day'({ q, all }) {
    const d = date(q.get('date'));
    const [washes, earlier, payouts] = await all([
      ['SELECT * FROM washes WHERE date=? ORDER BY COALESCE(time,created_at),rowid', d],
      ['SELECT * FROM washes WHERE date<? AND payout_id IS NULL ORDER BY date,time', d],
      ['SELECT * FROM payouts WHERE date=? ORDER BY created_at', d],
    ]);
    return { washes, earlier, payouts };
  },
  async 'GET summary'({ q, all }) {
    const a = date(q.get('from')), b = date(q.get('to'));
    const [boys, utang, payments, days, [sales]] = await all([
      ['SELECT p.name,COUNT(*) n,SUM(w.price+w.addon_total) gross,SUM(w.share) share FROM washes w JOIN people p ON p.id=w.person_id WHERE w.date BETWEEN ? AND ? GROUP BY p.id ORDER BY share DESC', a, b],
      ['SELECT p.grp,SUM(u.qty*u.price) total FROM utang u JOIN people p ON p.id=u.person_id WHERE u.date BETWEEN ? AND ? GROUP BY p.grp', a, b],
      ['SELECT payout_id IS NOT NULL salary,SUM(amount) total FROM payments WHERE date BETWEEN ? AND ? GROUP BY 1', a, b],
      ['SELECT date,COUNT(*) n,SUM(price+addon_total) gross,SUM(share) share FROM washes WHERE date BETWEEN ? AND ? GROUP BY date ORDER BY date DESC', a, b],
      ['SELECT COUNT(*) n,COALESCE(SUM(total),0) total FROM sales WHERE voided=0 AND date BETWEEN ? AND ?', a, b],
    ]);
    return { boys, utang, payments, days, sales };
  },
  async 'GET sales'({ q, all }) {
    const [sales] = await all([['SELECT id,no,time,customer,total,voided FROM sales WHERE date=? ORDER BY no DESC', date(q.get('date'))]]);
    return { sales };
  },
  async 'GET sale'({ q, db }) {
    const s = await db.prepare('SELECT * FROM sales WHERE id=?').bind(id(q.get('id'))).first();
    if (!s) throw new Bad('Wala makit-i.', 404);
    return { ...s, items: JSON.parse(s.items) };
  },
  async 'GET export'({ q, all }) {
    const kind = q.get('kind'), wash = kind === 'washes';
    const [rows] = await all([kind === 'sales'
      ? `SELECT s.no,s.date petsa,s.time oras,s.customer,j.value->>'name' item,j.value->>'qty' gidaghanon,(j.value->>'price')/100.0 presyo,(j.value->>'qty')*(j.value->>'price')/100.0 kantidad,CASE s.voided WHEN 1 THEN 'void' ELSE '' END void FROM sales s,json_each(s.items) j ORDER BY s.no,j.key` : wash
      ? `SELECT w.date petsa,w.time oras,p.name ngalan,w.vehicle sakyanan,w.note plaka,w.price/100.0 presyo,w.addon_total/100.0 dugang,w.pct porsyento,w.share/100.0 sa_boy,CASE WHEN w.payout_id IS NULL THEN 'wala pa' ELSE 'bayad na' END sweldo FROM washes w JOIN people p ON p.id=w.person_id ORDER BY w.date,w.time`
      : `SELECT * FROM (SELECT u.date petsa,p.name ngalan,'utang' klase,u.name item,u.qty gidaghanon,u.price/100.0 presyo,u.qty*u.price/100.0 kantidad FROM utang u JOIN people p ON p.id=u.person_id UNION ALL SELECT y.date,p.name,CASE WHEN y.payout_id IS NULL THEN 'bayad' ELSE 'bawas sa sweldo' END,'',1,-y.amount/100.0,-y.amount/100.0 FROM payments y JOIN people p ON p.id=y.person_id) ORDER BY petsa,ngalan`]);
    const cell = v => { v = String(v ?? ''); if (/^[=+@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const cols = rows.length ? Object.keys(rows[0]) : ['walay sulod'];
    const csv = '\ufeff' + [cols, ...rows.map(r => cols.map(c => r[c]))].map(r => r.map(cell).join(',')).join('\r\n');
    return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': `attachment; filename="${kind === 'sales' ? 'sales' : wash ? 'carwash' : 'utang'}-${today()}.csv"` } });
  },
  async 'POST save'({ b, db }) {
    const f = Object.hasOwn(SAVE, b.table) && SAVE[b.table];
    if (!f) throw new Bad('Dili sakto.');
    const row = f(b), keys = Object.keys(row);
    if (b.table === 'vehicles' && !await db.prepare('SELECT 1 FROM types WHERE id=?').bind(row.type).first()) throw new Bad('Dili sakto ang klase.');
    await db.prepare(`INSERT INTO ${b.table}(id,${keys}) VALUES(?,${keys.map(() => '?')}) ON CONFLICT(id) DO UPDATE SET ${keys.map(k => `${k}=excluded.${k}`)},active=1`).bind(id(b.id), ...Object.values(row)).run();
  },
  async 'POST remove'({ b, db }) {
    if (!Object.hasOwn(SAVE, b.table)) throw new Bad('Dili sakto.');
    await db.prepare(`UPDATE ${b.table} SET active=0 WHERE id=?`).bind(id(b.id)).run();
  },
  async 'POST settings'({ b, db }) {
    const st = [];
    if (b.pct !== undefined) {
      if (typeof b.pct !== 'number' || !(b.pct >= 0 && b.pct <= 100)) throw new Bad('Ang porsyento kay 0 hangtod 100.');
      st.push(db.prepare("UPDATE settings SET v=? WHERE k='pct'").bind(String(b.pct)));
      st.push(db.prepare("UPDATE settings SET v=? WHERE k='addon_shared'").bind(b.addon_shared ? '1' : '0'));
    }
    for (const t of Array.isArray(b.types) ? b.types.slice(0, 30) : []) st.push(db.prepare('UPDATE types SET price=? WHERE id=?').bind(moneyOrNull(t.price), text(t.id, 'klase')));
    if (st.length) await db.batch(st);
  },
  async 'POST utang'({ b, db }) {
    const p = id(b.person_id), d = notFuture(b.date);
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 100) throw new Bad('Walay item.');
    const at = now(), st = [];
    for (const i of b.items) {
      const price = money(i.price), pid = i.product_id ? id(i.product_id) : null;
      st.push(db.prepare('INSERT INTO utang VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id(i.id), p, d, pid, text(i.name, 'item'), int(i.qty, 'gidaghanon', 1, 999), price, at));
      if (pid) st.push(db.prepare('UPDATE products SET price=? WHERE id=? AND price IS NULL').bind(price, pid));
    }
    await db.batch(st);
  },
  async 'POST sale'({ b, db }) {
    const d = notFuture(b.date), time = b.time ? (/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) ? b.time : text('', 'oras')) : null;
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 100) throw new Bad('Walay item.');
    const items = b.items.map(i => ({ name: text(i.name, 'item'), qty: int(i.qty, 'gidaghanon', 1, 999), price: money(i.price) }));
    const total = items.reduce((t, i) => t + i.qty * i.price, 0), cash = money(b.cash, 'kantidad');
    if (cash < total) throw new Bad('Kulang ang kwarta.');
    await db.batch([
      // One statement, so two phones saving at once can never share an invoice number.
      db.prepare('INSERT INTO sales SELECT ?1,COALESCE(MAX(no),0)+1,?2,?3,?4,?5,?6,?7,0,?8 FROM sales WHERE true ON CONFLICT(id) DO NOTHING')
        .bind(id(b.id), d, time, b.customer ? text(b.customer, 'ngalan') : null, JSON.stringify(items), total, cash, now()),
      ...b.items.filter(i => i.product_id).map(i => db.prepare('UPDATE products SET price=? WHERE id=? AND price IS NULL').bind(i.price, id(i.product_id))),
    ]);
  },
  async 'POST sale-void'({ b, db }) { await db.prepare('UPDATE sales SET voided=1 WHERE id=?').bind(id(b.id)).run(); },
  async 'POST shop'({ b, db }) {
    const set = (k, v) => db.prepare('UPDATE settings SET v=? WHERE k=?').bind(v, k);
    await db.batch([set('shop_name', text(b.name, 'ngalan')), set('shop_info', b.info ? text(b.info, 'address', 160) : '')]);
  },
  async 'POST utang-del'({ b, db }) { await db.prepare('DELETE FROM utang WHERE id=?').bind(id(b.id)).run(); },
  async 'POST pay'({ b, db }) {
    await db.prepare('INSERT INTO payments VALUES(?,?,?,?,NULL,?) ON CONFLICT(id) DO NOTHING').bind(id(b.id), id(b.person_id), notFuture(b.date), money(b.amount, 'bayad', 1), now()).run();
  },
  async 'POST pay-del'({ b, db }) { await db.prepare('DELETE FROM payments WHERE id=? AND payout_id IS NULL').bind(id(b.id)).run(); },
  async 'POST wash'({ b, db }) {
    const price = money(b.price), d = notFuture(b.date), vid = b.vehicle_id ? id(b.vehicle_id) : null;
    const time = b.time ? (/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) ? b.time : text('', 'oras')) : null;
    const adds = (Array.isArray(b.addons) ? b.addons.slice(0, 20) : []).map(a => ({ id: id(a.id), name: text(a.name, 'dugang'), price: money(a.price) }));
    const note = b.note ? text(b.note, 'plaka') : null;
    const s = Object.fromEntries((await db.prepare("SELECT k,v FROM settings WHERE k IN('pct','addon_shared')").all()).results.map(r => [r.k, Number(r.v)]));
    const addTotal = adds.reduce((t, a) => t + a.price, 0);
    const share = Math.round((price + (s.addon_shared ? addTotal : 0)) * s.pct / 100);
    const st = [db.prepare('INSERT INTO washes VALUES(?,?,?,?,?,?,?,?,?,?,?,?,NULL,?) ON CONFLICT(id) DO NOTHING')
      .bind(id(b.id), id(b.person_id), d, time, vid, text(b.vehicle, 'sakyanan'), price, JSON.stringify(adds), addTotal, note, s.pct, share, now())];
    if (vid && b.remember) st.push(db.prepare('UPDATE vehicles SET price=? WHERE id=?').bind(price, vid));
    for (const a of adds) st.push(db.prepare('UPDATE addons SET price=? WHERE id=? AND price IS NULL').bind(a.price, a.id));
    await db.batch(st);
  },
  async 'POST wash-del'({ b, db }) {
    const r = await db.prepare('DELETE FROM washes WHERE id=? AND payout_id IS NULL').bind(id(b.id)).run();
    if (!r.meta.changes) throw new Bad('Nabayran na kini. I-undo una ang sweldo.', 409);
  },
  // Pays exactly the washes shown on screen; refuses if any changed or was already paid.
  async 'POST payout'({ b, db }) {
    const pid = id(b.id), p = id(b.person_id), d = notFuture(b.date), gross = money(b.gross, 'sweldo'), deduct = money(b.deduct, 'bawas');
    if (!Array.isArray(b.washes) || !b.washes.length || b.washes.length > 500) throw new Bad('Walay bayran.');
    if (deduct > gross) throw new Bad('Mas dako ang bawas kaysa sweldo.');
    if (await db.prepare('SELECT 1 FROM payouts WHERE id=?').bind(pid).first()) return;
    const ids = JSON.stringify(b.washes.map(id)), at = now();
    const r = await db.batch([
      db.prepare(`INSERT INTO payouts SELECT ?1,?2,?3,?4,?5,?6
        WHERE (SELECT COUNT(*) FROM washes WHERE id IN(SELECT value FROM json_each(?7)) AND person_id=?2 AND payout_id IS NULL)=json_array_length(?7)
        AND (SELECT SUM(share) FROM washes WHERE id IN(SELECT value FROM json_each(?7)))=?4
        AND ?5<=MAX(0,COALESCE((SELECT SUM(qty*price) FROM utang WHERE person_id=?2),0)-COALESCE((SELECT SUM(amount) FROM payments WHERE person_id=?2),0))`).bind(pid, p, d, gross, deduct, at, ids),
      db.prepare('UPDATE washes SET payout_id=?1 WHERE id IN(SELECT value FROM json_each(?2)) AND payout_id IS NULL AND EXISTS(SELECT 1 FROM payouts WHERE id=?1)').bind(pid, ids),
      db.prepare('INSERT INTO payments SELECT ?1,person_id,date,deduct,id,?2 FROM payouts WHERE id=?3 AND deduct>0').bind(crypto.randomUUID(), at, pid),
    ]);
    if (!r[0].meta.changes) throw new Bad('Naay nausab sa listahan. Tan-awa balik ang total.', 409);
  },
  async 'POST payout-del'({ b, db }) {
    const p = id(b.id);
    await db.batch(['DELETE FROM payments WHERE payout_id=?', 'UPDATE washes SET payout_id=NULL WHERE payout_id=?', 'DELETE FROM payouts WHERE id=?'].map(s => db.prepare(s).bind(p)));
  },
  async 'POST pin'({ b, db, env, req, sess }) {
    if (!/^\d{6}$/.test(b.pin || '')) throw new Bad('Ang bag-ong PIN kay 6 ka numero.');
    await checkPin(req, env, b.old);
    await db.batch([
      db.prepare("INSERT INTO settings VALUES('pin',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(await hmac(env, b.pin)),
      db.prepare('DELETE FROM sessions WHERE token<>?').bind(sess),
    ]);
  },
  async 'POST logout'({ db, sess }) {
    await db.prepare('DELETE FROM sessions WHERE token=?').bind(sess).run();
    return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
  },
};

async function api(req, env, url) {
  const name = `${req.method} ${url.pathname.slice(5)}`, db = env.DB;
  let b = {};
  if (req.method === 'POST') {
    // JSON-only bodies force a CORS preflight, which blocks cross-site form posts.
    if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new Bad('Dili sakto.', 415);
    if (Number(req.headers.get('content-length') || 0) > 100000) throw new Bad('Dako ra kaayo.', 413);
    b = await req.json().catch(() => null);
    if (!b || typeof b !== 'object') throw new Bad('Dili sakto.');
  }
  if (name === 'POST login') {
    await checkPin(req, env, b.pin);
    const t = hex(crypto.getRandomValues(new Uint8Array(32)));
    await db.batch([
      db.prepare('INSERT INTO sessions VALUES(?,?)').bind(await sha(t), Date.now() + DAYS * 86400e3),
      db.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now()),
    ]);
    return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=${t}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` });
  }
  const sess = await session(req, env);
  if (!sess) throw new Bad('Kinahanglan og PIN.', 401);
  if (!Object.hasOwn(routes, name)) throw new Bad('Wala makit-i.', 404);
  const all = async list => (await db.batch(list.map(x => Array.isArray(x) ? db.prepare(x[0]).bind(...x.slice(1)) : db.prepare(x)))).map(r => r.results);
  const r = await routes[name]({ req, env, db, b, q: url.searchParams, all, sess });
  return r instanceof Response ? r : json(r ?? { ok: true });
}

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, url); } catch (e) {
        if (e instanceof Bad) return json({ error: e.message }, e.status);
        console.error(JSON.stringify({ path: url.pathname, error: String(e?.stack || e) }));
        return json({ error: 'Naay problema sa server. Sulayi balik.' }, 500);
      }
    }
    const a = Object.hasOwn(ASSETS.files, url.pathname) && ASSETS.files[url.pathname];
    if (!a) return new Response('Wala makit-i', { status: 404 });
    const etag = `"${ASSETS.version}"`;
    const headers = { 'content-type': a.type, 'cache-control': 'no-cache', etag, 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' };
    if (req.headers.get('if-none-match')?.includes(ASSETS.version)) return new Response(null, { status: 304, headers });
    return new Response(a.b64 ? Uint8Array.from(atob(a.body), c => c.charCodeAt(0)) : a.body, { headers });
  },
};
