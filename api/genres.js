import { getGenres } from './_lib/nontondrakor.js';
import { handlePreflight, sendJson, sendError } from './_lib/http.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  try {
    const data = await getGenres();
    return sendJson(res, data, { sMaxAge: 3600, staleWhileRevalidate: 86400 });
  } catch (err) {
    return sendError(res, err);
  }
}
