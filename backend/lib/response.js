const ok = (data, status = 200) => ({
  ok: true,
  status,
  data,
});

const fail = (message, status = 500, code = 'INTERNAL_ERROR') => ({
  ok: false,
  status,
  data: {
    code,
    message: String(message || 'Terjadi kesalahan'),
  },
});

module.exports = { ok, fail };