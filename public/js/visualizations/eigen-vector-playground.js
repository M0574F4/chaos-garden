(function registerEigenVectorPlayground(garden) {
  const palette = {
    stage: "#101616",
    stageSoft: "#17211f",
    grid: "rgba(242, 247, 239, 0.12)",
    warpGrid: "rgba(35, 177, 156, 0.56)",
    axis: "rgba(247, 250, 243, 0.52)",
    text: "#f8faf6",
    muted: "rgba(247, 250, 243, 0.66)",
    green: "#40c2aa",
    blue: "#75a8ee",
    amber: "#f0b84f",
    red: "#e27770",
    violet: "#b99cff",
  };

  const presets = [
    ["Identity", [1, 0, 0, 1]],
    ["Stretch", [1.8, 0, 0, 0.65]],
    ["Shear", [1, 0.9, 0.2, 1]],
    ["Rotate", [0, -1, 1, 0]],
    ["Reflect", [1, 0, 0, -1]],
    ["Saddle", [1.25, 0.72, 0.72, -0.35]],
  ];

  class EigenVectorPlayground {
    constructor(context) {
      this.context = context;
      this.stage = context.stage;
      this.settings = {
        matrix: [1.35, 0.55, -0.25, 0.85],
        progress: 1,
        speed: 0.28,
        animate: true,
        vector: [1.6, 0.9],
        layers: { grid: true, vector: true, image: true, points: true },
      };
      this.time = 0;
      this.metricEls = {};
      this.controlEls = {};
      this.points = this.createPointCloud();
      this.patch = this.createImagePatch();
    }

    mount() {
      this.context.title.textContent = "Eigen Vector Playground";
      this.context.kicker.textContent = "Linear transform sandbox";
      this.context.name.textContent = "Eigen Vector Playground";
      this.renderControls();
      this.renderMetrics();
      this.updateMetrics();
      this.stage.setRenderer((delta, stage) => this.frame(delta, stage));
      this.stage.start();
    }

    unmount() {
      this.stage.stop();
    }

    renderControls() {
      const [a, b, c, d] = this.settings.matrix;
      const [vx, vy] = this.settings.vector;
      this.context.controlMount.innerHTML = `
        <div class="control-field">
          <span class="control-label">Matrix</span>
          <div class="matrix-control-grid">
            ${this.matrixInput("A", "a", a)}
            ${this.matrixInput("B", "b", b)}
            ${this.matrixInput("C", "c", c)}
            ${this.matrixInput("D", "d", d)}
          </div>
        </div>

        <label class="control-field">
          <span class="control-top">
            <span class="control-label">Transform</span>
            <output id="eigenProgressValue" class="control-value">${Math.round(this.settings.progress * 100)}%</output>
          </span>
          <input id="eigenProgress" type="range" min="0" max="1" step="0.01" value="${this.settings.progress}" />
        </label>

        <label class="control-field">
          <span class="control-top">
            <span class="control-label">Motion speed</span>
            <output id="eigenSpeedValue" class="control-value">${this.settings.speed.toFixed(2)}</output>
          </span>
          <input id="eigenSpeed" type="range" min="0.05" max="1.2" step="0.01" value="${this.settings.speed}" />
        </label>

        <div class="control-field">
          <span class="control-label">Vector</span>
          <div class="vector-control-row">
            <label><span>x</span><input id="vectorX" type="number" min="-4" max="4" step="0.1" value="${vx}" /></label>
            <label><span>y</span><input id="vectorY" type="number" min="-4" max="4" step="0.1" value="${vy}" /></label>
          </div>
        </div>

        <div class="control-field">
          <span class="control-label">Layers</span>
          <div class="toggle-grid">
            ${this.layerToggle("grid", "Grid")}
            ${this.layerToggle("vector", "Vector")}
            ${this.layerToggle("image", "Image")}
            ${this.layerToggle("points", "Points")}
          </div>
        </div>

        <div class="preset-grid">
          ${presets.map(([label], index) => `<button class="mini-button" data-preset="${index}" type="button">${label}</button>`).join("")}
        </div>

        <div class="button-row">
          <button id="eigenAnimate" class="primary-button" type="button">Pause</button>
          <button id="eigenHalfway" type="button">Halfway</button>
          <button id="eigenReset" type="button">Reset</button>
        </div>
      `;

      this.controlEls = {
        matrix: ["A", "B", "C", "D"].map((id) => document.querySelector(`#matrix${id}`)),
        vector: [document.querySelector("#vectorX"), document.querySelector("#vectorY")],
        progress: document.querySelector("#eigenProgress"),
        progressValue: document.querySelector("#eigenProgressValue"),
        speed: document.querySelector("#eigenSpeed"),
        speedValue: document.querySelector("#eigenSpeedValue"),
        animate: document.querySelector("#eigenAnimate"),
      };

      this.controlEls.matrix.forEach((input, index) => {
        input.addEventListener("input", () => {
          this.settings.matrix[index] = this.clamp(input.value, -3, 3, index === 0 || index === 3 ? 1 : 0);
          this.updateMetrics();
        });
      });

      this.controlEls.vector.forEach((input, index) => {
        input.addEventListener("input", () => {
          this.settings.vector[index] = this.clamp(input.value, -4, 4, 0);
          this.updateMetrics();
        });
      });

      this.controlEls.progress.addEventListener("input", () => {
        this.settings.progress = Number(this.controlEls.progress.value);
        this.settings.animate = false;
        this.controlEls.animate.textContent = "Animate";
        this.updateReadouts();
      });

      this.controlEls.speed.addEventListener("input", () => {
        this.settings.speed = Number(this.controlEls.speed.value);
        this.updateReadouts();
      });

      document.querySelectorAll("[data-layer]").forEach((input) => {
        input.addEventListener("change", () => {
          this.settings.layers[input.dataset.layer] = input.checked;
        });
      });

      document.querySelectorAll("[data-preset]").forEach((button) => {
        button.addEventListener("click", () => {
          this.applyMatrix(presets[Number(button.dataset.preset)][1]);
        });
      });

      this.controlEls.animate.addEventListener("click", () => {
        this.settings.animate = !this.settings.animate;
        this.controlEls.animate.textContent = this.settings.animate ? "Pause" : "Animate";
      });

      document.querySelector("#eigenHalfway").addEventListener("click", () => {
        this.settings.progress = 0.5;
        this.settings.animate = false;
        this.controlEls.animate.textContent = "Animate";
        this.updateReadouts();
      });

      document.querySelector("#eigenReset").addEventListener("click", () => {
        this.applyMatrix([1.35, 0.55, -0.25, 0.85]);
        this.settings.progress = 1;
        this.settings.animate = true;
        this.controlEls.animate.textContent = "Pause";
        this.updateReadouts();
      });
    }

    matrixInput(id, label, value) {
      return `<label><span>${label}</span><input id="matrix${id}" type="number" min="-3" max="3" step="0.05" value="${value}" /></label>`;
    }

    layerToggle(key, label) {
      return `<label class="toggle-pill"><input data-layer="${key}" type="checkbox" ${this.settings.layers[key] ? "checked" : ""} /><span>${label}</span></label>`;
    }

    renderMetrics() {
      this.context.metricMount.innerHTML = `
        <div class="metric"><span class="metric-label">Determinant</span><strong id="detMetric">0</strong></div>
        <div class="metric"><span class="metric-label">Trace</span><strong id="traceMetric">0</strong></div>
        <div class="metric"><span class="metric-label">Eigenvalues</span><strong id="eigenMetric">-</strong></div>
        <div class="metric"><span class="metric-label">Vector length</span><strong id="lengthMetric">0 -> 0</strong></div>
      `;
      this.metricEls = {
        det: document.querySelector("#detMetric"),
        trace: document.querySelector("#traceMetric"),
        eigen: document.querySelector("#eigenMetric"),
        length: document.querySelector("#lengthMetric"),
      };
    }

    applyMatrix(matrix) {
      this.settings.matrix = [...matrix];
      this.controlEls.matrix.forEach((input, index) => {
        input.value = this.format(matrix[index]);
      });
      this.updateMetrics();
    }

    updateReadouts() {
      this.controlEls.progress.value = this.settings.progress;
      this.controlEls.progressValue.value = `${Math.round(this.settings.progress * 100)}%`;
      this.controlEls.speed.value = this.settings.speed;
      this.controlEls.speedValue.value = this.settings.speed.toFixed(2);
    }

    updateMetrics() {
      if (!this.metricEls.det) return;
      const matrix = this.settings.matrix;
      const det = this.det(matrix);
      const trace = matrix[0] + matrix[3];
      const eigen = this.eigen(matrix);
      const transformed = this.apply(matrix, this.settings.vector);
      const before = Math.hypot(this.settings.vector[0], this.settings.vector[1]);
      const after = Math.hypot(transformed[0], transformed[1]);

      this.metricEls.det.textContent = this.format(det);
      this.metricEls.trace.textContent = this.format(trace);
      this.metricEls.eigen.textContent = eigen.complex
        ? `${this.format(eigen.real)} +/- ${this.format(eigen.imag)}i`
        : `${this.format(eigen.values[0])}, ${this.format(eigen.values[1])}`;
      this.metricEls.length.textContent = `${this.format(before)} -> ${this.format(after)}`;
    }

    frame(delta, stage) {
      this.time += delta;
      if (this.settings.animate) {
        this.settings.progress = 0.5 + 0.5 * Math.sin(this.time * Math.PI * this.settings.speed);
        this.updateReadouts();
      }
      this.draw(stage);
    }

    draw(stage) {
      const ctx = stage.ctx;
      const layout = this.layout(stage);
      const matrix = this.interpolatedMatrix();
      ctx.clearRect(0, 0, layout.width, layout.height);
      this.drawBackdrop(ctx, layout);
      this.drawGrid(ctx, layout, [1, 0, 0, 1], palette.grid, 1);
      if (this.settings.layers.image) this.drawPatch(ctx, layout, matrix);
      if (this.settings.layers.points) this.drawPoints(ctx, layout, matrix);
      if (this.settings.layers.grid) this.drawGrid(ctx, layout, matrix, palette.warpGrid, 1.35);
      this.drawBasis(ctx, layout, matrix);
      this.drawEigenvectors(ctx, layout, this.settings.matrix);
      if (this.settings.layers.vector) this.drawVector(ctx, layout, matrix);
      this.drawLabel(ctx, layout);
    }

    layout(stage) {
      const margin = stage.width < 720 ? 26 : 44;
      const unit = Math.min((stage.width - margin * 2) / 9.2, (stage.height - margin * 2) / 7.2);
      return { width: stage.width, height: stage.height, margin, unit, cx: stage.width / 2, cy: stage.height / 2 + 24, span: stage.width < 720 ? 4 : 5 };
    }

    drawBackdrop(ctx, layout) {
      const gradient = ctx.createLinearGradient(0, 0, layout.width, layout.height);
      gradient.addColorStop(0, palette.stageSoft);
      gradient.addColorStop(0.55, palette.stage);
      gradient.addColorStop(1, "#0b1110");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, layout.width, layout.height);
      ctx.fillStyle = palette.text;
      ctx.font = "850 18px Inter, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText("Matrix transforms space", layout.margin, 22);
      ctx.fillStyle = palette.muted;
      ctx.font = "700 12px Inter, system-ui, sans-serif";
      ctx.fillText("Pale geometry is original; saturated geometry is transformed.", layout.margin, 48);
    }

    drawGrid(ctx, layout, matrix, color, width) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      for (let i = -layout.span; i <= layout.span; i += 1) {
        this.line(ctx, layout, [i, -layout.span], [i, layout.span], matrix);
        this.line(ctx, layout, [-layout.span, i], [layout.span, i], matrix);
      }
      ctx.strokeStyle = color.replace("0.56", "0.86");
      ctx.lineWidth = width + 1;
      this.line(ctx, layout, [0, -layout.span], [0, layout.span], matrix);
      this.line(ctx, layout, [-layout.span, 0], [layout.span, 0], matrix);
      ctx.restore();
    }

    drawBasis(ctx, layout, matrix) {
      ctx.save();
      ctx.setLineDash([5, 6]);
      this.arrow(ctx, layout, [0, 0], [1, 0], "rgba(64, 194, 170, 0.35)", "e1", false);
      this.arrow(ctx, layout, [0, 0], [0, 1], "rgba(117, 168, 238, 0.35)", "e2", false);
      ctx.restore();
      this.arrow(ctx, layout, [0, 0], this.apply(matrix, [1, 0]), palette.green, "Ae1", true);
      this.arrow(ctx, layout, [0, 0], this.apply(matrix, [0, 1]), palette.blue, "Ae2", true);
    }

    drawVector(ctx, layout, matrix) {
      ctx.save();
      ctx.setLineDash([7, 7]);
      this.arrow(ctx, layout, [0, 0], this.settings.vector, "rgba(240, 184, 79, 0.44)", "v", false);
      ctx.restore();
      this.arrow(ctx, layout, [0, 0], this.apply(matrix, this.settings.vector), palette.amber, "Av", true);
    }

    drawEigenvectors(ctx, layout, matrix) {
      const eigen = this.eigen(matrix);
      if (eigen.complex) {
        ctx.fillStyle = "rgba(247, 250, 243, 0.72)";
        ctx.font = "800 12px Inter, system-ui, sans-serif";
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText("complex eigenvalues: no real invariant line", layout.width - layout.margin, layout.height - 18);
        return;
      }

      eigen.vectors.forEach((vector, index) => {
        const color = index === 0 ? palette.violet : palette.red;
        const lambda = eigen.values[index];
        const scale = Math.sign(lambda || 1) * Math.min(3.4, Math.max(1.15, Math.abs(lambda) * 1.2));
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        this.line(ctx, layout, [-vector[0] * layout.span, -vector[1] * layout.span], [vector[0] * layout.span, vector[1] * layout.span], [1, 0, 0, 1]);
        ctx.restore();
        this.arrow(ctx, layout, [0, 0], [vector[0] * scale, vector[1] * scale], color, `lambda ${index + 1}`, true);
      });
    }

    drawPoints(ctx, layout, matrix) {
      this.points.forEach((point) => {
        const screen = this.worldToScreen(layout, this.apply(matrix, point));
        ctx.fillStyle = `rgba(240, 184, 79, ${0.55 + point[2] * 0.35})`;
        ctx.beginPath();
        ctx.arc(screen.x, screen.y, 2.1 + point[2] * 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawPatch(ctx, layout, matrix) {
      const size = 1.2;
      const tl = this.worldToScreen(layout, this.apply(matrix, [-size, size]));
      const tr = this.worldToScreen(layout, this.apply(matrix, [size, size]));
      const bl = this.worldToScreen(layout, this.apply(matrix, [-size, -size]));
      ctx.save();
      ctx.globalAlpha = 0.76;
      ctx.transform((tr.x - tl.x) / this.patch.width, (tr.y - tl.y) / this.patch.width, (bl.x - tl.x) / this.patch.height, (bl.y - tl.y) / this.patch.height, tl.x, tl.y);
      ctx.drawImage(this.patch, 0, 0);
      ctx.restore();
    }

    drawLabel(ctx, layout) {
      const [a, b, c, d] = this.settings.matrix;
      ctx.fillStyle = "rgba(16, 22, 22, 0.72)";
      ctx.fillRect(layout.margin, layout.height - 54, Math.min(410, layout.width - layout.margin * 2), 34);
      ctx.fillStyle = palette.text;
      ctx.font = "800 12px Inter, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`A = [${this.format(a)} ${this.format(b)}; ${this.format(c)} ${this.format(d)}]  t=${this.format(this.settings.progress)}`, layout.margin + 12, layout.height - 37);
    }

    line(ctx, layout, start, end, matrix) {
      const a = this.worldToScreen(layout, this.apply(matrix, start));
      const b = this.worldToScreen(layout, this.apply(matrix, end));
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    arrow(ctx, layout, start, end, color, label, showLabel) {
      const a = this.worldToScreen(layout, start);
      const b = this.worldToScreen(layout, end);
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(angle - Math.PI / 6) * 10, b.y - Math.sin(angle - Math.PI / 6) * 10);
      ctx.lineTo(b.x - Math.cos(angle + Math.PI / 6) * 10, b.y - Math.sin(angle + Math.PI / 6) * 10);
      ctx.closePath();
      ctx.fill();
      if (showLabel) {
        ctx.font = "850 12px Inter, system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(label, b.x + 9, b.y);
      }
      ctx.restore();
    }

    createPointCloud() {
      return Array.from({ length: 170 }, (_, index) => {
        const t = index / 170;
        const angle = t * Math.PI * 6.4;
        const radius = 0.25 + t * 2.15;
        return [Math.cos(angle) * radius + Math.sin(index * 12.9898) * 0.08, Math.sin(angle) * radius * 0.72, t];
      });
    }

    createImagePatch() {
      const canvas = document.createElement("canvas");
      canvas.width = 240;
      canvas.height = 240;
      const ctx = canvas.getContext("2d");
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, "#f8faf6");
      gradient.addColorStop(1, "#dfe8df");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "rgba(16, 22, 22, 0.16)";
      for (let x = 0; x <= canvas.width; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= canvas.height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#0f7b73";
      ctx.fillRect(30, 156, 180, 34);
      ctx.fillStyle = "#3f72b5";
      ctx.fillRect(54, 80, 52, 76);
      ctx.fillStyle = "#d99b2b";
      ctx.fillRect(106, 50, 82, 106);
      ctx.fillStyle = "#c6534b";
      ctx.beginPath();
      ctx.arc(166, 94, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(16, 22, 22, 0.74)";
      ctx.font = "900 32px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("A", canvas.width / 2, canvas.height / 2 + 4);
      return canvas;
    }

    interpolatedMatrix() {
      const t = this.settings.progress;
      const [a, b, c, d] = this.settings.matrix;
      return [1 + (a - 1) * t, b * t, c * t, 1 + (d - 1) * t];
    }

    apply(matrix, vector) {
      return [matrix[0] * vector[0] + matrix[1] * vector[1], matrix[2] * vector[0] + matrix[3] * vector[1], vector[2] || 0];
    }

    det(matrix) {
      return matrix[0] * matrix[3] - matrix[1] * matrix[2];
    }

    eigen(matrix) {
      const [a, b, c, d] = matrix;
      const trace = a + d;
      const determinant = this.det(matrix);
      const discriminant = trace * trace - 4 * determinant;
      if (discriminant < -0.000001) {
        return { complex: true, real: trace / 2, imag: Math.sqrt(Math.abs(discriminant)) / 2 };
      }
      const root = Math.sqrt(Math.max(0, discriminant));
      const values = [(trace + root) / 2, (trace - root) / 2];
      return { complex: false, values, vectors: values.map((value) => this.eigenvector(matrix, value)) };
    }

    eigenvector(matrix, value) {
      const [a, b, c, d] = matrix;
      const vector = Math.abs(b) > Math.abs(c) ? [b, value - a] : [value - d, c];
      const length = Math.hypot(vector[0], vector[1]);
      return length < 0.000001 ? [1, 0] : [vector[0] / length, vector[1] / length];
    }

    worldToScreen(layout, point) {
      return { x: layout.cx + point[0] * layout.unit, y: layout.cy - point[1] * layout.unit };
    }

    clamp(value, min, max, fallback) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
    }

    format(value) {
      if (Math.abs(value) < 0.005) return "0";
      return Number(value).toFixed(2).replace(/\.?0+$/, "");
    }
  }

  garden.visualizations.EigenVectorPlayground = EigenVectorPlayground;
  garden.registry.push({
    id: "eigen-vector-playground",
    title: "Eigen Vector Playground",
    create: (context) => new EigenVectorPlayground(context),
  });
})(window.ChaosGarden);
