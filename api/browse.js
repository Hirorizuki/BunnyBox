import { browseDramas } from './_lib/nontondrakor.js';
import { handlePreflight, sendJson, sendError } from './_lib/http.js';

const ALLOWED_SORTS = new Set(['new', 'popular', 'title', 'random', '']);

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  try {
    const { page, pageSize, platformId, genre, year, search, sort } = req.query;
    const normalizedSort = ALLOWED_SORTS.has(sort) ? sort : search ? '' : 'new';

    const data = await browseDramas({
      page,
      pageSize,
      platformId,
      genre,
      year,
      search,
      sort: normalizedSort,
    });

    return sendJson(res, data, {
      sMaxAge: search ? 30 : 180,
      staleWhileRevalidate: 600,
    });
  } catch (err) {
    return sendError(res, err);
  }
}
