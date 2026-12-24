const { CACHE_TTL_DEFAULT_MS } = require('../config/env');
const { MemoryCache } = require('../lib/cache');
const { ok, fail } = require('../lib/response');
const scraper = require('../scrapers/drakorid');

const cache = new MemoryCache(CACHE_TTL_DEFAULT_MS);
const ONE_HOUR = 60 * 60 * 1000;

const execute = async (fn) => {
  try {
    const data = await fn();
    return ok(data);
  } catch (e) {
    return fail(e.message, e.status || 500, e.code || 'SCRAPE_FAILED');
  }
};

module.exports = {
  getHome: () => cache.wrap('home', () => execute(scraper.fetchHome)),
  getLatest: (page = 1) =>
    cache.wrap(`latest:${page}`, () => execute(() => scraper.fetchLatest(page))),
  getOngoing: (page = 1) =>
    cache.wrap(`ongoing:${page}`, () => execute(() => scraper.fetchOngoing(page))),
  getPopular: (page = 1) =>
    cache.wrap(`populer:${page}`, () => execute(() => scraper.fetchPopular(page))),
  getTrending: () =>
    cache.wrap('trending', () => execute(scraper.fetchTrending)),
  getGenres: () =>
    cache.wrap('genres', () => execute(scraper.fetchGenres), ONE_HOUR),
  getGenre: (slug, page = 1) =>
    cache.wrap(
      `genre:${slug}:${page}`,
      () => execute(() => scraper.fetchGenre(slug, page))
    ),
  search: (q) => execute(() => scraper.fetchSearch(q)),
  getDetail: (slug) =>
    cache.wrap(`detail:${slug}`, () => execute(() => scraper.fetchDetail(slug))),
  getEpisodes: (slug) =>
    cache.wrap(`episodes:${slug}`, () =>
      execute(async () => {
        const d = await scraper.fetchDetail(slug);
        return {
          title: d.title,
          slug: d.slug,
          url: d.url,
          total: d.episodeCount,
          episodes: d.episodes.map((n) => ({ episode: n })),
        };
      })
    ),
  getWatch: (slug, episode = 1, mode = 'lite') =>
    execute(async () => {
      const data = await scraper.watchDrakorIdEpisode(slug, episode, mode);
      if (!data.streams.length) {
        const err = new Error('Stream tidak ditemukan untuk episode ini');
        err.status = 404;
        err.code = 'EMPTY_RESULT';
        throw err;
      }
      return data;
    }),
  getJadwal: () =>
    cache.wrap('jadwal', () => execute(scraper.fetchJadwal), 15 * 60 * 1000),
  getArtis: () =>
    cache.wrap('artis', () => execute(scraper.fetchArtis), ONE_HOUR),
};