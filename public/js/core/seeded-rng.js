(function registerSeededRng(garden) {
  function hashSeed(text) {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  class SeededRng {
    constructor(seedText) {
      this.value = hashSeed(seedText || "chaos-garden");
    }

    next() {
      this.value += 0x6d2b79f5;
      let next = this.value;
      next = Math.imul(next ^ (next >>> 15), next | 1);
      next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
      return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    }

    chance(probability) {
      return this.next() < probability;
    }
  }

  garden.core.SeededRng = SeededRng;
})(window.ChaosGarden);
