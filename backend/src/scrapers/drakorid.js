const cheerio = require('cheerio');
const { BASE_URL } = require('../config/env');
const { DEFAULT_HEADERS, clean, request, loadPage } = require('../lib/http');
const { AppError } = require('../lib/errors');

const slugOf = (url) => {
  return (String(url || '').match(/\/nonton\/([^/?#]+)/) || [])[1] || '';
};

const detailSlug = (input) => {
  const s = String(input || '').trim();
  return slugOf(s) || s.replace(/^\/+|\/+$/g, '');
};

const parseCards = ($) => {
  const items = [];
  const seen = new Set();

  $('.movie-list-card').each((_, el) => {
    const a = $(el).find('a[href*="/nonton/"]').first();
    const url = a.attr('href') || '';
    const slug = slugOf(url);

    if (!slug || seen.has(slug)) return;
    seen.add(slug);

    const img = $(el).find('img').first();
    const title = clean(
      img.attr('alt') ||
        $(el).find('.movie-list-card__title').attr('data-original-title') ||
        $(el).find('.movie-list-card__title').text()
    );

    const episode = (title.match(/Episode\s*(\d+)/i) || [])[1];

    items.push({
      title: title.replace(/\s*Episode\s*\d+\s*$/i, ''),
      slug,
      url,
      poster: img.attr('src') || img.attr('data-src') || '',
      episode: episode ? Number(episode) : null,
    });
  });

  return items;
};

const parsePopularRail = ($) => {
  const items = [];
  const seen = new Set();

  $('a.right-rail-popular-card[href*="/nonton/"]').each((_, el) => {
    const url = $(el).attr('href') || '';
    const slug = slugOf(url);

    if (!slug || seen.has(slug)) return;
    seen.add(slug);

    items.push({
      title: clean($(el).text()).replace(/^\d+\s*/, ''),
      slug,
      url,
      poster: $(el).find('img').attr('src') || '',
    });
  });

  return items;
};

const ajaxList = async (pagePath, ajaxPath, pageNum) => {
  const first = await loadPage(`${BASE_URL}${pagePath}`);
  const token = (first.html.match(/token_now\s*=\s*"([^"]+)"/) || [])[1];

  if (!token) {
    throw new AppError('Token halaman tidak ditemukan', {
      status: 502,
      code: 'PARSE_ERROR',
    });
  }

  const cookie = (first.headers['set-cookie'] || [])
    .map((c) => c.split(';')[0])
    .join('; ');

  const body = new URLSearchParams({
    token,
    page: String(pageNum),
  }).toString();

  const r = await request({
    method: 'post',
    url: `${BASE_URL}${ajaxPath}`,
    data: body,
    headers: {
      ...DEFAULT_HEADERS,
      cookie,
      'content-type': 'application/x-www-form-urlencoded',
      'x-requested-with': 'XMLHttpRequest',
      referer: `${BASE_URL}${pagePath}`,
    },
  });

  if (r.status !== 200) {
    throw new AppError(`${ajaxPath}: HTTP ${r.status}`, {
      status: 502,
      code: 'SOURCE_UNAVAILABLE',
    });
  }

  return parseCards(cheerio.load(r.data));
};

const fetchHome = async () => {
  const latest = await loadPage(`${BASE_URL}/list/1`);
  const items = parseCards(latest.$);
  if (!items.length) {
    throw new AppError('home: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }

  return {
    total: items.length,
    latest: items,
    popular: parsePopularRail(latest.$),
  };
};

const fetchLatest = async (pageNum = 1) => {
  const p = Math.max(1, Number(pageNum) || 1);
  const { $ } = await loadPage(`${BASE_URL}/list/${p}`);
  const items = parseCards($);
  if (!items.length) {
    throw new AppError('latest: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { page: p, total: items.length, items };
};

const fetchOngoing = async (pageNum = 1) => {
  const p = Math.max(1, Number(pageNum) || 1);
  const items = await ajaxList('/drama-ongoing/', '/ajax/drama/ongoing.php', p);
  if (!items.length) {
    throw new AppError('ongoing: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { page: p, total: items.length, items };
};

const fetchPopular = async (pageNum = 1) => {
  const p = Math.max(1, Number(pageNum) || 1);
  const items = await ajaxList('/drama-populer/', '/ajax/drama/populer.php', p);
  if (!items.length) {
    throw new AppError('populer: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { page: p, total: items.length, items };
};

const fetchTrending = async () => {
  const { $ } = await loadPage(`${BASE_URL}/trending.html`);
  const items = [];
  const seen = new Set();

  $('a.trending-card__title[href*="/nonton/"]').each((_, el) => {
    const url = $(el).attr('href') || '';
    const slug = slugOf(url);
    if (!slug || seen.has(slug)) return;
    seen.add(slug);

    items.push({
      rank: items.length + 1,
      title: clean($(el).text()),
      slug,
      url,
    });
  });

  if (!items.length) {
    throw new AppError('trending: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { total: items.length, items };
};

const fetchGenres = async () => {
  const { $ } = await loadPage(`${BASE_URL}/kategori.html`);
  const items = [];
  const seen = new Set();

  $('a[href*="/kategori/"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const slug = (href.match(/\/kategori\/([^/]+)\//) || [])[1] || '';
    if (!slug || seen.has(slug)) return;
    seen.add(slug);

    const text = clean($(el).text());
    const count = (text.match(/(\d+)\s*$/) || [])[1];

    items.push({
      name: text.replace(/\s*\d+\s*$/, ''),
      slug,
      count: count ? Number(count) : null,
      url: href,
    });
  });

  if (!items.length) {
    throw new AppError('genres: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { total: items.length, items };
};

const fetchGenre = async (slugInput, pageNum = 1) => {
  const slug = String(slugInput || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');

  if (!slug) {
    throw new AppError('genre kosong', { status: 400, code: 'INVALID_INPUT' });
  }

  const p = Math.max(1, Number(pageNum) || 1);
  const { $ } = await loadPage(`${BASE_URL}/kategori/${encodeURIComponent(slug)}/${p}`);
  const items = parseCards($);

  if (!items.length) {
    throw new AppError('genre: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { genre: slug, page: p, total: items.length, items };
};

const fetchSearch = async (qInput) => {
  const q = String(qInput || '').trim();
  if (!q) {
    throw new AppError('kata kunci kosong', { status: 400, code: 'INVALID_INPUT' });
  }

  const { $ } = await loadPage(`${BASE_URL}/cari.html?q=${encodeURIComponent(q)}`);
  const items = parseCards($);

  if (!items.length) {
    throw new AppError('search: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { query: q, total: items.length, items };
};

const fetchDetail = async (input) => {
  const slug = detailSlug(input);
  if (!slug) {
    throw new AppError('slug/url kosong', { status: 400, code: 'INVALID_INPUT' });
  }

  const url = `${BASE_URL}/nonton/${slug}/`;
  const { $ } = await loadPage(url);

  const title =
    clean($('meta[property="og:title"]').attr('content')).replace(/\s*Sub Indo.*$/i, '') ||
    $('h2')
      .map((_, el) => clean($(el).text()))
      .get()
      .find((t) => t && !/^(Cast|Daftar Pemeran|Populer)/i.test(t)) ||
    '';

  if (!title) {
    throw new AppError('detail: judul kosong', { status: 404, code: 'EMPTY_RESULT' });
  }

  const genres = [];
  $('a[href*="/kategori/"]').each((_, el) => {
    const name = clean($(el).text());
    const href = $(el).attr('href') || '';
    const gslug = (href.match(/\/kategori\/([^/]+)\//) || [])[1] || '';

    if (name && gslug && !genres.some((g) => g.slug === gslug)) {
      genres.push({ name, slug: gslug, url: href });
    }
  });

  const cast = [];
  $('a[href*="/artist/"]').each((_, el) => {
    const name = clean($(el).text());
    const href = $(el).attr('href') || '';

    if (name && !cast.some((c) => c.url === href)) {
      cast.push({ name, url: href });
    }
  });

  const episodes = $('.episode-pick-num')
    .map((_, el) => Number(clean($(el).text())))
    .get()
    .filter(Boolean);

  const year = (title.match(/\((\d{4})\)/) || [])[1];

  return {
    title,
    slug,
    url,
    year: year ? Number(year) : null,
    poster: $('meta[property="og:image"]').attr('content') || '',
    synopsis: clean($('meta[property="og:description"]').attr('content')),
    genres,
    cast,
    episodeCount: episodes.length,
    episodes,
  };
};

const fetchJadwal = async () => {
  const { $ } = await loadPage(`${BASE_URL}/jadwal.html`);
  const days = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  const items = [];
  let day = '';

  $('body *').each((_, el) => {
    const tag = (el.tagName || '').toLowerCase();
    const text = clean($(el).clone().children().remove().end().text());
    if (days.includes(text)) day = text;

    if (tag === 'a') {
      const href = $(el).attr('href') || '';
      const slug = slugOf(href);
      if (!slug) return;

      const full = clean($(el).text());
      const time = (full.match(/(\d{2}:\d{2} WIB|Jam tidak pasti)/) || [])[1] || '';
      const title = clean($(el).find('img').attr('alt') || full.replace(time, ''));

      if (
        title &&
        !items.some((x) => x.day === day && x.slug === slug && x.time === time)
      ) {
        items.push({
          day,
          time,
          title,
          slug,
          url: href,
          poster: $(el).find('img').attr('src') || '',
        });
      }
    }
  });

  if (!items.length) {
    throw new AppError('jadwal: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { total: items.length, items };
};

const fetchArtis = async () => {
  const { $ } = await loadPage(`${BASE_URL}/artis.html`);
  const items = [];
  const seen = new Set();

  $('a[href*="artist-detail.html"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const name = clean($(el).text());
    if (!name || seen.has(href)) return;
    seen.add(href);
    items.push({ name, url: href });
  });

  if (!items.length) {
    throw new AppError('artis: hasil kosong', { status: 404, code: 'EMPTY_RESULT' });
  }
  return { total: items.length, items };
};

// Logic stream episode dari scraper kedua, disesuaikan memakai BASE_URL tunggal
async function watchDrakorIdEpisode(slugInput, episode = 1, mode = 'lite') {
  const slug = detailSlug(slugInput);
  if (!slug) {
    throw new AppError('slug kosong', { status: 400, code: 'INVALID_INPUT' });
  }

  const ep = Math.max(1, Number(episode) || 1);
  const safeMode = mode === 'full' ? 'full' : 'lite';
  const watchUrl = `${BASE_URL}/watch-${safeMode}/${slug}/${ep}`;

  const { $ } = await loadPage(watchUrl, {
    referer: `${BASE_URL}/nonton/${slug}/`,
  });

  const streams = [];
  $('iframe').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    if (!src) return;

    if (src.includes('bunny.php')) {
      try {
        const u = new URL(src, BASE_URL);
        const vParam = u.searchParams.get('v');
        const cParam = u.searchParams.get('c');
        const videoUrl = vParam
          ? Buffer.from(vParam, 'base64').toString('utf8')
          : null;
        const coverUrl = cParam
          ? Buffer.from(cParam, 'base64').toString('utf8')
          : null;

        if (videoUrl) {
          streams.push({
            mode: safeMode,
            player_url: src,
            stream_url: videoUrl,
            cover_url: coverUrl,
          });
        }
      } catch {
        // Lewati iframe yang gagal di-decode
      }
    } else if (!src.includes('youtube.com')) {
      streams.push({
        mode: safeMode,
        player_url: src,
        stream_url: src,
      });
    }
  });

  return {
    watch_url: watchUrl,
    slug,
    episode: ep,
    streams,
  };
}

module.exports = {
  fetchHome,
  fetchLatest,
  fetchOngoing,
  fetchPopular,
  fetchTrending,
  fetchGenres,
  fetchGenre,
  fetchSearch,
  fetchDetail,
  fetchJadwal,
  fetchArtis,
  watchDrakorIdEpisode,
};