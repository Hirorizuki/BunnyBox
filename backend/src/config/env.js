const path = require('path');
const dotenv = require('dotenv');

// Muat .env dari root repo (boba-drama/.env) atau dari backend/.env
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

const parseBaseUrls = () => {
  const primary = (process.env.BASE_URL || 'https://drakorid.to').replace(/\/+$/, '');
  const fallbacks = String(process.env.FALLBACK_BASE_URLS || 'https://drakorid.co')
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter((u) => u && u !== primary);

  return [primary, ...fallbacks];
};

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  BASE_URL: (process.env.BASE_URL || 'https://drakorid.to').replace(/\/+$/, ''),
  BASE_URLS: parseBaseUrls(),
  REQUEST_TIMEOUT_MS: Number(process.env.REQUEST_TIMEOUT_MS) || 25000,
  CACHE_TTL_DEFAULT_MS: Number(process.env.CACHE_TTL_DEFAULT_MS) || 5 * 60 * 1000,
};