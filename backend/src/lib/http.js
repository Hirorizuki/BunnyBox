const axios = require('axios');
const cheerio = require('cheerio');
const { REQUEST_TIMEOUT_MS } = require('../config/env');
const { AppError } = require('./errors');

const DEFAULT_HEADERS = {
  'user-agent':
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Mobile Safari/537.36',
  'accept-language': 'id-ID,id;q=0.9',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();

const request = async (config, tries = 3) => {
  for (let i = 1; ; i++) {
    let res;
    try {
      res = await axios({
        timeout: REQUEST_TIMEOUT_MS,
        headers: DEFAULT_HEADERS,
        validateStatus: () => true,
        ...config,
      });
    } catch (e) {
      if (i >= tries) {
        const isTimeout = e.code === 'ECONNABORTED';
        throw new AppError(e.message || 'Gagal menghubungi sumber', {
          status: isTimeout ? 504 : 502,
          code: isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
        });
      }
      await sleep(i * 1000);
      continue;
    }

    if (![429, 502, 503, 504].includes(res.status) || i >= tries) {
      return res;
    }

    const wait = Number(res.headers['retry-after']) * 1000 || i * 1500;
    if (wait > 10000) return res;
    await sleep(wait);
  }
};

const loadPage = async (url, extraHeaders = {}) => {
  const r = await request({
    url,
    headers: { ...DEFAULT_HEADERS, ...extraHeaders },
  });

  if (r.status !== 200) {
    throw new AppError(`${url}: HTTP ${r.status}`, {
      status: r.status === 404 ? 404 : 502,
      code: r.status === 404 ? 'NOT_FOUND' : 'SOURCE_UNAVAILABLE',
    });
  }

  return {
    $: cheerio.load(r.data),
    html: String(r.data),
    headers: r.headers,
  };
};

module.exports = {
  DEFAULT_HEADERS,
  clean,
  request,
  loadPage,
};