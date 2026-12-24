class AppError extends Error {
  constructor(message, { status = 500, code = 'SCRAPE_FAILED' } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
  }
}

module.exports = { AppError };