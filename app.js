// Wait for the DOM to be fully loaded before running
window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("visualizer");
  const ctx = canvas.getContext("2d");
  const configButton = document.getElementById("configButton");
  const configMenu = document.getElementById("configMenu");
  const useSquaresCheckbox = document.getElementById("useSquares");
  const resetButton = document.getElementById("resetButton");

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  let config = {
    barCount: 48,
    barWidth: 8,
    amplification: 1.6,
    smoothing: 0.7,
    color: "#00ffaa",
    useSquares: false,
    xOffset: 0,
    yOffset: 0
  };

  let audioCtx, analyser, dataArray, bufferLength;
  let lastFrame = 0;
  const fpsCap = 30;

  async function setupAudio() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    bufferLength = analyser.frequencyBinCount;
    dataArray = new Uint8Array(bufferLength);

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    draw();
  }

  function draw(now = 0) {
    requestAnimationFrame(draw);
    if (now - lastFrame < 1000 / fpsCap) return;
    lastFrame = now;

    analyser.getByteFrequencyData(dataArray);
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const barSpacing = w / config.barCount;
    ctx.beginPath();
    ctx.fillStyle = config.color;

    for (let i = 0; i < config.barCount; i++) {
      const val = dataArray[Math.floor((i / config.barCount) * bufferLength)];
      const bh = (val / 255) * h * 0.5 * config.amplification;
      const x = i * barSpacing + config.xOffset;
      const y = h / 2 - bh / 2 + config.yOffset;

      if (config.useSquares) {
        const sq = config.barWidth;
        const numSq = Math.floor(bh / sq);
        for (let j = 0; j < numSq; j++) {
          const sy = h / 2 - j * sq - config.yOffset;
          ctx.rect(x, sy, sq, sq);
        }
      } else {
        ctx.rect(x, y, config.barWidth, bh);
      }
    }
    ctx.fill();
  }

  // UI Controls
  configButton.addEventListener("click", () => {
    configMenu.classList.toggle("open");
  });

  ["barCount", "amplification", "smoothing", "color", "xOffset", "yOffset"].forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener("input", e => {
      const val = e.target.type === "range" ? +e.target.value : e.target.value;
      config[id] = val;
      if (id === "smoothing" && analyser)
        analyser.smoothingTimeConstant = config.smoothing;
    });
  });

  useSquaresCheckbox.addEventListener("change", e => {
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
    document.getElementById("barCount").value = config.barCount;
    document.getElementById("amplification").value = config.amplification;
    document.getElementById("smoothing").value = config.smoothing;
    document.getElementById("color").value = config.color;
    document.getElementById("xOffset").value = config.xOffset;
    document.getElementById("yOffset").value = config.yOffset;
    useSquaresCheckbox.checked = false;
  });

  setupAudio();
});
