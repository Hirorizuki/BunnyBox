import { getEpisodePlay } from './_lib/nontondrakor.js';
import { handlePreflight, sendJson, sendError, badRequest } from './_lib/http.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const dramaId = String(req.query.dramaId || '').trim();
  const episodeVid = String(req.query.episodeVid || '').trim();

  if (!dramaId || !episodeVid) {
    return badRequest(res, 'Parameter "dramaId" dan "episodeVid" wajib diisi.');
  }

  if (!/^\d+$/.test(dramaId)) {
    return badRequest(res, `Parameter "dramaId" harus berupa angka (integer), diterima: "${dramaId}".`);
  }

  try {
    const data = await getEpisodePlay(dramaId, episodeVid);
    return sendJson(res, data, { sMaxAge: 0 });
  } catch (err) {
    return sendError(res, err);
  }
}
