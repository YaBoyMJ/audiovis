const canvas = document.getElementById("visualizer");
const ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const configButton = document.getElementById("configButton");
const configMenu = document.getElementById("configMenu");
const resetButton = document.getElementById("resetButton");

let config = {
  sensitivity: 1.0,
  amplification: 1.0,
  smoothing: 0.8,
  barCount: 64,
  color: "#00ffcc",
  useSquares: false,
  xOffset: 0,
  yOffset: 0
};

// Toggle menu
configButton.addEventListener("click", () => configMenu.classList.toggle("hidden"));

// Reset button
resetButton.addEventListener("click", () => {
  config = {
    sensitivity: 1.0,
    amplification: 1.0,
    smoothing: 0.8,
    barCount: 64,
    color: "#00ffcc",
    useSquares: false,
    xOffset: 0,
    yOffset: 0
  };
  document.querySelectorAll("input").forEach(i => {
    if (i.type === "range" || i.type === "number") {
      i.value = config[i.id] || i.value;
    } else if (i.type === "checkbox") {
      i.checked = config[i.id];
    } else if (i.type === "color") {
      i.value = config.color;
    }
  });
  updateLabels();
});

// Link sliders
function link(id, prop) {
  const el = document.getElementById(id);
  const label = document.getElementById(id + "Value");
  if (!el) return;
  el.addEventListener("input", () => {
    config[prop] = el.type === "checkbox" ? el.checked :
                   el.type === "color" ? el.value : parseFloat(el.value);
    if (label) label.textContent = el.value;
  });
}
["sensitivity","amplification","smoothing","barCount","xOffset","yOffset"].forEach(v=>link(v,v));
link("useSquares","useSquares");
link("colorPicker","color");

function updateLabels() {
  ["sensitivity","amplification","smoothing","barCount","xOffset","yOffset"].forEach(v=>{
    const el = document.getElementById(v);
    const label = document.getElementById(v+"Value");
    if (el && label) label.textContent = el.value;
  });
}
updateLabels();

// Audio
navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
  const audioCtx = new AudioContext();
  const src = audioCtx.createMediaStreamSource(stream);
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 512;
  src.connect(analyser);

  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);

  function animate() {
    requestAnimationFrame(animate);
    analyser.smoothingTimeConstant = config.smoothing;
    analyser.getByteFrequencyData(dataArray);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const barWidth = canvas.width / config.barCount; // always fill screen
    let x = config.xOffset;
    const color = config.color;

    for (let i = 0; i < config.barCount; i++) {
      const val = dataArray[Math.floor((i / config.barCount) * bufferLength)];
      const barHeight = (val * config.sensitivity) ** config.amplification * 0.01;
      const height = Math.min(barHeight, canvas.height);
      const y = canvas.height - height + config.yOffset;

      ctx.fillStyle = color;
      if (config.useSquares) {
        const squareSize = Math.max(2, barWidth * 0.6);
        for (let j = 0; j < height; j += squareSize + 2) {
          ctx.fillRect(x, y + j, squareSize, squareSize);
        }
      } else {
        ctx.fillRect(x, y, barWidth - 1, height);
      }
      x += barWidth;
    }
  }
  animate();
}).catch(err => console.error(err));

window.addEventListener("resize", () => {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
});
