import { getEpisodePlay } from './_lib/nontondrakor.js';
import { handlePreflight, sendJson, sendError, badRequest, setCors } from './_lib/http.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const dramaId = String(req.query.dramaId || '').trim();
  const episodeVid = String(req.query.episodeVid || '').trim();

  if (!dramaId || !episodeVid) {
    return badRequest(res, 'Parameter "dramaId" dan "episodeVid" wajib diisi.');
  }

  if (!/^\d+$/.test(dramaId)) {
    return badRequest(res, `Parameter "dramaId" harus berupa integer, diterima: "${dramaId}".`);
  }

  try {
    const data = await getEpisodePlay(dramaId, episodeVid);
    return sendJson(res, data, { sMaxAge: 0 });
  } catch (err) {
    if (err?.status === 403 || /subscription_required/i.test(err?.message || '')) {
      setCors(res);
      res.setHeader('Cache-Control', 'no-store');
      return res.status(403).json({
        ok: false,
        error: {
          code: 'SUBSCRIPTION_REQUIRED',
          message: 'Episode atau kualitas ini memerlukan langganan (VIP) di sumber asli.',
        },
      });
    }
    return sendError(res, err);
  }
}
