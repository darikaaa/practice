const screens = ['start-screen', 'game-screen', 'final-screen'];
const byId = id => document.getElementById(id);

function showScreen(name) {
  screens.forEach(id => byId(id).hidden = id !== name);
}

byId('start-btn').addEventListener('click', () => showScreen('game-screen'));
byId('restart-btn').addEventListener('click', () => showScreen('start-screen'));
byId('score-form').addEventListener('submit', e => e.preventDefault());