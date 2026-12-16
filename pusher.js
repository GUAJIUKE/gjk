// All lengths are measured in coin diameters. One fixed stroke takes 22 frames.
(() => {
  'use strict';
  const width = 15, edge = 8.4, size = .992;
  const laneOf = x => Math.max(0, Math.min(2, Math.floor(x / 5)));
  const inside = x => Math.max(.5, Math.min(width - .5, x));
  const ease = t => t * t * (3 - 2 * t);
  function randomSource(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6D2B79F5) | 0;
      let t = Math.imul(state ^ state >>> 15, state | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Nearby pairs are valid for several small piston increments. Track indices
  // until the stroke finishes, so a coin crossing the lip is retired exactly once.
  class Rack {
    constructor(coins) {
      this.coins = coins.map(c => ({ ...c, out:false }));
      this.pairs = new Uint16Array(coins.length * (coins.length - 1));
      this.length = 0;
    }
    neighbors() {
      const { coins, pairs } = this;
      let n = 0;
      for (let i = 1; i < coins.length; i++) {
        const a = coins[i];
        if (a.out) continue;
        for (let j = 0; j < i; j++) {
          const b = coins[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          if (!b.out && dx*dx + dy*dy < 2.56) {
            pairs[n++] = j;
            pairs[n++] = i;
          }
        }
      }
      this.length = n;
    }
    separate() {
      const { pairs, coins, length } = this;
      for (let k = 0; k < length; k += 2) {
        const a = coins[pairs[k]], b = coins[pairs[k+1]];
        if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx*dx + dy*dy;
        if (d2 >= size*size) continue;
        if (d2 < 1e-12) { a.y += .5; b.y -= .5; continue; }
        const distance = Math.sqrt(d2);
        // A loaded plate resists backward slip. Transfer more of each
        // correction toward the lip while allowing sideways displacement.
        const share = .5 - .23 * dy / distance;
        const scale = size / distance - 1;
        a.x -= dx * scale * share;
        a.y -= dy * scale * share;
        b.x += dx * scale * (1-share);
        b.y += dy * scale * (1-share);
      }
    }
    snapshot() {
      const copy = [];
      for (const c of this.coins) {
        if (!c.out) copy.push({ x:c.x, y:c.y, id:c.id, kind:c.kind });
      }
      return copy;
    }
  }

  class CoinBed {
    constructor(seed = Math.floor(Math.random() * 4294967296)) {
      const random = randomSource(seed);
      const coins = [];
      const depth = Array.from({length:width}, () => .87 + random()*.43);
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < width; col++) {
          coins.push({
            x:col + .27 + random()*.46, y:row + depth[col] - .16 + random()*.32,
            id:coins.length + 1, kind:'copper'
          });
        }
      }
      const rack = new Rack(coins);
      for (let i = 0; i < 22; i++) {
        if (i === 0 || i === 3) rack.neighbors();
        for (const c of rack.coins) {
          c.x = inside(c.x);
          c.y = Math.max(.75, Math.min(8.36,c.y));
        }
        rack.separate();
      }
      this.coins = rack.snapshot();
      for (const c of this.coins) {
        c.x = inside(c.x);
        c.y = Math.max(.75, Math.min(8.36,c.y));
      }
      // Two visible silver targets per lane. Gold starts one row further back.
      for (let lane = 0; lane < 3; lane++) {
        for (const row of [4,7]) {
          this.coins[width*row + lane*5 + Math.floor(random()*5)].kind = 'silver';
        }
      }
      this.coins[width*6 + Math.floor(random()*width)].kind = 'gold';
      this.nextId = 121;
    }

    push(aim, dragon = false) {
      aim = inside(Number.isFinite(aim) ? aim : 7.5);
      const id = this.nextId++;
      const incoming = { x:aim, y:.02, kind:'copper', id };
      const rack = new Rack([...this.coins, incoming]);
      const frames = [], drops = [];
      const focus = laneOf(aim);
      for (let frame = 0; frame < (dragon ? 44 : 22); frame++) {
        const step = frame % 22;
        const t = ease(step <= 13 ? step/13 : (21-step)/8);
        // The aimed bank has the longest stroke. The dragon sweep engages all
        // three plates together after the first retraction.
        const plates = [0,1,2].map(i => t * (frame >= 22 ? .88 : i === focus ? .58 : .22));
        if (frame % 4 === 0) rack.neighbors();
        for (let pass = 0; pass < 3; pass++) {
          for (const c of rack.coins) {
            if (c.out) continue;
            if (c.y < 6.65) c.x = inside(c.x);
            const offset = c.id === id && frame < 13 ? .02 + .48*t : .5;
            c.y = Math.max(c.y, plates[laneOf(c.x)] + offset);
          }
          rack.separate();
        }
        for (const c of rack.coins) {
          if (c.out) continue;
          // Stop the last contact pass from nudging a new disc back up the chute.
          c.y = Math.max(0, c.y);
          const lost = c.y >= 6.65 && (c.x < .28 || c.x > width - .28);
          if (lost || c.y >= edge) {
            c.out = true;
            drops.push({ frame, x:c.x, lane:lost ? -1 : laneOf(c.x), kind:c.kind, id:c.id });
          }
        }
        frames.push({ coins:rack.snapshot(), plates });
      }
      this.coins = frames[frames.length-1].coins;
      return { frames, drops, id };
    }
  }
  if (typeof window !== 'undefined') window.CoinBed = CoinBed;
  if (typeof module !== 'undefined') module.exports = CoinBed;
})();
