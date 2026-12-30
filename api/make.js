// インターンの「AIに作ってもらう」: 作りたいもの 1 つを受け付け、家の PC（作る役）が順に作る。
// ここは受付と状態の表示だけ。作るのは別の PC の worker（if-juku-intern-maker）で、同じ DB を見ている。
//   GET  /api/make?id=20261230-01&k=…       作った本人（key）と、if塾（完成の通知に入る見る用の key）だけが見られる
//   POST /api/make {action:'create', parts}   新しい依頼。id と、本人だけが持つ key を返す
//   POST /api/make {action:'fix', id, key, text}    直しの依頼（3 回まで）
//   POST /api/make {action:'retry', id, key}        失敗したときの作り直し
//   POST /api/make {action:'done', id, key, nickname, grade}  完成。こちら（Discord）へ問い合わせとして届く
import { neon } from '@neondatabase/serverless';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { guard } from './_guard.js';

const MAX_FIX = 3;          // 直しは 3 回まで
const DAY_CAP = 20;         // 1 日に受け付ける数（家の PC が作れる量の目安）
const LIMITS = [[6, 600_000], [30, 86_400_000]];       // POST 全体: 1 つの IP から 10 分に 6 回・1 日 30 回
const CREATE_PER_IP_DAY = 3;                           // 新しい依頼は 1 つの IP から 1 日 3 件
const ID = /^\d{8}-\d{2,3}$/;

const sql = () => neon(process.env.MAKE_DATABASE_URL);
const one = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const ipHash = (req) => {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  return createHash('sha256').update(`${process.env.MAKE_IP_SALT || ''}:${ip}`).digest('hex').slice(0, 32);
};
const jstDay = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, '');
const sameKey = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && x.length > 0 && timingSafeEqual(x, y); };
const sentenceOf = (p) => `${p[0]}が、${p[1]}に、${p[2]}アプリ。${p[3] ? `使うと、${p[3]}。` : ''}`;
// Discord の書式として解釈されないように打ち消す
const md = (s) => String(s || '').replace(/([\\*_~|>#[\]()<:`-])/g, '\\$1');

async function view(db, id) {
  const [m] = await db`select id, sentence, parts, status, version, pdf_url, nickname is not null as named, created_at, updated_at from makes where id = ${id}`;
  if (!m) return null;
  const versions = await db`select v, fix, status, video_url, shot_url, summary from make_versions where make_id = ${id} order by v`;
  const [w] = await db`select extract(epoch from now() - beat)::int as ago from make_worker where id = 1`;
  const [q] = await db`select count(*)::int as n from make_versions where status = 'queued' and created_at < (select coalesce(min(created_at), now()) from make_versions where make_id = ${id} and status = 'queued')`;
  return { id: m.id, sentence: m.sentence, parts: m.parts, status: m.status, version: m.version, pdf: m.pdf_url, versions, fixLeft: Math.max(0, MAX_FIX - (versions.length - 1)), ahead: q.n, workerOn: !!w && w.ago < 120 };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!process.env.MAKE_DATABASE_URL) return res.status(503).json({ error: 'no-db' });
  const db = sql();

  if (req.method === 'GET') {
    const id = String(req.query.id || '');
    if (!ID.test(id)) return res.status(400).json({ error: 'id' });
    // ほかの人のページは見られない。key が合わないときは「ない」のと同じ返事にする
    const [k] = await db`select owner_key, view_key from makes where id = ${id}`;
    const owner = !!k && sameKey(req.query.k, k.owner_key), viewer = !!k && sameKey(req.query.k, k.view_key);
    if (!owner && !viewer) return res.status(404).json({ error: 'none' });
    const v = await view(db, id);
    return res.status(200).json({ ...v, owner });
  }

  if (!guard(req, res, { name: 'make', limits: LIMITS })) return;
  const b = req.body && typeof req.body === 'object' ? req.body : {};

  if (b.action === 'create') {
    const parts = (Array.isArray(b.parts) ? b.parts : []).slice(0, 4).map((v) => one(v, 24));
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return res.status(400).json({ error: 'missing' });
    while (parts.length < 4) parts.push('');
    const day = jstDay(), ih = ipHash(req);
    const [c] = await db`select count(*)::int as all, count(*) filter (where ip_hash = ${ih})::int as mine from makes where day = ${day}`;
    if (c.mine >= CREATE_PER_IP_DAY) return res.status(429).json({ error: 'mine' });
    if (c.all >= DAY_CAP) return res.status(429).json({ error: 'full' });
    const key = randomBytes(18).toString('base64url');
    // 番号は「その日の順番」。同時に来たときは重なるので、取り直す
    for (let i = 0; i < 5; i += 1) {
      const [s] = await db`select coalesce(max(seq), 0) + 1 as n from makes where day = ${day}`;
      const id = `${day}-${String(s.n).padStart(2, '0')}`;
      try {
        await db.transaction([
          db`insert into makes (id, day, seq, ip_hash, parts, sentence, owner_key, view_key, status) values (${id}, ${day}, ${s.n}, ${ih}, ${JSON.stringify(parts)}::jsonb, ${sentenceOf(parts)}, ${key}, ${randomBytes(18).toString('base64url')}, 'queued')`,
          db`insert into make_versions (make_id, v, status) values (${id}, 1, 'queued')`,
        ]);
        return res.status(200).json({ id, key });
      } catch (e) { if (!/duplicate|unique/i.test(String(e.message))) throw e; }
    }
    return res.status(503).json({ error: 'busy' });
  }

  const id = String(b.id || '');
  if (!ID.test(id)) return res.status(400).json({ error: 'id' });
  const [m] = await db`select id, owner_key, status, version, sentence from makes where id = ${id}`;
  if (!m) return res.status(404).json({ error: 'none' });
  if (!sameKey(b.key, m.owner_key)) return res.status(403).json({ error: 'key' });

  if (b.action === 'fix') {
    const text = one(b.text, 200);
    if (!text) return res.status(400).json({ error: 'missing' });
    if (m.status !== 'ready') return res.status(409).json({ error: 'state' });
    if (m.version >= MAX_FIX + 1) return res.status(409).json({ error: 'max' });
    await db.transaction([
      db`insert into make_versions (make_id, v, fix, status) values (${id}, ${m.version + 1}, ${text}, 'queued')`,
      db`update makes set status = 'queued', updated_at = now() where id = ${id}`,
    ]);
    return res.status(200).json({ ok: true });
  }

  if (b.action === 'retry') {
    if (m.status !== 'failed') return res.status(409).json({ error: 'state' });
    await db.transaction([
      db`update make_versions set status = 'queued', attempts = 0, created_at = now() where make_id = ${id} and status = 'failed'`,
      db`update makes set status = 'queued', error = null, updated_at = now() where id = ${id}`,
    ]);
    return res.status(200).json({ ok: true });
  }

  if (b.action === 'done') {
    const nickname = one(b.nickname, 20), grade = one(b.grade, 10);
    if (!nickname) return res.status(400).json({ error: 'missing' });
    if (m.status !== 'ready') return res.status(409).json({ error: 'state' });
    // 作る → 直す → 送る。1 回は直しをたのんでから送る（AI に直させられるかを見るため）
    if (m.version < 2) return res.status(409).json({ error: 'first' });
    const [u] = await db`update makes set status = 'finishing', nickname = ${nickname}, grade = ${grade}, done_at = now(), updated_at = now(), view_key = coalesce(view_key, ${randomBytes(18).toString('base64url')}) where id = ${id} returning view_key`;
    // こちらへの問い合わせ（Discord）。まとめの PDF は家の PC が後から作ってページに出す
    const hook = process.env.LEAD_WEBHOOK_URL;
    if (hook) {
      const fixes = await db`select v, fix from make_versions where make_id = ${id} and fix is not null order by v`;
      const content = `**インターンの問題（作る→直す→送る）をやりきった人がいます**\nよびな：${md(nickname)}${grade ? `（${md(grade)}）` : ''}\n作ったもの：${md(m.sentence)}\n直した回数：${fixes.length}\n${fixes.map((f) => `・${md(f.fix)}`).join('\n')}\nページ：https://if-juku.net/intern/${id}#k=${u.view_key}`.slice(0, 1900);
      try {
        await fetch(`${hook}?wait=true`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content, ...(process.env.LEAD_WEBHOOK_FORUM === '1' ? { thread_name: `インターン｜${nickname}｜${id}`.slice(0, 95) } : {}), allowed_mentions: { parse: [] } }), signal: AbortSignal.timeout(10_000) });
      } catch { /* 届かなくても、ページと DB には残る */ }
    }
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: 'action' });
}
