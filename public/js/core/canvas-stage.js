(function registerCanvasStage(garden) {
  class CanvasStage {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 0;
      this.height = 0;
      this.pixelRatio = window.devicePixelRatio || 1;
      this.frameId = null;
      this.lastTime = 0;
      this.draw = null;
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(canvas.parentElement);
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(320, Math.floor(rect.width));
      this.height = Math.max(360, Math.floor(rect.height));
      this.pixelRatio = window.devicePixelRatio || 1;

      const pixelWidth = Math.floor(this.width * this.pixelRatio);
      const pixelHeight = Math.floor(this.height * this.pixelRatio);

      if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
        this.canvas.width = pixelWidth;
        this.canvas.height = pixelHeight;
      }

      this.ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
      if (this.draw) {
        this.draw(0, this);
      }
    }

    setRenderer(draw) {
      this.draw = draw;
      this.resize();
    }

    start() {
      if (this.frameId) return;
      this.lastTime = performance.now();
      const loop = (time) => {
        const delta = Math.min(0.05, (time - this.lastTime) / 1000);
        this.lastTime = time;
        if (this.draw) {
          this.ctx.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
          this.draw(delta, this);
        }
        this.frameId = requestAnimationFrame(loop);
      };
      this.frameId = requestAnimationFrame(loop);
    }

    stop() {
      if (!this.frameId) return;
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
  }

  garden.core.CanvasStage = CanvasStage;
})(window.ChaosGarden);
