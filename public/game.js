const ROUNDS = 5;
const screens = ['start-screen', 'game-screen', 'final-screen'];
const byId = id => document.getElementById(id);

let deck, round, total, guess, current, loaded, results;
let viewer, map, layer;

function showScreen(name) {
  screens.forEach(id => byId(id).hidden = id !== name);
}

function message(text) {
  byId('round-result').textContent = text;
  byId('round-result').hidden = !text;
}

function updateAnswerButton() {
  byId('answer-btn').disabled = !(loaded && guess);
}

function init() {
  if (map) {
    map.invalidateSize();
    viewer.resize();
    return;
  }
  map = L.map('map');
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  map.on('click', e => {
    if (byId('answer-btn').hidden) return;
    layer.clearLayers();
    guess = e.latlng.wrap();
    L.circleMarker(e.latlng, { color: '#12343b', fillColor: '#ffb000', fillOpacity: 1 }).addTo(layer);
    updateAnswerButton();
  });
  viewer = new mapillary.Viewer({
    accessToken: MAPILLARY_TOKEN,
    container: 'panorama',
    component: { cover: false }
  });
}

async function startGame() {
  try {
    const response = await fetch('/api/game');
    if (!response.ok) throw new Error(response.status);
    deck = await response.json();
  } catch (error) {
    alert('Сервер не отвечает. Запущен ли node server.js?');
    return;
  }
  round = 0;
  total = 0;
  results = [];
  byId('score').textContent = 0;
  showScreen('game-screen');
  init();
  startRound();
}

async function startRound() {
  guess = null;
  loaded = false;
  layer.clearLayers();
  map.setView([20, 0], 1);
  byId('round').textContent = round + 1;
  byId('answer-btn').hidden = false;
  byId('next-btn').hidden = true;
  updateAnswerButton();
  message('Загружаю панораму…');

  while (deck[round]) {
    current = deck[round];
    try {
      await viewer.moveTo(current.imageId);
      loaded = true;
      message('');
      updateAnswerButton();
      return;
    } catch (error) {
      console.error('Не открылся снимок', current.imageId, error);
      deck.splice(round, 1);
    }
  }
  message('Не удалось загрузить панораму. Проверьте интернет и токен и обновите страницу.');
}

async function answer() {
  byId('answer-btn').disabled = true;
  let result;
  try {
    const response = await fetch('/api/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: current.id, lat: guess.lat, lng: guess.lng })
    });
    if (!response.ok) throw new Error(response.status);
    result = await response.json();
  } catch (error) {
    message('Не удалось отправить ответ. Попробуйте ещё раз.');
    updateAnswerButton();
    return;
  }
  const { distance, points } = result;
  const real = L.latLng(result.lat, result.lng);
  total += points;
  results.push({ distance, points });
  byId('score').textContent = total;

  const shown = L.latLng(real.lat, real.lng + 360 * Math.round((guess.lng - real.lng) / 360));
  layer.clearLayers();
  L.circleMarker(guess, { color: '#12343b', fillColor: '#ffb000', fillOpacity: 1 }).addTo(layer);
  L.circleMarker(shown, { color: '#12343b', fillColor: '#2e9e5b', fillOpacity: 1 }).addTo(layer);
  L.polyline([guess, shown], { color: '#12343b', dashArray: '6' }).addTo(layer);
  map.fitBounds([guess, shown], { padding: [30, 30], maxZoom: 10 });

  message(`Расстояние: ${(distance / 1000).toFixed(1)} км. Очки: ${points}`);
  byId('answer-btn').hidden = true;
  byId('next-btn').hidden = false;
  byId('next-btn').textContent = round === ROUNDS - 1 ? 'Показать итог' : 'Следующий раунд';
}

function nextRound() {
  round++;
  if (round < ROUNDS) return startRound();
  byId('total').textContent = total;
  byId('summary').replaceChildren(...results.map(({ distance, points }) => {
    const li = document.createElement('li');
    li.textContent = `${(distance / 1000).toFixed(1)} км, очки: ${points}`;
    return li;
  }));
  showScreen('final-screen');
}

byId('start-btn').addEventListener('click', startGame);
byId('answer-btn').addEventListener('click', answer);
byId('next-btn').addEventListener('click', nextRound);
byId('restart-btn').addEventListener('click', () => showScreen('start-screen'));