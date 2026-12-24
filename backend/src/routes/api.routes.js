const express = require('express');
const drakorService = require('../services/drakor.service');

const router = express.Router();

const send = (fn) => async (req, res) => {
  const result = await fn(req);
  res.status(result.status || 200).json(result);
};

router.get('/home', send(() => drakorService.getHome()));
router.get('/latest', send((req) => drakorService.getLatest(req.query.page)));
router.get('/ongoing', send((req) => drakorService.getOngoing(req.query.page)));
router.get('/populer', send((req) => drakorService.getPopular(req.query.page)));
router.get('/trending', send(() => drakorService.getTrending()));
router.get('/genres', send(() => drakorService.getGenres()));
router.get('/genre/:slug', send((req) => drakorService.getGenre(req.params.slug, req.query.page)));
router.get('/search', send((req) => drakorService.search(req.query.q)));
router.get('/detail/:slug', send((req) => drakorService.getDetail(req.params.slug)));
router.get('/episodes/:slug', send((req) => drakorService.getEpisodes(req.params.slug)));
router.get('/watch/:slug/:episode', send((req) => {
  const mode = req.query.mode === 'full' ? 'full' : 'lite';
  return drakorService.getWatch(req.params.slug, req.params.episode, mode);
}));
router.get('/jadwal', send(() => drakorService.getJadwal()));
router.get('/artis', send(() => drakorService.getArtis()));

module.exports = router;