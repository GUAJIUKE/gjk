// One ticket is one fixed-length round. Each stroke is settled exactly once,
// independent of the render loop, whether the cabinet is open or paused.
(() => {
  'use strict';
  const values = {copper:10, silver:30, gold:100};
  class Round {
    constructor(bed) {
      this.bed = bed;
      this.left = 18;
      this.target = 580;
      this.score = this.mask = this.dragons = this.longest = 0;
      this.charges = 2;
      this.gate = -1;
      this.release = false;
      this.stock = [];
    }
    lock(lane) {
      if (lane < 0 || lane > 2 || this.left <= 1) return false;
      if (lane === this.gate) this.release = !this.release;
      else if (this.gate < 0 && this.charges > 0) {
        this.charges--;
        this.gate = lane;
      } else return false;
      return true;
    }
    shoot(x) {
      if (!this.left) return null;
      const dragon = this.mask === 7;
      const shot = this.bed.push(x, dragon);
      const oldMask = this.mask;
      const origins = [0,0,0], paid = [];
      this.left--;
      const open = this.gate !== -1 && (this.release || !this.left);
      if (open) {
        paid.push(...this.stock);
        this.stock = [];
        this.release = false;
        this.gate = -1;
      }
      let missed = 0, held = 0;
      for (const coin of shot.drops) {
        if (coin.lane < 0 || (coin.lane === this.gate && this.stock.length === 3)) missed++;
        else if (coin.lane === this.gate) {this.stock.push(coin);held++;}
        else paid.push(coin);
      }
      let total = 0, lit = 0;
      for (const coin of paid) {
        total += values[coin.kind];
        origins[coin.lane]++;
        lit |= 1 << coin.lane;
      }
      const n = paid.length;
      const tier = n >= 12 ? 8 : n >= 8 ? 5 : n >= 5 ? 3 : n >= 3 ? 2 : 1;
      const multiplier = tier + origins.filter(Boolean).length - 1;
      const amount = total * multiplier;
      this.score += amount;
      this.longest = Math.max(n,this.longest);
      if (dragon) this.dragons++;
      this.mask = dragon ? 0 : oldMask | lit;
      return { ...shot, x, oldMask, lit, dragon, open, origins, held, missed, total, multiplier, amount, count:n };
    }
  }
  if (typeof window !== 'undefined') window.CoinRound = Round;
  if (typeof module !== 'undefined') module.exports = Round;
})();
