  const game = document.getElementById('game');
  const overlay = document.getElementById('overlay');

  const hitSound = new Audio('sounds/hit.mp3');
  const failSound = new Audio('sounds/fail.mp3');
  const bgMusic = new Audio('sounds/bg.mp3');

  bgMusic.loop = true;
  bgMusic.volume = 0.15;

  hitSound.volume = 0.6;
  failSound.volume = 0.6;

  bgMusic.play().catch(() => {});
  hitSound.play().catch(() => {});
  failSound.play().catch(() => {});

  const lang = navigator.language.startsWith('pt') ? 'pt' : navigator.language.startsWith('es') ? 'es' : 'en';

  const text = {
    pt: {
      title: 'Reflexo Insano',
      start: 'Começar',
      wait: 'Espere...',
      tap: 'AGORA!',
      early: 'Cedo demais!',
      score: 'Pontuação',
      record: 'Recorde',
      plays: 'Partidas',
      again: 'Jogar novamente'
    },
    en: {
      title: 'Insane Reflex',
      start: 'Start',
      wait: 'Wait...',
      tap: 'NOW!',
      early: 'Too soon!',
      score: 'Score',
      record: 'Record',
      plays: 'Plays',
      again: 'Play again'
    },
    es: {
      title: 'Reflejo Loco',
      start: 'Empezar',
      wait: 'Espera...',
      tap: '¡AHORA!',
      early: '¡Demasiado pronto!',
      score: 'Puntaje',
      record: 'Récord',
      plays: 'Partidas',
      again: 'Jugar de nuevo'
    }
  }[lang];

  let adsCounter = Number(localStorage.getItem('adsCounter')) || 0;

  let canClick = false;
  let score = 0;
  let timeout;
  let lastTap = 0;

  let record = Number(localStorage.getItem('record')) || 0;
  let plays = Number(localStorage.getItem('plays')) || 0;

  let muted = localStorage.getItem('muted') === 'true';

  let audioUnlocked = false;

  function unlockAudio() {
  if (audioUnlocked) return;
  audioUnlocked = true;

  hitSound.play().then(() => hitSound.pause()).catch(() => {});
  failSound.play().then(() => failSound.pause()).catch(() => {});
  bgMusic.play().then(() => {
    bgMusic.pause();
    bgMusic.currentTime = 0;
  }).catch(() => {});
}

  function maybeShowAd() {
  adsCounter++;
  localStorage.setItem('adsCounter', adsCounter);

  if (adsCounter % 5 === 0) {
    showAd();
  }
}

  function applyMute() {
    const vol = muted ? 0 : 1;
    hitSound.volume = 0.6 * vol;
    failSound.volume = 0.6 * vol;
    bgMusic.volume = 0.15 * vol;
  }
  applyMute();
  function toggleMute() {
  muted = !muted;
  localStorage.setItem('muted', muted);
  applyMute();
  showMenu();
}

  function showMenu() {

  overlay.innerHTML = `
  <h1>${text.title}</h1>
  <p class="stats">${text.record}: ${record} • ${text.plays}: ${plays}</p>
  <button onclick="startGame()">${text.start}</button>
  <button onclick="toggleMute()">
    ${muted ? '🔇 Som desligado' : '🔊 Som ligado'}
  </button>
`;
  }

  function vibrate(ms) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

  function startGame() {
    unlockAudio();
    overlay.style.display = 'none';
    score = 0;
    plays++;
    localStorage.setItem('plays', plays);

    bgMusic.currentTime = 0;
    bgMusic.play().catch(() => {});

    nextRound();
  }

  function nextRound() {
    const intensity = Math.min(1, 0.15 + score * 0.01);
    bgMusic.volume = muted ? 0 : intensity;
    canClick = false;
    game.style.background = '#8e0000';
    game.textContent = text.wait;

    const base = Math.max(600, 3000 - score * 120);
    const delay = base + Math.random() * 400;
    timeout = setTimeout(() => {
      game.style.background = '#00c853';
      game.textContent = text.tap;
      canClick = true;
    }, delay);
  }

  game.addEventListener('touchstart', handleClick);
  game.addEventListener('mousedown', handleClick);

 function handleClick() {
  if (overlay.style.display === 'flex') return;

  const now = Date.now();
  vibrate(30);
  if (now - lastTap < 300) return;
  lastTap = now;

  if (!canClick) {
    gameOver(text.early);
  } else {
    hitSound.currentTime = 0;
    hitSound.play().catch(() => {});

    score++;
    nextRound();
  }
}
function gameOver(msg) {
  
  vibrate([100, 50, 100]);
  maybeShowAd();
  clearTimeout(timeout);

  failSound.currentTime = 0;
  failSound.play().catch(() => {});
  bgMusic.pause();

  if (score > record) {
    record = score;
    localStorage.setItem('record', record);
  }

  overlay.innerHTML = `
    <h1>${msg}</h1>
    <p>${text.score}: ${score}</p>
    <p class="stats">${text.record}: ${record}</p>
    <button onclick="startGame()">${text.again}</button>
  `;
  overlay.style.display = 'flex';
}
  showMenu();