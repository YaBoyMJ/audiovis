const canvas = document.getElementById("visualizer");
const ctx = canvas.getContext("2d");
const configButton = document.getElementById("configButton");
const configMenu = document.getElementById("configMenu");
const useSquaresCheckbox = document.getElementById("useSquares");
const resetButton = document.getElementById("resetButton");

// resize canvas dynamically
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

let config = {
  barCount: 48, // fewer bars = big performance boost
  barWidth: 8,
  amplification: 1.6,
  smoothing: 0.7,
  color: "#00ffaa",
  useSquares: false,
  xOffset: 0,
  yOffset: 0
};

let audioCtx, analyser, source, dataArray, bufferLength;
let animationId = null;
let lastFrame = 0;
const fpsCap = 30; // cap to 30 FPS for Pi performance

async function setupAudio() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256; // lower FFT size = fewer bins = faster
  bufferLength = analyser.frequencyBinCount;
  dataArray = new Uint8Array(bufferLength);

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  source = audioCtx.createMediaStreamSource(stream);
  source.connect(analyser);
  draw();
}

function draw(now = 0) {
  animationId = requestAnimationFrame(draw);

  // FPS cap
  if (now - lastFrame < 1000 / fpsCap) return;
  lastFrame = now;

  analyser.getByteFrequencyData(dataArray);
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const barSpacing = width / config.barCount;
  const barWidth = config.barWidth;
  const offsetX = config.xOffset;
  const offsetY = config.yOffset;
  const amp = config.amplification;
  const hue = config.color;

  // Batch all draw calls for speed
  ctx.beginPath();
  ctx.fillStyle = hue;

  for (let i = 0; i < config.barCount; i++) {
    const index = Math.floor((i / config.barCount) * bufferLength);
    const value = dataArray[index];
    const barHeight = (value / 255) * height * 0.5 * amp;

    const x = i * barSpacing + offsetX;
    const y = height / 2 - barHeight / 2 + offsetY;

    if (config.useSquares) {
      // draw stacked squares for effect
      const squareSize = barWidth;
      const numSquares = Math.floor(barHeight / squareSize);
      for (let j = 0; j < numSquares; j++) {
        const sy = height / 2 - j * squareSize - offsetY;
        ctx.rect(x, sy, squareSize, squareSize);
      }
    } else {
      ctx.rect(x, y, barWidth, barHeight);
    }
  }
  ctx.fill();
}

// Config UI listeners
configButton.addEventListener("click", () => {
  configMenu.classList.toggle("open");
});

document.getElementById("barCount").addEventListener("input", (e) => {
  config.barCount = +e.target.value;
});
document.getElementById("amplification").addEventListener("input", (e) => {
  config.amplification = +e.target.value;
});
document.getElementById("smoothing").addEventListener("input", (e) => {
  config.smoothing = +e.target.value;
  if (analyser) analyser.smoothingTimeConstant = config.smoothing;
});
document.getElementById("color").addEventListener("input", (e) => {
  config.color = e.target.value;
});
document.getElementById("xOffset").addEventListener("input", (e) => {
  config.xOffset = +e.target.value;
});
document.getElementById("yOffset").addEventListener("input", (e) => {
  config.yOffset = +e.target.value;
});
useSquaresCheckbox.addEventListener("change", (e) => {
  config.useSquares = e.target.checked;
});
resetButton.addEventListener("click", () => {
  config = {
    barCount: 48,
    barWidth: 8,
    amplification: 1.6,
    smoothing: 0.7,
    color: "#00ffaa",
    useSquares: false,
    xOffset: 0,
    yOffset: 0
  };
  if (analyser) analyser.smoothingTimeConstant = config.smoothing;
  document.querySelectorAll("#configMenu input").forEach(inp => {
    if (inp.type === "range") inp.value = config[inp.id];
    if (inp.type === "color") inp.value = config.color;
  });
  useSquaresCheckbox.checked = false;
});

setupAudio();
