const BASE_URL = process.env.NONTONDRAKOR_BASE_URL || 'https://nontondrakor.web.id';
const API_BASE = `${BASE_URL.replace(/\/$/, '')}/api`;

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
};

async function apiGet(path, params) {
  const url = new URL(`${API_BASE}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const res = await fetch(url, {
    headers: DEFAULT_HEADERS,
    signal: AbortSignal.timeout(20000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(
      `nontondrakor API error HTTP ${res.status} on ${url.pathname}: ${text.slice(0, 200)}`
    );
    err.status = res.status >= 400 && res.status < 500 ? res.status : 502;
    throw err;
  }

  return res.json();
}

export async function getSiteSettings() {
  return apiGet('/site-settings');
}

export async function getPlatforms() {
  const data = await apiGet('/platforms');
  return data.items || data;
}

export async function getGenres() {
  return apiGet('/genres');
}

export async function getPlans() {
  return apiGet('/plans');
}

export async function browseDramas({
  page = 1,
  pageSize = 24,
  platformId,
  genre,
  year,
  search,
  sort = search ? '' : 'new',
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safePageSize = Math.min(48, Math.max(1, Number(pageSize) || 24));

  const data = await apiGet('/dramas/browse', {
    page: safePage,
    pageSize: safePageSize,
    platformId,
    genre,
    year,
    search,
    sort,
  });

  return {
    page: safePage,
    pageSize: safePageSize,
    total: data.total ?? data.items?.length ?? 0,
    items: (data.items || []).map((item) => ({
      ...item,
      url: `${BASE_URL}/${item.slug || item.id}`,
    })),
  };
}

export async function searchDramas(query, { page = 1, pageSize = 20, sort = '' } = {}) {
  if (!query) throw new Error('Search query is required.');
  return browseDramas({ search: query, page, pageSize, sort });
}

export async function getDramaDetail(slugOrId) {
  if (!slugOrId) throw new Error('Drama slug or ID is required.');
  const cleanKey = String(slugOrId)
    .replace(/^https?:\/\/[^/]+\//i, '')
    .replace(/^nonton\//i, '')
    .replace(/\/+$/, '');

  const detail = await apiGet(`/dramas/${encodeURIComponent(cleanKey)}`);
  return {
    ...detail,
    url: `${BASE_URL}/${detail.slug || detail.id}`,
    watchUrl: `${BASE_URL}/nonton/${detail.slug || detail.id}`,
  };
}

export async function getEpisodePlay(dramaId, episodeVid) {
  if (!dramaId || !episodeVid) {
    throw new Error('Both dramaId and episodeVid are required.');
  }
  return apiGet(
    `/dramas/${encodeURIComponent(dramaId)}/episodes/${encodeURIComponent(episodeVid)}/play`
  );
}
