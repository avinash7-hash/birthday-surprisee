/* =========================================================
   0. CONFIG — edit these two lines to personalize
========================================================= */
const CONFIG = {
  partnerName: "Puna",   // <- her pet name
  signOff: "Mame"        // <- your sign-off
};
document.querySelectorAll('.js-name').forEach(el => el.textContent = CONFIG.partnerName);
document.querySelectorAll('.js-signoff').forEach(el => el.textContent = CONFIG.signOff);

/* =========================================================
   Shared state
========================================================= */
const state = { muted: false };
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const dpr = Math.min(window.devicePixelRatio || 1, 2);

/* =========================================================
   1. LOADER
========================================================= */
let loaderHidden = false;
function hideLoader(){
  if (loaderHidden) return;
  loaderHidden = true;
  const loader = document.getElementById('siteLoader');
  if (loader) loader.classList.add('is-hidden');
}
window.addEventListener('load', hideLoader);
setTimeout(hideLoader, 2200);

/* =========================================================
   2. TINY WEB AUDIO CHIMES (no external files, no copyright risk)
========================================================= */
let audioCtx = null;
function ensureAudio(){
  if (!audioCtx){
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch(e){ audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}
function playChime(kind){
  if (!state.muted && audioCtx){
    const now = audioCtx.currentTime;
    const notesMap = {
      soft: [660, 880],
      open: [740, 988],
      blow: [523.25, 659.25, 783.99]
    };
    const notes = notesMap[kind] || notesMap.soft;
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = now + i * 0.14;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 1);
    });
  }
}
function unlockAudioOnce(){
  ensureAudio();
  document.removeEventListener('pointerdown', unlockAudioOnce);
  document.removeEventListener('keydown', unlockAudioOnce);
}
document.addEventListener('pointerdown', unlockAudioOnce, { once:true });
document.addEventListener('keydown', unlockAudioOnce, { once:true });

/* =========================================================
   3. SOUND TOGGLE (master mute for chimes + video)
========================================================= */
const soundToggle = document.getElementById('soundToggle');
soundToggle.addEventListener('click', () => {
  state.muted = !state.muted;
  soundToggle.setAttribute('aria-pressed', String(state.muted));
  const vid = document.getElementById('surpriseVideo');
  if (vid && !vid.paused) vid.muted = state.muted;
});

/* =========================================================
   4. SCROLL PROGRESS BAR
========================================================= */
const progressFill = document.getElementById('progressFill');
let progressTicking = false;
function updateProgress(){
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
  progressFill.style.width = pct + '%';
  progressTicking = false;
}
window.addEventListener('scroll', () => {
  if (!progressTicking){ requestAnimationFrame(updateProgress); progressTicking = true; }
}, { passive:true });
updateProgress();

/* =========================================================
   5. CURSOR GLOW (desktop / fine pointers only)
========================================================= */
const cursorGlow = document.getElementById('cursorGlow');
window.addEventListener('pointermove', (e) => {
  if (e.pointerType && e.pointerType !== 'mouse') return;
  cursorGlow.style.opacity = '1';
  cursorGlow.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
});
window.addEventListener('pointerdown', (e) => {
  if (e.pointerType && e.pointerType !== 'mouse') return;
  cursorGlow.style.transform += ' scale(0.7)';
  setTimeout(() => { cursorGlow.style.transform = cursorGlow.style.transform.replace(' scale(0.7)',''); }, 160);
});
document.addEventListener('mouseleave', () => cursorGlow.style.opacity = '0');

/* =========================================================
   6. SCROLL REVEALS + TILTS
========================================================= */
document.querySelectorAll('[data-tilt]').forEach(el => {
  el.style.setProperty('--tilt', el.getAttribute('data-tilt') + 'deg');
});
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting){
      entry.target.classList.add('is-in');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold:0.16, rootMargin:'0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach(el => revealObserver.observe(el));

document.getElementById('scrollCue').addEventListener('click', () => {
  document.getElementById('chapter-one').scrollIntoView({ behavior:'smooth' });
});

/* =========================================================
   7. SHARED PARTICLE SHAPES (used by ambient + finale burst)
========================================================= */
function drawHeart(ctx, s){
  ctx.beginPath();
  ctx.moveTo(0, s*0.3);
  ctx.bezierCurveTo(0,-s*0.2, -s,-s*0.2, -s, s*0.25);
  ctx.bezierCurveTo(-s, s*0.65, 0, s*0.9, 0, s*1.1);
  ctx.bezierCurveTo(0, s*0.9, s, s*0.65, s, s*0.25);
  ctx.bezierCurveTo(s,-s*0.2, 0,-s*0.2, 0, s*0.3);
  ctx.closePath();
}
function drawSpark(ctx, s){
  ctx.beginPath();
  for (let i=0; i<4; i++){
    const a = (Math.PI/2)*i;
    ctx.lineTo(Math.cos(a)*s, Math.sin(a)*s);
    const a2 = a + Math.PI/4;
    ctx.lineTo(Math.cos(a2)*s*0.35, Math.sin(a2)*s*0.35);
  }
  ctx.closePath();
}
function drawPetal(ctx, s){
  ctx.beginPath();
  ctx.ellipse(0,0, s*0.55, s, 0, 0, Math.PI*2);
}

/* =========================================================
   8. AMBIENT CANVAS (site-wide floating hearts / sparkles / petals)
========================================================= */
const ambientCanvas = document.getElementById('ambientCanvas');
const actx = ambientCanvas.getContext('2d');
const ambientPalette = ['#E8A798', '#F4B942', '#8FAE86', '#D6836F'];
let ambientParticles = [];
let ambientRAF = null;

function resizeAmbient(){
  ambientCanvas.width = window.innerWidth * dpr;
  ambientCanvas.height = window.innerHeight * dpr;
  ambientCanvas.style.width = window.innerWidth + 'px';
  ambientCanvas.style.height = window.innerHeight + 'px';
  actx.setTransform(dpr,0,0,dpr,0,0);
}
function makeAmbientParticle(randomY){
  const types = ['heart','spark','petal'];
  return {
    type: types[Math.floor(Math.random()*types.length)],
    x: Math.random()*window.innerWidth,
    y: randomY ? Math.random()*window.innerHeight : window.innerHeight + Math.random()*200,
    size: 6 + Math.random()*9,
    speed: 0.22 + Math.random()*0.45,
    drift: (Math.random()-0.5)*0.7,
    phase: Math.random()*Math.PI*2,
    rot: Math.random()*Math.PI*2,
    rotSpeed: (Math.random()-0.5)*0.01,
    opacity: 0.22 + Math.random()*0.3,
    colorIdx: Math.floor(Math.random()*ambientPalette.length)
  };
}
function initAmbient(){
  const count = window.innerWidth < 640 ? 14 : 24;
  ambientParticles = Array.from({length:count}, () => makeAmbientParticle(true));
}
function renderAmbient(t){
  actx.clearRect(0,0, window.innerWidth, window.innerHeight);
  ambientParticles.forEach(p => {
    p.y -= p.speed;
    p.x += Math.sin(t*0.0009 + p.phase) * p.drift * 0.5;
    p.rot += p.rotSpeed;
    if (p.y < -40){ p.y = window.innerHeight + 40; p.x = Math.random()*window.innerWidth; }
    actx.save();
    actx.translate(p.x, p.y);
    actx.rotate(p.rot);
    actx.globalAlpha = p.opacity;
    actx.fillStyle = ambientPalette[p.colorIdx];
    if (p.type === 'heart') drawHeart(actx, p.size*0.5);
    else if (p.type === 'spark') drawSpark(actx, p.size*0.5);
    else drawPetal(actx, p.size*0.5);
    actx.fill();
    actx.restore();
  });
}
function loopAmbient(t){
  renderAmbient(t);
  ambientRAF = requestAnimationFrame(loopAmbient);
}
function startAmbient(){
  if (prefersReducedMotion) return;
  resizeAmbient();
  initAmbient();
  if (!ambientRAF) ambientRAF = requestAnimationFrame(loopAmbient);
}
function stopAmbient(){
  if (ambientRAF) cancelAnimationFrame(ambientRAF);
  ambientRAF = null;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopAmbient(); else startAmbient();
});
let ambientResizeTO;
window.addEventListener('resize', () => {
  clearTimeout(ambientResizeTO);
  ambientResizeTO = setTimeout(() => { if(!prefersReducedMotion){ resizeAmbient(); initAmbient(); } }, 200);
});
startAmbient();

/* =========================================================
   9. CINEMA MOTES (denser, warm, only while section is on screen)
========================================================= */
const cinemaMotesCanvas = document.getElementById('cinemaMotes');
const mctx = cinemaMotesCanvas.getContext('2d');
let moteParticles = [];
let motesRAF = null;
let cinemaVisible = false;

function resizeMotes(){
  const rect = document.getElementById('the-surprise').getBoundingClientRect();
  cinemaMotesCanvas.width = window.innerWidth * dpr;
  cinemaMotesCanvas.height = cinemaMotesCanvas.parentElement.offsetHeight * dpr;
  cinemaMotesCanvas.style.width = window.innerWidth + 'px';
  cinemaMotesCanvas.style.height = cinemaMotesCanvas.parentElement.offsetHeight + 'px';
  mctx.setTransform(dpr,0,0,dpr,0,0);
}
function initMotes(){
  const h = cinemaMotesCanvas.parentElement.offsetHeight;
  moteParticles = Array.from({length: window.innerWidth<640?10:18}, () => ({
    x: Math.random()*window.innerWidth,
    y: Math.random()*h,
    size: 1 + Math.random()*2.4,
    speed: 0.08 + Math.random()*0.18,
    drift: (Math.random()-0.5)*0.3,
    phase: Math.random()*Math.PI*2,
    opacity: 0.1 + Math.random()*0.35
  }));
}
function renderMotes(t){
  const h = cinemaMotesCanvas.parentElement.offsetHeight;
  mctx.clearRect(0,0, window.innerWidth, h);
  if (cinemaVisible && !prefersReducedMotion){
    moteParticles.forEach(p => {
      p.y -= p.speed;
      p.x += Math.sin(t*0.0006 + p.phase) * p.drift;
      if (p.y < -10) p.y = h + 10;
      mctx.save();
      mctx.globalAlpha = p.opacity;
      mctx.fillStyle = '#F4B942';
      mctx.beginPath();
      mctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
      mctx.fill();
      mctx.restore();
    });
  }
  motesRAF = requestAnimationFrame(renderMotes);
}
function startCinemaMotes(){
  if (motesRAF || prefersReducedMotion) return;
  resizeMotes();
  initMotes();
  motesRAF = requestAnimationFrame(renderMotes);
}
const cinemaStage = document.getElementById('cinemaStage');
const cinemaObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    cinemaVisible = entry.isIntersecting;
    if (cinemaVisible){
      startCinemaMotes();
      cinemaStage.classList.add('is-active');
    }
  });
}, { threshold:0.2 });
cinemaObserver.observe(document.getElementById('the-surprise'));

/* =========================================================
   10. THE CINEMATIC REVEAL + VIDEO
========================================================= */
const revealBtn = document.getElementById('revealBtn');
const cinemaIntro = document.getElementById('cinemaIntro');
const videoFrame = document.getElementById('videoFrame');
const video = document.getElementById('surpriseVideo');
const videoMuteBtn = document.getElementById('videoMute');
const videoError = document.getElementById('videoError');
const videoRetry = document.getElementById('videoRetry');

function showVideoError(){ videoError.hidden = false; }

revealBtn.addEventListener('click', () => {
  ensureAudio();
  playChime('soft');
  cinemaIntro.classList.add('is-hidden');
  videoFrame.classList.add('is-visible');
  video.muted = state.muted;
  const playPromise = video.play();
  if (playPromise && playPromise.catch){
    playPromise.catch(() => {
      video.muted = true;
      videoMuteBtn.textContent = '🔇';
      video.play().catch(showVideoError);
    });
  }
});

videoMuteBtn.addEventListener('click', () => {
  video.muted = !video.muted;
  videoMuteBtn.textContent = video.muted ? '🔇' : '🔊';
});

videoFrame.addEventListener('click', (e) => {
  if (e.target.closest('.video-mute, .video-error')) return;
  if (!videoFrame.classList.contains('is-visible')) return;
  if (video.paused) video.play().catch(showVideoError); else video.pause();
});

video.addEventListener('error', showVideoError);
videoRetry.addEventListener('click', () => {
  videoError.hidden = true;
  video.load();
  video.play().catch(showVideoError);
});

video.addEventListener('ended', () => {
  setTimeout(() => {
    document.getElementById('finale').scrollIntoView({ behavior:'smooth' });
  }, 700);
});

/* =========================================================
   11. GIFT BOX SURPRISE
========================================================= */
const giftBox = document.getElementById('giftBox');
const giftModal = document.getElementById('giftModal');
const giftBackdrop = document.getElementById('giftBackdrop');
const giftClose = document.getElementById('giftClose');

function openGiftModal(){
  giftModal.classList.add('is-open');
  giftModal.setAttribute('aria-hidden', 'false');
}
function closeGiftModal(){
  giftModal.classList.remove('is-open');
  giftModal.setAttribute('aria-hidden', 'true');
}
giftBox.addEventListener('click', () => {
  ensureAudio();
  if (giftBox.classList.contains('is-open')){ openGiftModal(); return; }
  giftBox.classList.add('is-open');
  playChime('open');
  spawnMiniBurst(giftBox);
  setTimeout(openGiftModal, 380);
});
giftClose.addEventListener('click', closeGiftModal);
giftBackdrop.addEventListener('click', closeGiftModal);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeGiftModal(); });

/* =========================================================
   12. FINALE FX — confetti / fireworks / balloons burst
========================================================= */
const finaleFxCanvas = document.getElementById('finaleFx');
const fctx = finaleFxCanvas.getContext('2d');
const fxPalette = ['#E8A798', '#F4B942', '#8FAE86', '#D6836F', '#FBEEE6'];
let fxParticles = [];
let fxRAF = null;

function resizeFinaleFx(){
  finaleFxCanvas.width = window.innerWidth * dpr;
  finaleFxCanvas.height = window.innerHeight * dpr;
  finaleFxCanvas.style.width = window.innerWidth + 'px';
  finaleFxCanvas.style.height = window.innerHeight + 'px';
  fctx.setTransform(dpr,0,0,dpr,0,0);
}
function spawnBurst(cx, cy, count){
  for (let i=0; i<count; i++){
    const angle = Math.random()*Math.PI*2;
    const speed = 2 + Math.random()*5;
    fxParticles.push({
      x:cx, y:cy,
      vx:Math.cos(angle)*speed, vy:Math.sin(angle)*speed - 2,
      size:4 + Math.random()*5,
      rot:Math.random()*Math.PI*2, rotSpeed:(Math.random()-0.5)*0.3,
      color: fxPalette[Math.floor(Math.random()*fxPalette.length)],
      life:0, maxLife: 60 + Math.random()*45,
      shape: Math.random()<0.18 ? 'heart' : (Math.random()<0.5 ? 'rect' : 'circle')
    });
  }
}
function fxTick(){
  fctx.clearRect(0,0, window.innerWidth, window.innerHeight);
  fxParticles.forEach(p => {
    p.life++;
    p.x += p.vx; p.y += p.vy;
    p.vy += 0.05;
    p.vx *= 0.996;
    p.rot += p.rotSpeed;
    const alpha = Math.max(0, 1 - p.life/p.maxLife);
    fctx.save();
    fctx.translate(p.x, p.y);
    fctx.rotate(p.rot);
    fctx.globalAlpha = alpha;
    fctx.fillStyle = p.color;
    if (p.shape==='rect') fctx.fillRect(-p.size/2,-p.size/2, p.size, p.size*0.6);
    else if (p.shape==='circle'){ fctx.beginPath(); fctx.arc(0,0,p.size/2,0,Math.PI*2); fctx.fill(); }
    else { drawHeart(fctx, p.size*0.5); fctx.fill(); }
    fctx.restore();
  });
  fxParticles = fxParticles.filter(p => p.life < p.maxLife);
  if (fxParticles.length > 0){ fxRAF = requestAnimationFrame(fxTick); }
  else { fctx.clearRect(0,0,window.innerWidth, window.innerHeight); fxRAF = null; }
}
function ensureFxLoop(){ if (!fxRAF) fxRAF = requestAnimationFrame(fxTick); }

function spawnMiniBurst(el){
  if (prefersReducedMotion) return;
  resizeFinaleFx();
  const r = el.getBoundingClientRect();
  spawnBurst(r.left + r.width/2, r.top + r.height/2, 26);
  ensureFxLoop();
}

function spawnBalloons(){
  const colors = ['#E8A798', '#F4B942', '#8FAE86', '#D6836F'];
  for (let i=0; i<7; i++){
    setTimeout(() => {
      const b = document.createElement('div');
      b.className = 'fx-balloon';
      b.style.left = (8 + Math.random()*80) + 'vw';
      b.style.setProperty('--balloon-color', colors[i % colors.length]);
      b.style.setProperty('--sway', (Math.random()*50 - 25) + 'px');
      b.style.animationDuration = (5 + Math.random()*2.5) + 's';
      document.body.appendChild(b);
      b.addEventListener('animationend', () => b.remove());
    }, i*220);
  }
}

function launchFinaleBurst(){
  if (prefersReducedMotion) return;
  resizeFinaleFx();
  spawnBurst(window.innerWidth/2, window.innerHeight*0.35, 90);
  [300, 900, 1500].forEach(delay => {
    setTimeout(() => {
      spawnBurst(window.innerWidth*(0.25+Math.random()*0.5), window.innerHeight*(0.22+Math.random()*0.22), 55);
    }, delay);
  });
  ensureFxLoop();
  spawnBalloons();
}
let fxResizeTO;
window.addEventListener('resize', () => { clearTimeout(fxResizeTO); fxResizeTO = setTimeout(resizeFinaleFx, 200); });

/* =========================================================
   13. GRAND FINALE — cake, candles, wish reveal
========================================================= */
const cakeSvg = document.getElementById('cakeSvg');
const blowBtn = document.getElementById('blowBtn');
const wishText = document.getElementById('wishText');
const wishLines = wishText.querySelectorAll('.wish-line');
const wishSignoff = document.querySelector('.wish-signoff');
const replayBtn = document.getElementById('replayBtn');

let cakeState = { triggered:false, blown:false, autoTimer:null };

function blowOutCandles(){
  if (cakeState.blown) return;
  cakeState.blown = true;
  clearTimeout(cakeState.autoTimer);
  cakeSvg.classList.add('is-blown');
  blowBtn.classList.add('is-hidden');
  playChime('blow');
  launchFinaleBurst();
  setTimeout(revealWish, 900);
}
blowBtn.addEventListener('click', () => { ensureAudio(); blowOutCandles(); });

function revealWish(){
  wishLines.forEach((el, i) => { setTimeout(() => el.classList.add('is-in'), i*850); });
  const totalDelay = wishLines.length*850 + 400;
  setTimeout(() => wishSignoff.classList.add('is-in'), totalDelay);
  setTimeout(() => replayBtn.classList.add('is-in'), totalDelay + 900);
}

const cakeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !cakeState.triggered){
      cakeState.triggered = true;
      cakeState.autoTimer = setTimeout(blowOutCandles, 3200);
    }
  });
}, { threshold:0.6 });
cakeObserver.observe(document.querySelector('.cake-wrap'));

replayBtn.addEventListener('click', () => {
  document.getElementById('hero').scrollIntoView({ behavior:'smooth' });
  setTimeout(() => {
    cakeSvg.classList.remove('is-blown');
    blowBtn.classList.remove('is-hidden');
    wishLines.forEach(el => el.classList.remove('is-in'));
    wishSignoff.classList.remove('is-in');
    replayBtn.classList.remove('is-in');
    cakeState = { triggered:false, blown:false, autoTimer:null };
    cinemaIntro.classList.remove('is-hidden');
    videoFrame.classList.remove('is-visible');
    video.pause();
    video.currentTime = 0;
  }, 1200);
});
