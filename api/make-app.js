// AI が作ったアプリ（1 枚の HTML）を返す。/intern-app/<id>/<v> から呼ばれる。
// 中身は外から来た依頼をもとに AI が書いたものなので、信用しない前提で返す:
//  - CSP の sandbox で「別の出どころ」として動かす（if-juku.net の保存データや Cookie に触れない）
//  - 通信は一切させない（外の画像・スクリプト・送信先を読めない）
import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  const id = String(req.query.id || ''), v = Number(req.query.v || 0);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "sandbox allow-scripts allow-forms allow-modals; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
  if (req.method !== 'GET' || !/^\d{8}-\d{2,3}$/.test(id) || !(v >= 1 && v <= 9) || !process.env.MAKE_DATABASE_URL) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).send('not found'); }
  const db = neon(process.env.MAKE_DATABASE_URL);
  // 作った本人か if塾（見る用の key）だけ
  const k = String(req.query.k || ''), [m] = await db`select owner_key, view_key from makes where id = ${id}`;
  if (!m || !k || (k !== m.owner_key && k !== m.view_key)) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).send('not found'); }
  const [row] = await db`select html from make_versions where make_id = ${id} and v = ${v} and status = 'ready'`;
  if (!row || !row.html) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).send('not found'); }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, max-age=300');
  return res.status(200).send(row.html);
}
