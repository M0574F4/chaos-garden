(function registerGaltonBoard(garden) {
  const SeededRng = garden.core.SeededRng;

  const palette = {
    stage: "#111716",
    stageSoft: "#17211f",
    grid: "rgba(255, 255, 255, 0.055)",
    peg: "rgba(236, 241, 232, 0.74)",
    pegShadow: "rgba(15, 123, 115, 0.34)",
    ball: "#f4be4f",
    ballHot: "#fff2b2",
    bin: "#0f7b73",
    bin2: "#3f72b5",
    curve: "#f0a93a",
    red: "#c6534b",
    text: "#f7faf3",
    muted: "rgba(247, 250, 243, 0.62)",
  };

  class GaltonBoard {
    constructor(context) {
      this.context = context;
      this.stage = context.stage;
      this.settings = {
        seed: "garden-001",
        rows: 13,
        totalBalls: 900,
        speed: 70,
        bias: 0.5,
      };
      this.running = false;
      this.spawnAccumulator = 0;
      this.rng = null;
      this.bins = [];
      this.activeBalls = [];
      this.spawned = 0;
      this.settled = 0;
      this.metricEls = {};
      this.controlEls = {};
      this.fallRate = 6;
    }

    mount() {
      this.context.title.textContent = "Galton Board";
      this.context.kicker.textContent = "Seeded cascade";
      this.context.name.textContent = "Galton Board";
      this.renderControls();
      this.renderMetrics();
      this.reset();
      this.stage.setRenderer((delta, stage) => this.frame(delta, stage));
      this.stage.start();
    }

    renderControls() {
      this.context.controlMount.innerHTML = `
        <label class="control-field">
          <span class="control-label">Seed</span>
          <input id="seedControl" type="text" autocomplete="off" value="${this.settings.seed}" />
        </label>

        <label class="control-field">
          <span class="control-top">
            <span class="control-label">Rows</span>
            <output id="rowsValue" class="control-value">${this.settings.rows}</output>
          </span>
          <input id="rowsControl" type="range" min="7" max="18" step="1" value="${this.settings.rows}" />
        </label>

        <label class="control-field">
          <span class="control-top">
            <span class="control-label">Balls</span>
            <output id="ballsValue" class="control-value">${this.settings.totalBalls}</output>
          </span>
          <input id="ballsControl" type="range" min="100" max="2500" step="50" value="${this.settings.totalBalls}" />
        </label>

        <label class="control-field">
          <span class="control-top">
            <span class="control-label">Drop rate</span>
            <output id="speedValue" class="control-value">${this.settings.speed}</output>
          </span>
          <input id="speedControl" type="range" min="10" max="180" step="5" value="${this.settings.speed}" />
        </label>

        <label class="control-field">
          <span class="control-top">
            <span class="control-label">Right bias</span>
            <output id="biasValue" class="control-value">${this.settings.bias.toFixed(2)}</output>
          </span>
          <input id="biasControl" type="range" min="0.2" max="0.8" step="0.01" value="${this.settings.bias}" />
        </label>

        <div class="button-row" aria-label="Simulation actions">
          <button id="runControl" class="primary-button" type="button">Run</button>
          <button id="burstControl" type="button">Drop 25</button>
          <button id="resetControl" type="button">Reset</button>
        </div>
      `;

      this.controlEls = {
        seed: document.querySelector("#seedControl"),
        rows: document.querySelector("#rowsControl"),
        rowsValue: document.querySelector("#rowsValue"),
        balls: document.querySelector("#ballsControl"),
        ballsValue: document.querySelector("#ballsValue"),
        speed: document.querySelector("#speedControl"),
        speedValue: document.querySelector("#speedValue"),
        bias: document.querySelector("#biasControl"),
        biasValue: document.querySelector("#biasValue"),
        run: document.querySelector("#runControl"),
        burst: document.querySelector("#burstControl"),
        reset: document.querySelector("#resetControl"),
      };

      this.controlEls.seed.addEventListener("change", () => {
        this.settings.seed = this.controlEls.seed.value.trim() || "chaos-garden";
        this.reset();
      });

      this.controlEls.rows.addEventListener("input", () => {
        this.settings.rows = Number(this.controlEls.rows.value);
        this.controlEls.rowsValue.value = this.settings.rows;
        this.reset();
      });

      this.controlEls.balls.addEventListener("input", () => {
        this.settings.totalBalls = Number(this.controlEls.balls.value);
        this.controlEls.ballsValue.value = this.settings.totalBalls.toLocaleString();
        this.reset();
      });

      this.controlEls.speed.addEventListener("input", () => {
        this.settings.speed = Number(this.controlEls.speed.value);
        this.controlEls.speedValue.value = this.settings.speed;
      });

      this.controlEls.bias.addEventListener("input", () => {
        this.settings.bias = Number(this.controlEls.bias.value);
        this.controlEls.biasValue.value = this.settings.bias.toFixed(2);
        this.reset();
      });

      this.controlEls.run.addEventListener("click", () => this.toggle());
      this.controlEls.burst.addEventListener("click", () => this.dropBurst(25));
      this.controlEls.reset.addEventListener("click", () => this.reset());
    }

    renderMetrics() {
      this.context.metricMount.innerHTML = `
        <div class="metric">
          <span class="metric-label">Dropped</span>
          <strong id="droppedMetric">0 / 0</strong>
        </div>
        <div class="metric">
          <span class="metric-label">Falling</span>
          <strong id="fallingMetric">0</strong>
        </div>
        <div class="metric">
          <span class="metric-label">Peak bin</span>
          <strong id="peakMetric">-</strong>
        </div>
        <div class="metric">
          <span class="metric-label">Spread</span>
          <strong id="spreadMetric">0.00</strong>
        </div>
      `;

      this.metricEls = {
        dropped: document.querySelector("#droppedMetric"),
        falling: document.querySelector("#fallingMetric"),
        peak: document.querySelector("#peakMetric"),
        spread: document.querySelector("#spreadMetric"),
      };
    }

    reset() {
      this.running = false;
      this.spawnAccumulator = 0;
      this.rng = new SeededRng(this.settings.seed);
      this.bins = Array.from({ length: this.settings.rows + 1 }, () => 0);
      this.activeBalls = [];
      this.spawned = 0;
      this.settled = 0;
      this.controlEls.run.textContent = "Run";
      this.updateMetrics();
    }

    toggle() {
      this.running = !this.running;
      this.controlEls.run.textContent = this.running ? "Pause" : "Run";
    }

    dropBurst(count) {
      for (let index = 0; index < count; index += 1) {
        if (!this.spawnBall()) break;
      }
      this.updateMetrics();
    }

    spawnBall() {
      if (this.spawned >= this.settings.totalBalls) {
        this.running = false;
        this.controlEls.run.textContent = "Run";
        return false;
      }

      let rights = 0;
      const path = [{ level: 0, rights: 0 }];

      for (let level = 1; level <= this.settings.rows; level += 1) {
        if (this.rng.chance(this.settings.bias)) {
          rights += 1;
        }
        path.push({ level, rights });
      }

      path.push({ level: this.settings.rows + 1.35, rights, bin: rights });

      this.activeBalls.push({
        path,
        progress: 0,
        bin: rights,
        tone: this.rng.next(),
      });
      this.spawned += 1;
      return true;
    }

    frame(delta, stage) {
      this.update(delta);
      this.draw(stage);
      this.updateMetrics();
    }

    update(delta) {
      if (this.running) {
        this.spawnAccumulator += this.settings.speed * delta;
        while (this.spawnAccumulator >= 1) {
          if (!this.spawnBall()) break;
          this.spawnAccumulator -= 1;
        }
      }

      const nextActive = [];
      const speed = this.fallRate + this.settings.rows * 0.04;

      this.activeBalls.forEach((ball) => {
        ball.progress += delta * speed;
        if (ball.progress >= ball.path.length - 1) {
          this.bins[ball.bin] += 1;
          this.settled += 1;
        } else {
          nextActive.push(ball);
        }
      });

      this.activeBalls = nextActive;

      if (this.spawned >= this.settings.totalBalls && this.activeBalls.length === 0) {
        this.running = false;
        this.controlEls.run.textContent = "Run";
      }
    }

    updateMetrics() {
      if (!this.metricEls.dropped) return;
      const peakCount = Math.max(0, ...this.bins);
      const peakIndex = this.bins.indexOf(peakCount);
      const spread = this.calculateSpread();

      this.metricEls.dropped.textContent = `${this.settled.toLocaleString()} / ${this.settings.totalBalls.toLocaleString()}`;
      this.metricEls.falling.textContent = this.activeBalls.length.toLocaleString();
      this.metricEls.peak.textContent = peakCount > 0 ? `${peakIndex} (${peakCount})` : "-";
      this.metricEls.spread.textContent = spread.toFixed(2);
    }

    calculateSpread() {
      if (this.settled === 0) return 0;
      let mean = 0;
      this.bins.forEach((count, index) => {
        mean += index * count;
      });
      mean /= this.settled;

      let variance = 0;
      this.bins.forEach((count, index) => {
        variance += (index - mean) ** 2 * count;
      });
      return Math.sqrt(variance / this.settled);
    }

    makeLayout(stage) {
      const width = stage.width;
      const height = stage.height;
      const margin = width < 680 ? 24 : 46;
      const top = width < 680 ? 70 : 82;
      const histBase = height - (width < 680 ? 44 : 58);
      const histTop = Math.max(height * 0.68, top + 250);
      const boardBottom = histTop - 44;
      const boardHeight = boardBottom - top;
      const rowGap = boardHeight / Math.max(1, this.settings.rows - 1);
      const pegGap = Math.min((width - margin * 2) / (this.settings.rows + 3), rowGap * 1.18);
      const centerX = width / 2;

      return {
        width,
        height,
        margin,
        top,
        histTop,
        histBase,
        histHeight: Math.max(80, histBase - histTop),
        boardBottom,
        boardHeight,
        rowGap,
        pegGap,
        centerX,
        pegRadius: Math.max(2.2, Math.min(4.8, pegGap * 0.12)),
        ballRadius: Math.max(5.2, Math.min(9.5, pegGap * 0.25)),
      };
    }

    pathToPoint(point, layout) {
      if (point.bin !== undefined) {
        return {
          x: this.binX(point.bin, layout),
          y: layout.histBase - layout.ballRadius,
        };
      }

      return {
        x: layout.centerX + (point.rights - point.level / 2) * layout.pegGap,
        y: layout.top - layout.rowGap + point.level * layout.rowGap,
      };
    }

    binX(index, layout) {
      return layout.centerX + (index - this.settings.rows / 2) * layout.pegGap;
    }

    draw(stage) {
      const ctx = stage.ctx;
      const layout = this.makeLayout(stage);

      ctx.clearRect(0, 0, layout.width, layout.height);
      this.drawBackdrop(ctx, layout);
      this.drawPegs(ctx, layout);
      this.drawHistogram(ctx, layout);
      this.drawExpectedCurve(ctx, layout);
      this.drawActiveBalls(ctx, layout);
      this.drawProgress(ctx, layout);
    }

    drawBackdrop(ctx, layout) {
      const gradient = ctx.createLinearGradient(0, 0, layout.width, layout.height);
      gradient.addColorStop(0, palette.stageSoft);
      gradient.addColorStop(0.52, palette.stage);
      gradient.addColorStop(1, "#0d1211");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, layout.width, layout.height);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      for (let x = 0; x < layout.width; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, layout.height);
        ctx.stroke();
      }
      for (let y = 0; y < layout.height; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(layout.width, y);
        ctx.stroke();
      }

      ctx.fillStyle = palette.text;
      ctx.font = "850 18px Inter, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Seeded falling balls", layout.margin, 22);

      ctx.fillStyle = palette.muted;
      ctx.font = "700 12px Inter, system-ui, sans-serif";
      ctx.fillText(this.settings.seed, layout.margin, 48);
    }

    drawPegs(ctx, layout) {
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = palette.pegShadow;
      ctx.fillStyle = palette.peg;

      for (let row = 0; row < this.settings.rows; row += 1) {
        for (let col = 0; col <= row; col += 1) {
          const x = layout.centerX + (col - row / 2) * layout.pegGap;
          const y = layout.top + row * layout.rowGap;
          ctx.beginPath();
          ctx.arc(x, y, layout.pegRadius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawHistogram(ctx, layout) {
      const expected = this.expectedCounts();
      const maxCount = Math.max(1, ...this.bins, ...expected);
      const binWidth = Math.max(8, Math.min(layout.pegGap * 0.72, 34));

      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.margin, layout.histBase + 0.5);
      ctx.lineTo(layout.width - layout.margin, layout.histBase + 0.5);
      ctx.stroke();

      this.bins.forEach((count, index) => {
        const x = this.binX(index, layout);
        const barHeight = (count / maxCount) * layout.histHeight * 0.92;
        const hueMix = Math.abs(index - this.settings.rows / 2) / Math.max(1, this.settings.rows / 2);
        const fill = hueMix > 0.62 ? palette.bin2 : palette.bin;

        ctx.fillStyle = fill;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x - binWidth / 2, layout.histTop, binWidth, layout.histBase - layout.histTop);
        ctx.globalAlpha = 1;

        ctx.fillStyle = fill;
        ctx.fillRect(x - binWidth / 2, layout.histBase - barHeight, binWidth, barHeight);

        if (count > 0 && barHeight > 22) {
          ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
          ctx.font = "750 11px Inter, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(count, x, layout.histBase - barHeight - 5);
        }
      });
    }

    drawExpectedCurve(ctx, layout) {
      const expected = this.expectedCounts();
      const maxCount = Math.max(1, ...this.bins, ...expected);

      ctx.strokeStyle = palette.curve;
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();

      expected.forEach((count, index) => {
        const x = this.binX(index, layout);
        const y = layout.histBase - (count / maxCount) * layout.histHeight * 0.92;
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });

      ctx.stroke();

      ctx.fillStyle = palette.curve;
      ctx.font = "800 12px Inter, system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText("expected curve", layout.width - layout.margin, layout.histTop + 14);
    }

    drawActiveBalls(ctx, layout) {
      this.activeBalls.forEach((ball) => {
        const currentIndex = Math.floor(ball.progress);
        const nextIndex = Math.min(ball.path.length - 1, currentIndex + 1);
        const localT = ball.progress - currentIndex;
        const eased = 0.5 - Math.cos(localT * Math.PI) / 2;
        const a = this.pathToPoint(ball.path[currentIndex], layout);
        const b = this.pathToPoint(ball.path[nextIndex], layout);
        const wobble = Math.sin((ball.progress + ball.tone) * Math.PI * 2) * layout.pegGap * 0.035;
        const x = a.x + (b.x - a.x) * eased + wobble;
        const y = a.y + (b.y - a.y) * eased;

        const shine = ctx.createRadialGradient(
          x - layout.ballRadius * 0.35,
          y - layout.ballRadius * 0.45,
          1,
          x,
          y,
          layout.ballRadius,
        );
        shine.addColorStop(0, palette.ballHot);
        shine.addColorStop(0.48, palette.ball);
        shine.addColorStop(1, "#b66b24");

        ctx.save();
        ctx.shadowBlur = 18;
        ctx.shadowColor = "rgba(240, 169, 58, 0.38)";
        ctx.fillStyle = shine;
        ctx.beginPath();
        ctx.arc(x, y, layout.ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    }

    drawProgress(ctx, layout) {
      const progress = this.settings.totalBalls === 0 ? 0 : this.settled / this.settings.totalBalls;
      const width = layout.width - layout.margin * 2;
      const y = layout.height - 18;

      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(layout.margin, y, width, 5);
      ctx.fillStyle = palette.curve;
      ctx.fillRect(layout.margin, y, width * progress, 5);
    }

    expectedCounts() {
      const rows = this.settings.rows;
      const probability = this.settings.bias;
      const total = Math.max(this.settled, 1);
      const counts = Array.from({ length: rows + 1 }, () => 0);
      counts[0] = (1 - probability) ** rows * total;

      for (let index = 0; index < rows; index += 1) {
        counts[index + 1] =
          counts[index] * ((rows - index) / (index + 1)) * (probability / (1 - probability));
      }

      return counts;
    }
  }

  garden.visualizations.GaltonBoard = GaltonBoard;
  garden.registry.push({
    id: "galton-board",
    title: "Galton Board",
    create: (context) => new GaltonBoard(context),
  });
})(window.ChaosGarden);
