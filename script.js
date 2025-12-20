import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const game = document.getElementById('game')
const overlay = document.getElementById('overlay')

const SUPABASE_URL = 'https://ggzzjboubjikchwumwqac.supabase.co'
const SUPABASE_KEY = 'YOUR_ANON_KEY'
const db = createClient(SUPABASE_URL, SUPABASE_KEY)

const hitSound = new Audio('./sound/hit.mp3')
const failSound = new Audio('./sound/fail.mp3')
const bgMusic = new Audio('./sound/bg.mp3')
bgMusic.loop = true

let audioUnlocked = false
let muted = localStorage.getItem('muted') === 'true'
let canClick = false, score = 0, greenTime = 0, lastReaction = 0, timeout=null, reactionTimeout=null
let nickname = localStorage.getItem('nickname') || ''

function unlockAudio() {
  if (audioUnlocked) return
  audioUnlocked = true
  ;[hitSound, failSound, bgMusic].forEach(a=>{
    a.play().then(()=>{a.pause(); a.currentTime=0}).catch(()=>{})
  })
}

function applyMute() {
  const v = muted ? 0 : 1
  hitSound.volume = 0.6*v
  failSound.volume = 0.6*v
  bgMusic.volume = 0.15*v
}
applyMute()

function showOverlay(html) {
  overlay.innerHTML = html
  overlay.style.display='flex'
  overlay.style.pointerEvents='auto'
}

function hideOverlay() {
  overlay.style.display='none'
  overlay.style.pointerEvents='none'
}

function showNicknameScreen(){
  showOverlay(`
    <h1>👤 Seu Nickname</h1>
    <input id="nicknameInput" maxlength="12" placeholder="Ex: Sophii" />
    <button onclick="saveNickname()">Salvar</button>
  `)
}

function saveNickname(){
  const name = document.getElementById('nicknameInput').value.trim()
  if(!name) return
  nickname = name.slice(0,12)
  localStorage.setItem('nickname', nickname)
  showMenu()
}

function showMenu(){
  game.style.background='linear-gradient(to bottom, #5b2c91ff, #3f5fa0ff)'
  showOverlay(`
    <div class="top-left">
      <button class="circle-btn" onclick="toggleMute()">${muted?'🔇':'🔊'}</button>
      <button id="rankingBtn" onclick="showRankings()">🏆</button>
    </div>
    <div class="top-right">
      <button class="circle-btn" onclick="showMenu()">⬅</button>
    </div>
    <button onclick="startGame()">▶ Começar</button>
  `)
}

function startGame(){
  unlockAudio()
  hideOverlay()
  score=0
  lastReaction=0
  bgMusic.currentTime=0
  bgMusic.play().catch(()=>{})
  nextRound()
}

function nextRound(){
  canClick=false
  game.style.background='linear-gradient(to bottom, #8e0000, #ff4c4c)'
  game.textContent='Espere...'
  clearTimeout(timeout)
  clearTimeout(reactionTimeout)
  const delay=Math.max(600,3000-score*120)+Math.random()*400
  timeout=setTimeout(()=>{
    canClick=true
    greenTime=performance.now()
    game.style.background='linear-gradient(to bottom, #00c853, #66ff88)'
    game.textContent='AGORA!'
    reactionTimeout=setTimeout(()=>{if(canClick) gameOver('Demorou demais!')},800)
  },delay)
}

game.addEventListener('pointerdown', ()=>{
  if(!canClick){ gameOver('Cedo demais!'); return }
  canClick=false
  lastReaction=Math.round(performance.now()-greenTime)
  hitSound.currentTime=0
  hitSound.play().catch(()=>{})
  score++
  nextRound()
})

function gameOver(msg){
  canClick=false
  clearTimeout(timeout)
  clearTimeout(reactionTimeout)
  bgMusic.pause()
  failSound.play().catch(()=>{})
  if(score>0 && lastReaction>0){
    db.from('rankings').insert([{nickname,score,reaction:lastReaction}])
      .catch(err=>console.error('Erro insert:',err))
  }
  showOverlay(`
    <h1>${msg}</h1>
    <p>Pontuação: ${score}</p>
    <p>⏱ ${lastReaction} ms</p>
    <button onclick="startGame()">🔁 Jogar novamente</button>
    <button onclick="showMenu()">⬅ Menu</button>
  `)
}

async function showRankings(){
  showOverlay('<h1>🏆 Rankings</h1><p>Carregando...</p>')
  const {data,error}=await db.from('rankings')
    .select('nickname,score,reaction')
    .order('score',{ascending:false})
    .order('reaction',{ascending:true})
    .limit(10)
  if(error){ console.error(error); showOverlay(`<p>Erro ao carregar ranking</p><button onclick="showMenu()">⬅ Menu</button>`); return }
  const list = data.map((r,i)=>`<li>${i+1}. ${r.nickname} — ${r.score} pts • ${r.reaction} ms</li>`).join('')
  showOverlay(`
    <h1>🏆 Rankings</h1>
    <ol>${list}</ol>
    <button onclick="showMenu()">⬅ Menu</button>
  `)
}

window.startGame=startGame
window.showMenu=showMenu
window.showRankings=showRankings
window.toggleMute=()=>{
  muted=!muted
  localStorage.setItem('muted',muted)
  applyMute()
  showMenu()
}
window.saveNickname=saveNickname

if(!nickname) showNicknameScreen()
else showMenu()
