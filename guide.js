(() => {
  'use strict';
  const acts = [
    {name:['雨夜旧街','Old Quarter'],art:'nightwatch',shot:'watch',guest:['巡更鸦 / 灯火狐','Watch Crow / Lantern Fox'],rooms:[
      ['旧街入口','Old Street','先从三路各收一次币。三盏龙灯亮齐，下一投多推一次。','Light all three exits to earn an extra push on the next drop.'],
      ['磨损齿轮','Worn Gears','标记每两拍换一次出口。趁它还亮着，从这一路收币，倍率 +1。','The marked exit moves every two turns. Score there for +1 multiplier.'],
      ['巡夜人','Night Watch','红灯下的币面值减半。先扣闸，等红灯移走再放币。','The red light halves face values. Hold the coins until it moves away.']
    ]},
    {name:['地下钱庄','Underground Bank'],art:'collector',shot:'tax',guest:['折纸差役 / 砚底墨怪','Paper Bailiff / Ink Imp'],rooms:[
      ['典当柜台','Pawn Counter','看横窗要求。指定两口同时进币，或多口等量进币，倍率 +2。','Check the sign. Use the specified pair of exits or balance the payout across exits for +2 multiplier.'],
      ['黑币仓库','Black Vault','按本局规则给黑币找个搭档，或在同一拍凑两种币，倍率 +2。','Pair a Black coin with another coin or mix two types in one turn, as marked, for +2 multiplier.'],
      ['收税员','Tax Collector','每六拍收走最贵的一枚储币。第五道税印亮起后，先预定开闸再投。','Every sixth turn costs your most valuable stored coin. Arm the release after the fifth seal lights up.']
    ]},
    {name:['禁区机房','Restricted Plant'],art:'heart',shot:'core',guest:['心室蔷薇 / 黄铜心脏','Ventricle Rose / Brass Heart'],rooms:[
      ['无名长廊','Lost Corridor','看清本局要求。沿用上次至少一个出口，或完全错开，倍率 +2。空拍不会清掉记号。','Repeat an exit or avoid every last exit for +2, as marked. Empty turns keep the mark.'],
      ['失控活塞','Rogue Piston','红色推板只有一半行程。换到相邻一路，把前沿的币挤下去。','Red plates travel half as far. Try pushing from an adjacent lane.'],
      ['机器之心','Machine Heart','每四拍换一次状态。饥饿时侧牙伸出，尽量往中间投。边灯转金，狂热期就到了。','The heart shifts every four turns. Aim inward when the teeth extend. Gold lights signal frenzy.']
    ]}
  ];
  const tr = pair => pair[english ? 1 : 0];
  const label = (id,text) => {$(id).textContent=text;};
  let world=1, token=17, act=0;
  const preview=$('preview');
  preview.volume=.54;

  function controls(id,items,select) {
    return items.map((item,i)=>{
      const el=document.createElement('button');
      el.type='button';
      el.onclick=()=>select(i);
      el.addEventListener('keydown',ev=>{
        const cols=getComputedStyle($(id)).gridTemplateColumns.split(' ').length;
        const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[ev.key];
        if (!step) return;
        ev.preventDefault();
        const next=(i+step+items.length)%items.length;
        select(next);
        $(id).children[next].focus();
      });
      $(id).append(el);
      return el;
    });
  }
  function mark(buttons,selected) {
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===selected));
      b.tabIndex=i===selected ? 0 : -1;
    });
  }
  function showCoin(i) {
    token=i;
    const c=coins[i];
    mark(cells,token);
    label('coinName',tr(c.name));
    label('coinValue',tr(['面值 ','Value '])+c.points);
    label('coinPower',tr(c.info));
  }
  function showWorld(i) {
    if (i!==world) {
      preview.pause();
      preview.removeAttribute('src');
      preview.load();
      $('progress').value=0;
      label('time','0:20');
    }
    if (i!==world && document.documentElement.dataset.motion==='on') {
      $('worldArt').animate([{opacity:.38},{opacity:1}],{duration:260,easing:'steps(7)'});
    }
    world=i;
    const entry=openings[i];
    mark(tabs,i);
    $('worlds').style.setProperty('--accent',entry.color);
    $('worldArt').src='assets/world'+i+'.webp';
    label('worldName',tr(entry.name));
    label('whisper',tr(entry.echo));
    label('ruleName',tr(entry.rule));
    label('ruleText',tr(entry.tip));
    label('trackName',entry.song);
    label('credit',entry.artist);
    cells.forEach((b,j)=>{
      // The first five cells are variations of the standard copper.
      const tile=j ? j+4 : 0;
      const row=2*i+Math.floor(tile/17);
      b.firstChild.style.backgroundPosition=((tile%17*48+2)/772*100)+'% '+((row*44+2)/752*100)+'%';
    });
    showCoin(token);
  }
  function showAct(i) {
    act=i;
    const a=acts[i];
    mark(actsNav,i);
    $('stations').replaceChildren();
    a.rooms.forEach(([zh,en,body,desc],k)=>{
      const li=document.createElement('li');
      const title=document.createElement('b');
      title.textContent=tr([zh,en]);
      const number=document.createElement('span');
      number.textContent='0'+(3*i+k+1);
      const p=document.createElement('p');
      p.textContent=tr([body,desc]);
      li.append(number,title,p);
      $('stations').append(li);
    });
    $('boss').src='assets/'+a.art+'.webp';
    const name=tr(a.rooms[2]);
    $('boss').alt=name;
    $('bossPhoto').setAttribute('aria-label',tr(['查看实机 · ','View cabinet · '])+name);
    label('guest',tr(['窗台访客 · ','Visitors · '])+tr(a.guest));
  }
  const tabs=controls('worldList',openings,showWorld);
  tabs.forEach((b,i)=>{b.style.backgroundImage='url(assets/world'+i+'.webp)';});
  const cells=controls('mint',coins,showCoin);
  cells.forEach(b=>b.append(document.createElement('i')));
  const actsNav=controls('acts',acts,showAct);
  function markAudio(){
    $('listen').setAttribute('aria-pressed',String(!preview.paused));
    $('listen').setAttribute('aria-label',preview.paused ? tr(['试听配乐','Play preview']) : tr(['暂停试听','Pause preview']));
  }
  preview.onplay=()=>{
    soundWanted=false;
    music.pause();
    markAudio();
  };
  preview.onpause=markAudio;
  preview.ontimeupdate=()=>{
    $('progress').value=preview.currentTime;
    const left=Math.ceil(20-preview.currentTime);
    label('time','0:'+String(Math.max(0,left)).padStart(2,'0'));
  };
  preview.onended=()=>{preview.currentTime=0;};
  $('listen').onclick=()=>{
    if (!preview.paused) return preview.pause();
    if (!preview.hasAttribute('src')) preview.src='assets/'+openings[world].file+'.mp3';
    preview.play().catch(e=>{
      if(e.name!=='AbortError') label('credit',tr(['未能加载，点击重试','Could not load. Tap to retry.']));
    });
    label('credit',openings[world].artist);
  };
  $('watchWorlds').onclick=()=>openViewer(true);
  $('watchVisitors').onclick=()=>openViewer(true,'visitors');
  $('bossPhoto').onclick=()=>openViewer(false,acts[act].shot);
  $('showMap').onclick=()=>openViewer(false,'route');
  function historyLabel(){
    const closed=$('history').hidden;
    $('earlier').setAttribute('aria-expanded',String(!closed));
    label('earlier',closed ? tr(['＋  查看早期日志  v1.7 — v1.1','＋  Earlier updates  v1.7 — v1.1']) : tr(['－  收起早期日志','－  Hide earlier updates']));
  }
  $('earlier').onclick=()=>{
    $('history').hidden=!$('history').hidden;
    historyLabel();
    if ($('history').hidden) $('log').scrollIntoView();
    else $('history').querySelector('summary').focus({preventScroll:true});
  };
  function updateGuide(){
    tabs.forEach((b,i)=>{b.textContent=tr(openings[i].name);});
    actsNav.forEach((b,i)=>{b.textContent=['Ⅰ','Ⅱ','Ⅲ'][i]+'  '+tr(acts[i].name);});
    cells.forEach((b,i)=>{
      b.title=tr(coins[i].name);
      b.setAttribute('aria-label',b.title);
    });
    showWorld(world);
    showAct(act);
    historyLabel();
    markAudio();
  }
  document.addEventListener('languagechange',updateGuide);
  updateGuide();
})();
