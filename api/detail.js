import { getDramaDetail } from './_lib/nontondrakor.js';
import { handlePreflight, sendJson, sendError, badRequest } from './_lib/http.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const key = String(req.query.key || '').trim();
  if (!key) return badRequest(res, 'Parameter "key" (slug atau id drama) wajib diisi.');

  try {
    const data = await getDramaDetail(key);
    return sendJson(res, data, { sMaxAge: 300, staleWhileRevalidate: 900 });
  } catch (err) {
    return sendError(res, err);
  }
}
