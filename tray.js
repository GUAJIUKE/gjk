// Render the same coin coordinates that the collision solver uses for each stroke.
(() => {
  'use strict';
  const left = 9, dx = 50, top = 69, dy = 38, lip = top + dy * 8.4;
  const brass = '#db9353', pale = '#ffdc84', dark = '#241119', mint = '#80ffcf';
  const xOf = n => Math.round(left + n * dx);
  const yOf = n => Math.round(top + n * dy);
  class CoinTray {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.sheet = new Image();
      this.sheet.src = 'assets/tokens.png';
    }
    aimAt(e) {
      const r = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) * this.canvas.width / r.width - left) / dx;
      return Math.max(.5, Math.min(14.5, x));
    }
    rect(x,y,w,h,color) {
      this.ctx.fillStyle = color;
      this.ctx.fillRect(Math.round(x),Math.round(y),w,h);
    }
    sparkle(x,y,r) {
      this.rect(x-r,y-1,2*r+1,3,'#ffdd8f');
      this.rect(x-1,y-r,3,r*2+1,'#fff4bb');
      this.rect(x-2,y-2,5,5,'#fff');
    }
    coin(c,x,y,height=42) {
      const pos = c.kind === 'gold' ? 6 : c.kind === 'silver' ? 5 : (c.id*17 + Math.floor(c.id/7))%5;
      if (this.sheet.naturalWidth) {
        this.ctx.drawImage(this.sheet,44*pos,0,44,40,x-25,y-Math.round(height/2),50,height);
      } else {
        this.ctx.fillStyle = [brass,'#bb6433','#d47a34',brass,'#c96633','#bfeaff',pale][pos];
        this.ctx.beginPath();
        this.ctx.ellipse(x,y,22,height*.44,0,0,Math.PI*2);
        this.ctx.fill();
        this.rect(x-5,y-4,10,8,dark);
      }
    }
    rail(aim,plates,dragon,now) {
      const x = xOf(aim), selected = Math.floor(aim/5);
      const accent = dragon ? mint : pale;
      this.rect(0,4,768,29,'#422723');
      this.rect(0,5,768,2,brass);
      this.rect(0,9,768,20,'#160e14');
      this.rect(9,18,750,2,'#6a3a29');
      for (let i=0;i<=30;i++) this.rect(xOf(i/2),10,2,i%5 ? 5 : 15,'#a16b40');
      for (let i=0;i<3;i++) {
        const lit = selected === i || dragon;
        const bx = xOf(i*5)+2, by = yOf(plates[i])-4;
        this.rect(bx,35,246,by-35,'#5b3120');
        this.rect(bx+3,35,240,by-38,'#21151a');
        this.rect(bx,by-20,246,21,lit ? accent : brass);
        this.rect(bx+2,by-18,242,15,'#2d1b1b');
        this.rect(bx+5,by-3,236,2,'#ac5c25');
        for (let j=0;j<12;j++) {
          const lx=bx+8+j*20;
          this.rect(lx,by-14,11,7,lit ? '#ff8f18' : '#855637');
          this.rect(lx,by-14,11,lit ? 5 : 2,lit ? accent : '#be8957');
        }
      }
      this.rect(x-32,0,64,44,'#120c11');
      this.rect(x-30,1,60,41,accent);
      this.rect(x-28,3,56,37,'#703418');
      this.rect(x-24,4,48,35,dark);
      this.coin({id:3,kind:'copper'},x,20,37);
      for(let n=0;n<4;n++) this.rect(x-8+n*2,43+n*2,16-n*4,2,accent);
      if (now && dragon) {
        for(let i=0;i<3;i++) this.sparkle(xOf(i*5+(now/310%5)),56,4);
      }
    }
    draw(state,aim,action,time,still) {
      const {ctx} = this, shot = action?.shot;
      const f = action ? Math.floor(action.frame) : 0;
      const stage = shot?.frames[f];
      const plates = stage?.plates || [0,0,0];
      const coins = [...(stage?.coins || state.bed.coins)].sort((a,b) => a.y-b.y);
      const dragon = shot ? shot.dragon : state.mask===7;
      const focus = shot ? shot.x : aim;
      ctx.clearRect(0,0,768,420);
      for(let i=0;i<3;i++) {
        const x=xOf(i*5);
        const current = dragon || Math.floor(focus/5)===i;
        this.rect(x,70,250,323,current ? '#ff7f100e' : '#0002');
        this.rect(x,lip,248,30,'#050405');
        this.rect(x,lip+2,248,3,current ? pale : '#9f5936');
        this.rect(x,lip+23,248,3,'#9e542a');
        for(let j=0;j<3;j++) this.rect(x+112+j*4,lip+9+3*j,24-8*j,3,current ? pale : '#965436');
      }
      for(const x of [1,759]) {
        this.rect(x,40,8,282,'#8e512e');
        this.rect(x+2,40,2,282,brass);
        this.rect(x,322,8,74,'#721b0c');
        for(let y=326;y<390;y+=13) this.rect(x,y,8,4,'#e05c16');
      }
      this.rail(focus,plates,dragon,still ? 0 : time);
      for(const coin of coins) {
        if(shot && coin.id===shot.id && f<8) continue;
        const x=xOf(coin.x), y=yOf(coin.y);
        this.coin(coin,x,y);
        if(!still && coin.kind!=='copper') {
          const phase=(time/400+coin.id*1.17)%6;
          if(phase<1) this.sparkle(x+11,y-11,Math.ceil(9*Math.sin(Math.PI*phase)));
        }
      }
      if (!shot) {
        const x=xOf(aim);
        const offset=still ? 0 : Math.floor(time/85)%18;
        for (let y=68+offset;y<lip-7;y+=18) {
          this.rect(x-2,y-1,5,10,'#4e260f88');
          this.rect(x-1,y,3,8,'#fff2a6df');
        }
      } else {
        if (f<8) {
          const c = coins.find(c=>c.id===shot.id);
          if(c) {
            const x=xOf(c.x), y=Math.round(21+(yOf(c.y)-21)*(f+1)/8);
            this.coin(c,x,y,Math.round(12+30*Math.abs(Math.cos(f*Math.PI/7))));
            this.sparkle(x-16,y-10,6);
          }
        }
        for(const drop of shot.drops) {
          const t=(action.frame-drop.frame)/8;
          if(t<0 || t>=1) continue;
          const x=xOf(drop.x), y=drop.lane<0 ? 345 : lip;
          this.coin(drop,x,Math.round(y+45*t*t),Math.round(42-38*t));
          if(drop.lane>=0 && !still) this.sparkle(x,y-12,Math.ceil(12*Math.sin(Math.PI*t)));
        }
      }
    }
  }
  window.CoinTray = CoinTray;
})();
