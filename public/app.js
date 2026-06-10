const canvas = document.querySelector("#llnCanvas");
const ctx = canvas.getContext("2d");

const controls = {
  seed: document.querySelector("#seedInput"),
  probability: document.querySelector("#probabilityInput"),
  trials: document.querySelector("#trialInput"),
  speed: document.querySelector("#speedInput"),
  play: document.querySelector("#playButton"),
  step: document.querySelector("#stepButton"),
  reset: document.querySelector("#resetButton"),
};

const output = {
  probability: document.querySelector("#probabilityValue"),
  trials: document.querySelector("#trialValue"),
  speed: document.querySelector("#speedValue"),
  samples: document.querySelector("#sampleCount"),
  mean: document.querySelector("#meanValue"),
  target: document.querySelector("#targetValue"),
  error: document.querySelector("#errorValue"),
  dots: document.querySelector("#sampleDots"),
};

const state = {
  running: false,
  rng: null,
  maxTrials: 5000,
  probability: 0.5,
  successes: 0,
  samples: 0,
  points: [],
  recent: [],
  animationId: null,
};

const colors = {
  ink: "#17211f",
  muted: "#66716d",
  line: "#d8ded5",
  accent: "#0f7b73",
  gold: "#c7821c",
  success: "#2f8f45",
  miss: "#b94a48",
  panel: "#fbfcf9",
};

function hashSeed(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createRng(seedText) {
  let value = hashSeed(seedText || "chaos-garden");
  return () => {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

function syncControlLabels() {
  state.probability = Number(controls.probability.value);
  state.maxTrials = Number(controls.trials.value);
  output.probability.value = state.probability.toFixed(2);
  output.trials.value = state.maxTrials.toLocaleString();
  output.speed.value = Number(controls.speed.value).toLocaleString();
  output.target.textContent = state.probability.toFixed(3);
}

function resetSimulation() {
  state.running = false;
  state.rng = createRng(controls.seed.value.trim());
  state.successes = 0;
  state.samples = 0;
  state.points = [];
  state.recent = [];
  controls.play.textContent = "Start";
  syncControlLabels();
  render();
}

function addSample() {
  if (state.samples >= state.maxTrials) {
    state.running = false;
    controls.play.textContent = "Start";
    return false;
  }

  const success = state.rng() < state.probability;
  state.samples += 1;
  state.successes += success ? 1 : 0;
  const mean = state.successes / state.samples;

  state.points.push(mean);
  state.recent.push(success);
  if (state.recent.length > 60) {
    state.recent.shift();
  }

  return true;
}

function advance(count) {
  for (let index = 0; index < count; index += 1) {
    if (!addSample()) {
      break;
    }
  }
  render();
}

function drawAxes(plot) {
  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(plot.left, plot.top);
  ctx.lineTo(plot.left, plot.bottom);
  ctx.lineTo(plot.right, plot.bottom);
  ctx.stroke();

  ctx.fillStyle = colors.muted;
  ctx.font = "12px Inter, system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";

  for (let tick = 0; tick <= 4; tick += 1) {
    const value = tick / 4;
    const y = plot.bottom - value * plot.height;
    ctx.strokeStyle = tick === 0 ? colors.line : "rgba(216, 222, 213, 0.72)";
    ctx.beginPath();
    ctx.moveTo(plot.left, y);
    ctx.lineTo(plot.right, y);
    ctx.stroke();
    ctx.fillText(value.toFixed(2), plot.left - 10, y);
  }
}

function drawTarget(plot) {
  const y = plot.bottom - state.probability * plot.height;
  ctx.strokeStyle = colors.gold;
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(plot.left, y);
  ctx.lineTo(plot.right, y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = colors.gold;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.font = "12px Inter, system-ui, sans-serif";
  ctx.fillText(`target ${state.probability.toFixed(2)}`, plot.left + 10, y - 8);
}

function drawHistory(plot) {
  if (state.points.length === 0) {
    ctx.fillStyle = colors.muted;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 15px Inter, system-ui, sans-serif";
    ctx.fillText("Press Start", plot.left + plot.width / 2, plot.top + plot.height / 2);
    return;
  }

  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();

  state.points.forEach((mean, index) => {
    const trial = index + 1;
    const x = plot.left + (trial / state.maxTrials) * plot.width;
    const y = plot.bottom - mean * plot.height;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  const lastMean = state.points[state.points.length - 1];
  const lastX = plot.left + (state.samples / state.maxTrials) * plot.width;
  const lastY = plot.bottom - lastMean * plot.height;

  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.arc(lastX, lastY, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawProgress(plot) {
  const progress = state.samples / state.maxTrials;
  ctx.fillStyle = "rgba(15, 123, 115, 0.12)";
  ctx.fillRect(plot.left, plot.bottom + 10, plot.width * progress, 5);
  ctx.strokeStyle = colors.line;
  ctx.strokeRect(plot.left, plot.bottom + 10, plot.width, 5);

  ctx.fillStyle = colors.muted;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.font = "12px Inter, system-ui, sans-serif";
  ctx.fillText("0", plot.left, plot.bottom + 22);
  ctx.textAlign = "right";
  ctx.fillText(state.maxTrials.toLocaleString(), plot.right, plot.bottom + 22);
}

function drawSamples(plot) {
  const coinSize = Math.max(8, Math.min(16, plot.width / 42));
  const gap = 5;
  const count = Math.min(36, state.recent.length);
  const start = state.recent.length - count;
  const y = plot.top + 12;

  for (let index = 0; index < count; index += 1) {
    const success = state.recent[start + index];
    const x = plot.right - (count - index) * (coinSize + gap);
    ctx.fillStyle = success ? colors.success : colors.miss;
    ctx.beginPath();
    ctx.arc(x, y, coinSize / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderDots() {
  output.dots.innerHTML = "";
  const fragment = document.createDocumentFragment();
  const padded = [...state.recent];
  while (padded.length < 60) {
    padded.unshift(null);
  }

  padded.forEach((sample) => {
    const dot = document.createElement("span");
    dot.className = "sample-dot";
    if (sample === true) dot.classList.add("success");
    if (sample === false) dot.classList.add("miss");
    fragment.appendChild(dot);
  });
  output.dots.appendChild(fragment);
}

function renderMetrics() {
  const mean = state.samples > 0 ? state.successes / state.samples : 0;
  const error = state.samples > 0 ? Math.abs(mean - state.probability) : 0;

  output.samples.textContent = state.samples.toLocaleString();
  output.mean.textContent = mean.toFixed(3);
  output.target.textContent = state.probability.toFixed(3);
  output.error.textContent = error.toFixed(3);
}

function renderCanvas() {
  const rect = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(300, Math.floor(rect.height));

  if (canvas.width !== Math.floor(width * pixelRatio) || canvas.height !== Math.floor(height * pixelRatio)) {
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
  }

  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = colors.panel;
  ctx.fillRect(0, 0, width, height);

  const plot = {
    left: width < 520 ? 46 : 58,
    right: width - 24,
    top: 34,
    bottom: height - 54,
  };
  plot.width = plot.right - plot.left;
  plot.height = plot.bottom - plot.top;

  drawAxes(plot);
  drawTarget(plot);
  drawHistory(plot);
  drawSamples(plot);
  drawProgress(plot);
}

function render() {
  renderMetrics();
  renderDots();
  renderCanvas();
}

function tick() {
  if (state.running) {
    advance(Number(controls.speed.value));
    state.animationId = requestAnimationFrame(tick);
  }
}

controls.play.addEventListener("click", () => {
  state.running = !state.running;
  controls.play.textContent = state.running ? "Pause" : "Start";
  if (state.running) {
    tick();
  }
});

controls.step.addEventListener("click", () => {
  state.running = false;
  controls.play.textContent = "Start";
  advance(1);
});

controls.reset.addEventListener("click", resetSimulation);

[controls.seed, controls.probability, controls.trials].forEach((control) => {
  control.addEventListener("input", resetSimulation);
});

controls.speed.addEventListener("input", syncControlLabels);

new ResizeObserver(renderCanvas).observe(canvas.parentElement);

resetSimulation();
