const express = require('express');
const path = require('path');
const locations = require('./data/locations.json');

const app = express();
const SCALE = 2000000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

function distanceBetween(a, b) {
  const rad = deg => deg * Math.PI / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

app.get('/api/game', (req, res) => {
  const deck = [...locations];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  res.json(deck.slice(0, 8).map(({ id, imageId }) => ({ id, imageId })));
});

app.post('/api/answer', (req, res) => {
  const { id, lat, lng } = req.body || {};
  const real = locations.find(location => location.id === id);
  if (!real || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'Неверный запрос' });
  }
  const distance = distanceBetween({ lat, lng }, real);
  res.json({
    distance,
    points: Math.round(5000 * Math.exp(-distance / SCALE)),
    lat: real.lat,
    lng: real.lng
  });
});

app.listen(3000, () => console.log('Откройте http://localhost:3000'));