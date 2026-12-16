/* Light and rain coordinates follow the original 1672 x 941 cabinet artwork. */
(() => {
  'use strict';
  const scene = document.querySelector('.scene');
  const canvas = document.getElementById('lights');
  const ctx = canvas.getContext('2d');
  const coins = document.getElementById('coins').getContext('2d');
  const slot = document.getElementById('slot');
  const readout = slot.querySelector('b');
  const toggle = document.getElementById('motion');
  const dialog = document.getElementById('viewer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isEnglish = () => document.documentElement.lang === 'en';
  let visible = false, enabled = !reduce.matches, raf = 0, lastDraw = 0, clock = 0;
  let credits = 0, resetText, lastInsert = -1000;
  const coin = new Image();
  coin.src = 'assets/coin.png';
  const sfx = ['insert','coin'].map(name => {
    const sound = new Audio();
    sound.preload = 'none';
    sound.src = 'assets/' + name + '.mp3';
    sound.volume = .4;
    return sound;
  });
  function playFx(n) {
    if (!visible || dialog.open || document.getElementById('music').paused) return;
    const sound = sfx[n];
    sound.currentTime = 0;
    sound.play().catch(()=>{});
  }
  function reflectSetting() {
    document.documentElement.dataset.motion = enabled ? 'on' : 'off';
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.querySelector('span').textContent = isEnglish() ?
      (enabled ? 'Motion on' : 'Motion off') : (enabled ? '动效开' : '动效关');
  }
  function sync() {
    const run = enabled && visible && !document.hidden && !dialog.open && ctx && coins;
    if (run && !raf) {
      lastDraw = performance.now() - 50;
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!enabled && ctx) {
      drops.length = 0;
      sparks.length = 0;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      coins?.clearRect(0,0,canvas.width,canvas.height);
    }
  }
  try {
    if (!reduce.matches) enabled = localStorage.getItem('gjk-motion') !== 'off';
  } catch {}
  toggle.onclick = () => {
    enabled = !enabled;
    try {localStorage.setItem('gjk-motion',enabled ? 'on' : 'off');} catch {}
    reflectSetting();
    sync();
  };
  reduce.addEventListener('change', ev => {
    enabled = !ev.matches;
    if (enabled) try { enabled = localStorage.getItem('gjk-motion') !== 'off'; } catch {}
    reflectSetting();
    sync();
  });
  document.addEventListener('languagechange',reflectSetting);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']});
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    sync();
  }).observe(scene);
  reflectSetting();

  const drops = [], sparks = [];
  const random = (low,high) => low + Math.random() * (high-low);
  const streaks = Array.from({length:112}, () => ({
    x:random(275,504), start:random(0,490), speed:random(214,455),
    length:Math.floor(random(3,13)), alpha:random(.09,.35)
  }));
  const rings = Array.from({length:20},()=>({
    x:random(305,450),y:random(302,455),start:random(0,3), life:random(1.25,2.8)
  }));
  const lamps = [[533,164],[607,148],[643,145],[686,142],[721,139]];
  // Trace the cabinet's two neon rails from the crest out toward the sides.
  const rails = [
    [[591,45],[563,47],[557,50],[553,56],[553,63],[550,68],[537,69],[515,71],[509,74],[505,81],[504,109]],
    [[683,35],[709,33],[716,35],[720,40],[722,46],[726,49],[758,47],[766,49],[770,56],[771,87]]
  ];
  function chase(t) {
    const phase = (t % 4.6) / 1.75;
    if (phase >= 1) return;
    for (const rail of rails) {
      const p = phase*(rail.length-1), i = Math.floor(p), fraction = p-i;
      const [x,y] = rail[i], [u,v] = rail[i+1];
      const px = round(x+(u-x)*fraction), py = round(y+(v-y)*fraction);
      const alpha = Math.min(1,phase*7,(1-phase)*6);
      halo(px,py,16,'#ff4900',alpha*.62);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffce63';
      ctx.fillRect(px-2,py-1,5,2);
      ctx.fillRect(px,py-2,1,4);
    }
  }
  const stars = [[542,277],[579,258],[602,273],[681,264],[717,259],
    [595,205],[637,218],[698,192],[660,209],[731,207],[660,34],[619,77],[454,32]];
  const round = Math.round;
  function halo(x,y,r,color,power) {
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,'transparent');
    ctx.globalAlpha = power;
    ctx.fillStyle = g;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function glint(x,y,size) {
    const r = round(size);
    if (r < 1) return;
    halo(x,y,r*2.5,'#ffae15',.6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffec95';
    ctx.fillRect(x-r,y,r*2+1,1);
    ctx.fillRect(x,y-r,1,r*2+1);
    ctx.fillStyle = '#fff';
    if (r>2) ctx.fillRect(x-1,y-1,3,3);
  }
  function rainfall(t) {
    for (const s of streaks) {
      const y = (s.start+t*s.speed)%490-15;
      const x = s.x - y*.045;
      const fade = Math.min(1,(x-258)/74,(496-x)/52);
      ctx.globalAlpha = s.alpha * Math.max(0,fade);
      ctx.fillStyle = x>439 ? '#ffb09c' : '#bcf8ff';
      ctx.fillRect(round(x),round(y),1,s.length);
    }
    for (const r of rings) {
      const phase = ((t+r.start)%r.life)/.54;
      if (phase>1) continue;
      const x=round(r.x), y=round(r.y), a=round(phase*15)+1, b=round(phase*3)+1;
      ctx.fillStyle = (x<367 || x>421) ? '#ff9682' : '#a8ffff';
      ctx.globalAlpha = .64*(1-phase);
      for(const sign of [-1,1]){
        ctx.fillRect(x-a,y+sign*(b-1),2,1);
        ctx.fillRect(x+a-2,y+sign*(b-1),2,1);
        ctx.fillRect(x-round(a*.6),y+sign*b,round(a*1.2),1);
        if (phase<.4) ctx.fillRect(x+sign*round(phase*13),y-round(Math.sin(phase*8)*5),1,2);
      }
    }
    ctx.globalAlpha = 1;
  }
  function lighting(t) {
    ctx.globalCompositeOperation='lighter';
    chase(t);
    const lit = Math.min(1,t*1.65);
    const pulse=0.5+0.5*Math.sin(t*2.3);
    const sweep = ((t*.9)%5.2)-.7;
    for(const [i,[x,y]] of lamps.entries()){
      const peak=Math.max(0,1-Math.abs(sweep-i*.22)*3);
      halo(x,y,23+peak*8,'#ff8b16',lit*(.16+.1*pulse+peak*.65));
    }
    halo(407,209,29,'#1cf5ff',.12+.19*pulse);
    halo(488,145,19,'#ff830c',.21+.16*pulse);
    halo(815,55,28,'#ffa728',.21+.18*Math.sin(t*1.8));
    const red = (t+1.5)%8.5;
    const current = red>7.8 && red<7.96 ? .09 : .24+.16*pulse;
    for (const [x,y] of [[514,79],[566,49],[709,40],[759,50],[481,23]]) {
      halo(x,y,32,'#f20e15',current*lit);
    }
    for (const [i,[x,y]] of stars.entries()){
      const phase=(t*1.4+i*1.619)%4.4;
      if (phase < .58) glint(x,y,Math.sin(phase/.58*Math.PI)*(i===10 ? 7 : 4));
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
  }

  // The slot takes one coin per press. Every third coin lights all five lamps.
  slot.addEventListener('click',()=>{
    const now = performance.now();
    if (now - lastInsert < 240) return;
    lastInsert = now;
    const bonus = (++credits % 3 === 0);
    readout.textContent = 'CREDIT ' + String(credits).padStart(2,'0');
    document.getElementById('score').textContent = isEnglish() ? 'Coins: '+credits : '投币 '+credits;
    clearTimeout(resetText);
    resetText = setTimeout(()=>{readout.textContent='INSERT COIN';},1600);
    playFx(0);
    if (!enabled) return;
    const lane = [658,603,699][credits%3];
    drops.push({start:clock,x:lane,side:lane>650 ? -1 : 1,end:round(random(201,216)),bonus,hit:false});
  });
  function impact(c) {
    c.hit=true;
    playFx(1);
    for(let i=0;i<(c.bonus?38:16);i++){
      const angle=random(-2.95,-.18),speed=random(34,116);
      sparks.push({start:clock,x:c.x,y:c.end,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:random(.22,.58)});
    }
  }
  function playCoins(t) {
    const ctx = coins;
    ctx.clearRect(0,0,836,471);
    for(let k=drops.length-1;k>=0;k--){
      const c=drops[k], age=t-c.start, bounce=age-.48;
      if (age>1.55) {drops.splice(k,1);continue;}
      const x=round(c.x + c.side*(age-.48)*34);
      if (bounce>=0 && !c.hit) impact(c);
      if (age<.94 && coin.naturalWidth) {
        const y = age<.48 ? c.end-82+82*(age/.48)**2
          : c.end - Math.max(0,218*bounce-570*bounce*bounce);
        const w = round(4+15*Math.abs(Math.cos(age*12)));
        ctx.imageSmoothingEnabled=false;
        ctx.globalAlpha=Math.min(1,(.94-age)*9);
        ctx.drawImage(coin,x-round(w/2),round(y)-10,w,19);
        ctx.globalAlpha=1;
      }
      if (bounce<0) continue;
      ctx.globalCompositeOperation='lighter';
      halo(c.x,c.end,46,'#ffb227',Math.max(0,1-bounce*3));
      if (c.bonus) {
        for (const [i,[lx,ly]] of lamps.entries()) {
          const power=Math.max(0,1-Math.abs(bounce-i*.075-.1)*3);
          halo(lx,ly,42,'#ff9c06',power);
        }
      }
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=Math.min(1,Math.max(0, (1.04-bounce)*5));
      ctx.font='12px "GJK Arcade", monospace';
      ctx.textAlign='center';
      const txt=c.bonus?'+300':'+100',y=round(c.end-20-bounce*34);
      ctx.lineWidth=2;ctx.strokeStyle='#411201';ctx.strokeText(txt,c.x,y);
      ctx.fillStyle=c.bonus?'#fff4a2':'white';ctx.fillText(txt,c.x,y);
      ctx.globalAlpha=1;
    }
    for (let k=sparks.length-1;k>=0;k--){
      const s=sparks[k],a=t-s.start;
      if(a>s.life){sparks.splice(k,1);continue;}
      const x=round(s.x+s.vx*a), y=round(s.y+s.vy*a+99*a*a);
      ctx.globalAlpha=1-(a/s.life)**3;
      ctx.fillStyle=k%2?'#ffef6b':'#fff8d8';
      ctx.fillRect(x,y,2,k%3?2:1);
    }
    ctx.globalAlpha=1;
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const elapsed=now-lastDraw;
    if(elapsed < 1000/30-1) return;
    clock+=Math.min(elapsed,80)*.001;
    lastDraw=now;
    ctx.clearRect(0,0,836,471);
    rainfall(clock);
    lighting(clock);
    if(drops.length || sparks.length) playCoins(clock);
  }
})();
