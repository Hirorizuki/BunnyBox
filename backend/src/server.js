const path = require('path');
const express = require('express');
const cors = require('cors');
const { PORT, BASE_URL } = require('./config/env');
const apiRoutes = require('./routes/api.routes');

const app = express();

app.use(cors());
app.use(express.json());

// Serve folder web/ jika sudah ada
const webDir = path.resolve(__dirname, '../../web');
app.use(express.static(webDir));

app.use('/api', apiRoutes);

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'boba-drama-backend', baseUrl: BASE_URL });
});

app.listen(PORT, () => {
  console.log(`BobaDrama backend berjalan di http://localhost:${PORT}`);
  console.log(`Sumber katalog & stream: ${BASE_URL}`);
});