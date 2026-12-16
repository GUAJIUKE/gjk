(() => {
  'use strict';
  const game = $('trial'), surface = $('surface'), housing = game.querySelector('.housing');
  const gates = [...game.querySelectorAll('.gate')];
  const rules = $('rules'), help = $('helpSheet'), over = $('roundOver'), combo = $('combo');
  const say = (zh,en) => english ? en : zh;
  const still = () => document.documentElement.dataset.motion === 'off';
  const padded = n => String(n).padStart(4,'0');
  const lights = mask => (mask&1) + (mask>>1&1) + (mask>>2&1);
  let tray, round, action = null, lastShot = null, aim = 7.5;
  let raf = 0, last = 0, popupTime = 0, best = 0;
  let sound = false, soundChosen = false;
  const samples = new Map();
  const bestKey = 'gjk-coinmaw-18-best';
  try { best = Number(localStorage.getItem(bestKey)) || 0; } catch {}

  // Warm the larger frame on intent. The title plate and playable tray
  // stay visible on slow connections or if the cabinet artwork is blocked.
  const cabinet = new Image();
  cabinet.onload = () => housing.classList.add('illuminated');
  function loadCabinet() {
    if (!cabinet.src) cabinet.src = 'assets/cabinet.webp';
  }

  function play(name,volume=.47) {
    if (!sound || !game.open || document.hidden || !help.hidden) return;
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
    const {left,score,target,mask,charges,gate,release,stock} = round;
    $('bank').textContent = left;
    $('points').textContent = padded(score);
    $('target').textContent = target;
    $('locks').textContent = say('扣闸 '+charges+' 次','Locks '+charges);
    game.querySelector('.gates').classList.toggle('charged',mask===7);
    housing.classList.toggle('dragon',mask===7);
    gates.forEach((el,i) => {
      const active = i===gate, lit = !!(mask & 1<<i);
      const where = say('左中右'[i],['L','C','R'][i]);
      const label = !active ? say('扣闸','Lock') : release ? say('待开','Set') : say('开闸','Open');
      el.querySelector('span').textContent = where+' · '+label;
      el.querySelector('small').textContent = active ? stock.length+'/3' : '';
      el.setAttribute('aria-pressed',String(active));
      el.setAttribute('aria-label',say(['左','中','右'][i],['Left','Center','Right'][i])+' '+
        (active && release ? say('取消开闸','Cancel release') : label)+
        (active ? ' '+stock.length+'/3' : '')+(lit ? say(' 已点亮',' lit') : ''));
      el.classList.toggle('lit',lit);
      el.classList.toggle('armed',active && release);
      el.disabled = left<=1 || (!active && (gate>=0 || !charges));
    });
    if (!left) notice(say('结算中…','Counting…'));
    else if (mask===7) notice(say('三灯齐亮 · 下一投龙推','Dragon Push ready'),true);
    else if (gate>=0 && (release || left===1)) notice(say('下一投开闸','Releases next drop'),true);
    else if (gate>=0 && stock.length===3) notice(say('已存满 · 点闸放币','Full · Tap to release'),true);
    else if (gate>=0) notice(say('存币 '+stock.length+'/3 · 再点开闸','Held '+stock.length+'/3 · Tap to open'));
    else if (!lastShot) notice(say('点击币盘投币','Tap tray to play'));
    else if (score>=target) notice(say('已达标 · 挑战最高分','Goal met · Go for best'),true);
    else if (lastShot.amount) notice(say('本拍 +'+lastShot.amount+' · 龙灯 ','+'+lastShot.amount+' · Lights ')+lights(mask)+'/3');
    else notice(lastShot.missed ? say('滑进侧沟 · 换个落点','Side gutter · Aim again') : say('再推一把 · 龙灯 ','Push again · Lights ')+lights(mask)+'/3');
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
    for (const el of gates) el.classList.remove('paid');
  }
  function finish() {
    const {score,target,longest,dragons} = round;
    const won = score>=target;
    best = Math.max(score,best);
    try {localStorage.setItem(bestKey,String(best));} catch {}
    $('resultHead').textContent = won ? say('账单已结清','Debt settled') : say('还差 '+(target-score)+' 分',(target-score)+' points short');
    $('resultValue').textContent = padded(score);
    $('resultSummary').textContent = say('最高 '+longest+' 连落 · 龙推 '+dragons+' 次',
      'Best combo '+longest+' · Dragon Push ×'+dragons);
    $('highScore').textContent = say('本机最高分 ','Best on device ')+best;
    over.hidden = false;
    housing.inert = true;
    rules.disabled = true;
    play(won ? 'win' : 'lose');
    $('replay').focus({preventScroll:true});
  }
  function settle(shot) {
    action = null;
    lastShot = shot;
    surface.removeAttribute('aria-busy');
    update();
    const fresh = lights(shot.lit & ~shot.oldMask);
    if (round.mask===7) play('ready');
    else if (fresh && !shot.dragon) play('lamp'+(lights(round.mask)-1));
    if (shot.held && round.stock.length===3) play('full');
    if (shot.count) {
      popup('+'+shot.amount,say(shot.count+' 枚落袋',shot.count+' paid')+' · '+shot.total+' × '+shot.multiplier);
      if (shot.amount>=100 || shot.count>=3) play('burst0');
      for (let i=0;i<3;i++) if (shot.origins[i]) gates[i].classList.add('paid');
    } else if (!round.left) popupTime = 400;
    $('broadcast').textContent = say('本拍得 '+shot.amount+' 分，剩 '+round.left+' 枚，得分 '+round.score,
      '+'+shot.amount+'. '+round.left+' left. Score '+round.score)+'. '+$('tip').textContent;
  }

  // Advance only while the player can see the board. Closing or reading the
  // rules freezes both the stroke and the time allotted to its payout.
  function running() {return game.open && help.hidden && over.hidden && !document.hidden;}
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
      if (crossed(4) || (shot.dragon && crossed(23))) play('motor',.26);
      if (shot.open && crossed(7)) play('release');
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
    if (shot.dragon) {
      play('dragon');
      popup(say('龙推','DRAGON'),say('全台再推一次','Double stroke'));
    }
    notice(shot.dragon ? say('龙推 · 全台强推','Dragon Push') : shot.open ?
      say('开闸放币','Releasing') : say('推板前进…','Pushing…'),shot.dragon);
    wake();
  }
  function lock(i) {
    if (!running() || action || !round.lock(i)) return;
    play(round.release ? 'click' : 'latch');
    update();
    $('broadcast').textContent = $('tip').textContent;
    surface.focus({preventScroll:true});
  }
  gates.forEach((el,i)=>{el.onclick = () => lock(i);});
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
    const gate = ['KeyQ','KeyW','KeyE'].indexOf(ev.code);
    if (gate>=0) {
      ev.preventDefault();
      if (!ev.repeat) lock(gate);
    } else if (ev.key==='ArrowLeft' || ev.key==='ArrowRight') {
      ev.preventDefault();
      surface.focus({preventScroll:true});
      move(aim+(ev.key==='ArrowLeft' ? -.5 : .5));
    } else if ((ev.code==='Space' || ev.key==='Enter') && (ev.target===surface || ev.target===game)) {
      ev.preventDefault();
      if (!ev.repeat) fire();
    }
  });
  function toggleHelp() {
    if (!over.hidden) return;
    help.hidden = !help.hidden;
    housing.inert = !help.hidden;
    rules.setAttribute('aria-expanded',String(!help.hidden));
    if (help.hidden) {
      surface.focus({preventScroll:true});
      wake();
    } else {
      pause();
      $('returnGame').focus({preventScroll:true});
      help.scrollTop = 0;
    }
  }
  rules.onclick = $('returnGame').onclick = toggleHelp;
  game.addEventListener('cancel',e=>{
    if (!help.hidden) {e.preventDefault();toggleHelp();}
  });
  function start() {
    round = new CoinRound(new CoinBed());
    aim = 7.5;
    housing.querySelector('.crown').style.removeProperty('--gaze');
    lastShot = action = null;
    rules.disabled = false;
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
    music.pause();
    game.showModal();
    if (!tray) {
      tray = new CoinTray($('tray'),$('tokens'));
      tray.sheet.onload = wake;
      start();
    } else if (!over.hidden) finish();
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
    help.hidden = true;
    housing.inert = !over.hidden;
    rules.setAttribute('aria-expanded','false');
    resumeMusic();
  });
  document.addEventListener('visibilitychange',()=>{
    if (game.open) document.hidden ? pause() : wake();
  });
  if (new URLSearchParams(location.search).get('play')==='1') document.addEventListener('DOMContentLoaded',open);
})();
