(() => {
  'use strict';
  const game = $('trial'), surface = $('surface'), housing = game.querySelector('.housing');
  const over = $('roundOver'), combo = $('combo');
  const say = (zh,en) => english ? en : zh;
  const still = () => document.documentElement.dataset.motion === 'off';
  const padded = n => String(n).padStart(4,'0');
  let tray, round, action = null, lastShot = null, aim = 7.5;
  let raf = 0, last = 0, popupTime = 0, best = 0;
  let sound = false, soundChosen = false;
  const samples = new Map();
  const bestKey = 'gjk-coinmaw-basic-18-best';
  try { best = Number(localStorage.getItem(bestKey)) || 0; } catch {}

  // Warm the larger frame on intent. The title plate and playable tray
  // stay visible on slow connections or if the cabinet artwork is blocked.
  const cabinet = new Image();
  cabinet.onload = () => housing.classList.add('illuminated');
  function loadCabinet() {
    if (!cabinet.src) cabinet.src = 'assets/cabinet.webp';
  }

  function play(name,volume=.47) {
    if (!sound || !game.open || document.hidden) return;
    if (!samples.has(name)) samples.set(name,new Audio('assets/'+name+'.mp3'));
    const clip = samples.get(name);
    clip.volume = volume;
    clip.currentTime = 0;
    clip.play().catch(()=>{});
  }
  function mute() {
    for (const clip of samples.values()) clip.pause();
  }
  $('trialAudio').onclick = () => {
    soundChosen = true;
    sound = !sound;
    $('trialAudio').setAttribute('aria-pressed',String(sound));
    if (sound) play('coin');
    else mute();
  };

  function notice(text,hot=false) {
    $('tip').textContent = text;
    $('tip').toggleAttribute('data-hot',hot);
  }
  function update() {
    $('bank').textContent = round.left;
    $('points').textContent = padded(round.score);
    $('best').textContent = padded(Math.max(best,round.score));
    if (!round.left) notice(say('结算中…','Counting…'));
    else if (!lastShot) notice(say('点币盘投币 · 从前沿落袋得分','Tap the tray · Push coins over the front'));
    else if (lastShot.count) notice(say('落袋 '+lastShot.count+' 枚 · +'+lastShot.amount+' 分',lastShot.count+' collected · +'+lastShot.amount),true);
    else notice(say('瞄准前沿快掉下来的硬币','Aim behind coins near the edge'));
  }
  function popup(label,detail) {
    const sub = document.createElement('small');
    sub.textContent = detail;
    combo.replaceChildren(label,sub);
    combo.hidden = false;
    popupTime = 920;
  }
  function hidePopup() {
    combo.hidden = true;
    popupTime = 0;
  }
  function finish() {
    best = Math.max(best,round.score);
    try {localStorage.setItem(bestKey,String(best));} catch {}
    $('resultHead').textContent = say('本局得分','Final score');
    $('resultValue').textContent = padded(round.score);
    $('resultSummary').textContent = say('投了 18 枚 · 落袋 '+round.collected+' 枚','18 drops · '+round.collected+' collected');
    $('highScore').textContent = say('本机最高分 ','Best on device ')+best;
    over.hidden = false;
    housing.inert = true;
    play('win');
    $('replay').focus({preventScroll:true});
  }
  function settle(shot) {
    action = null;
    lastShot = shot;
    surface.removeAttribute('aria-busy');
    update();
    if (shot.count) {
      popup('+'+shot.amount,say(shot.count+' 枚落袋',shot.count+' collected'));
      if (shot.amount>=100 || shot.count>=3) play('burst0');
    } else if (!round.left) popupTime = 400;
    $('broadcast').textContent = say('本拍得 '+shot.amount+' 分，剩 '+round.left+' 枚，得分 '+round.score,
      '+'+shot.amount+'. '+round.left+' left. Score '+round.score)+'. '+$('tip').textContent;
  }

  // Closing the cabinet freezes the current stroke until the next visit.
  function running() {return game.open && over.hidden && !document.hidden;}
  function wake() {
    if (raf || !running()) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    mute();
  }
  function tick(now) {
    raf = 0;
    if (!running()) return;
    const dt = Math.min(70,Math.max(0,now-last));
    if (!action && !still() && dt<39) {
      raf = requestAnimationFrame(tick);
      return;
    }
    last = now;
    if (popupTime && (popupTime-=dt)<=0) {
      hidePopup();
      if (!round.left && !action) {finish();return;}
    }
    if (action) {
      const {shot,frame} = action;
      action.frame += dt/(still() ? 9 : 25);
      const crossed = i => frame<i && action.frame>=i;
      if (crossed(4)) play('motor',.26);
      if (shot.drops.some(d=>crossed(d.frame+4))) play('coin',.36);
      if (shot.count>=3 && crossed(18)) play('spill0',.26);
      if (action.frame>=shot.frames.length+6) settle(shot);
    }
    tray.draw(round,aim,action,now,still());
    if (action || popupTime || !still()) raf = requestAnimationFrame(tick);
  }

  function fire() {
    if (!running() || action || !round.left) return;
    hidePopup();
    const shot = round.shoot(aim);
    action = {shot,frame:0};
    surface.setAttribute('aria-busy','true');
    $('bank').textContent = round.left;
    play('insert');
    notice(say('推板前进…','Pushing…'));
    wake();
  }
  function move(x) {
    if (!running() || action) return;
    aim = Math.min(14.5,Math.max(.5,x));
    if (!still()) housing.querySelector('.crown').style.setProperty('--gaze',Math.round((aim-7.5)*14)+'%');
    wake();
  }
  surface.onpointermove = ev => move(tray.aimAt(ev));
  surface.onclick = ev => {
    if (ev.detail) move(tray.aimAt(ev));
    fire();
  };
  game.addEventListener('keydown',ev=>{
    if (!running() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key==='ArrowLeft' || ev.key==='ArrowRight') {
      ev.preventDefault();
      surface.focus({preventScroll:true});
      move(aim+(ev.key==='ArrowLeft' ? -.5 : .5));
    } else if ((ev.code==='Space' || ev.key==='Enter') && (ev.target===surface || ev.target===game)) {
      ev.preventDefault();
      if (!ev.repeat) fire();
    }
  });
  function start() {
    round = new CoinRound(new CoinBed());
    $('broadcast').textContent = '';
    aim = 7.5;
    housing.querySelector('.crown').style.removeProperty('--gaze');
    lastShot = action = null;
    housing.inert = false;
    over.hidden = true;
    hidePopup();
    update();
    tray.draw(round,aim,null,0,still());
    surface.focus({preventScroll:true});
    wake();
  }
  function open() {
    if (game.open) return;
    loadCabinet();
    if (!soundChosen) sound = !music.paused;
    $('trialAudio').setAttribute('aria-pressed',String(sound));
    $('preview').pause();
    music.pause();
    game.showModal();
    if (!tray) {
      tray = new CoinTray($('tray'),$('tokens'));
      tray.sheet.onload = wake;
      start();
    } else if (!over.hidden) start();
    else {
      if (!action) update();
      surface.focus({preventScroll:true});
      wake();
    }
  }
  $('replay').onclick = start;
  for (const button of [$('slot'),$('try'),$('guidePlay')]) {
    button.addEventListener('pointerenter',loadCabinet,{once:true});
    button.addEventListener('focus',loadCabinet,{once:true});
    button.onclick = open;
  }
  $('trialClose').onclick = $('leave').onclick = () => game.close();
  game.addEventListener('close',()=>{
    pause();
    resumeMusic();
  });
  document.addEventListener('visibilitychange',()=>{
    if (game.open) document.hidden ? pause() : wake();
  });
  if (new URLSearchParams(location.search).get('play')==='1') document.addEventListener('DOMContentLoaded',open);
})();
