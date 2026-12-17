// The web cabinet only pays the face value of coins that clear the front lip.
(() => {
  'use strict';
  const value = {copper:10,silver:30,gold:100};
  class Round {
    constructor(bed) {
      this.bed = bed;
      this.left = 18;
      this.score = 0;
      this.collected = 0;
    }
    shoot(x) {
      if (!this.left) return null;
      const shot = this.bed.push(x);
      this.left--;
      const paid = shot.drops.filter(c => c.lane >= 0);
      const amount = paid.reduce((sum,c) => sum + value[c.kind],0);
      this.collected += paid.length;
      this.score += amount;
      return {...shot,x,amount,count:paid.length};
    }
  }
  if (typeof window !== 'undefined') window.CoinRound = Round;
  if (typeof module !== 'undefined') module.exports = Round;
})();
