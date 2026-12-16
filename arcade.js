/* Light and rain coordinates follow the original 1672 x 941 cabinet artwork. */
(() => {
  'use strict';
  const scene = document.querySelector('.scene');
  const canvas = document.getElementById('lights');
  const ctx = canvas.getContext('2d');
  const toggle = document.getElementById('motion');
  const dialog = document.getElementById('viewer');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const isEnglish = () => document.documentElement.lang === 'en';
  let visible = false, enabled = !reduce.matches, raf = 0, lastDraw = 0, clock = 0;
  const trial = document.getElementById("trial");
  function reflectSetting() {
    document.documentElement.dataset.motion = enabled ? 'on' : 'off';
    toggle.setAttribute('aria-pressed',String(enabled));
    toggle.querySelector('span').textContent = isEnglish() ?
      (enabled ? 'Motion on' : 'Motion off') : (enabled ? '动效开' : '动效关');
  }
  function sync() {
    const run = enabled && visible && !document.hidden && !dialog.open && !trial.open && ctx;
    if (run && !raf) {
      lastDraw = performance.now() - 50;
      raf = requestAnimationFrame(tick);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (!enabled && ctx) {
      ctx.clearRect(0,0,canvas.width,canvas.height);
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
  new MutationObserver(sync).observe(trial,{attributes:true,attributeFilter:['open']});
  reflectSetting();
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

  function tick(now) {
    raf = requestAnimationFrame(tick);
    const elapsed=now-lastDraw;
    if(elapsed < 1000/30-1) return;
    clock+=Math.min(elapsed,80)*.001;
    lastDraw=now;
    ctx.clearRect(0,0,836,471);
    rainfall(clock);
    lighting(clock);
  }
})();
