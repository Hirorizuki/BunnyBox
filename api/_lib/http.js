export function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export function handlePreflight(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: { code: 'METHOD_NOT_ALLOWED', message: 'Gunakan metode GET.' } });
    return true;
  }
  return false;
}

export function sendJson(res, data, { status = 200, sMaxAge = 60, staleWhileRevalidate = 300 } = {}) {
  setCors(res);
  if (sMaxAge > 0) {
    res.setHeader(
      'Cache-Control',
      `public, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`
    );
  } else {
    res.setHeader('Cache-Control', 'no-store');
  }
  return res.status(status).json({ ok: true, data });
}

export function sendError(res, err, fallbackStatus = 502) {
  setCors(res);
  const message = err?.message || 'Terjadi kesalahan pada server.';
  const isNotFound = /HTTP 404/i.test(message);
  const isTimeout = err?.name === 'TimeoutError' || /timeout/i.test(message);
  const status = err?.status || (isNotFound ? 404 : isTimeout ? 504 : fallbackStatus);
  const code = err?.code || (isNotFound ? 'NOT_FOUND' : isTimeout ? 'REQUEST_TIMEOUT' : 'UPSTREAM_ERROR');

  res.setHeader('Cache-Control', 'no-store');
  return res.status(status).json({
    ok: false,
    error: { code, message },
  });
}

export function badRequest(res, message) {
  setCors(res);
  res.setHeader('Cache-Control', 'no-store');
  return res.status(400).json({
    ok: false,
    error: { code: 'INVALID_INPUT', message },
  });
}
