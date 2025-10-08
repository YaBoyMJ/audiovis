const canvas = document.getElementById("visualizer");
const ctx = canvas.getContext("2d");

let audioCtx, analyser, source;
let dataArray, bufferLength;

const defaultConfig = {
  smoothing: 0.7,
  barCount: 128,
  sensitivity: 1,
  amplification: 1,
  barXOffset: 0,
  barYOffset: 0,
  colorPreset: "solid",
  customColor: "#00aaff",
  squareSize: 8,
  squareSpacing: 2
};

let config = {...defaultConfig};

// --- Responsive canvas ---
function resizeCanvas(){
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  if(canvas.width < 400){ 
    config.barCount = Math.max(16, Math.floor(canvas.width / 5));
    config.squareSize = 4;
    config.squareSpacing = 1;
  } else {
    config.barCount = defaultConfig.barCount;
    config.squareSize = defaultConfig.squareSize;
    config.squareSpacing = defaultConfig.squareSpacing;
  }
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// --- Audio setup ---
navigator.mediaDevices.getUserMedia({audio:true}).then(stream=>{
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  source = audioCtx.createMediaStreamSource(stream);
  source.connect(analyser);
  analyser.fftSize = 1024;
  bufferLength = analyser.frequencyBinCount;
  dataArray = new Uint8Array(bufferLength);
  draw();
});

// --- Colors ---
function getBarColor(i){
  switch(config.colorPreset){
    case "rainbow": return `hsl(${(i/config.barCount)*360},100%,60%)`;
    case "wave": return `hsl(${200+Math.sin(i*0.1+performance.now()/200)*60},100%,60%)`;
    default: return config.customColor || "#00aaff";
  }
}

// --- Draw ---
function draw(){
  requestAnimationFrame(draw);
  analyser.smoothingTimeConstant = config.smoothing;
  analyser.getByteFrequencyData(dataArray);

  ctx.clearRect(0,0,canvas.width,canvas.height);
  const useSquares = document.getElementById("useSquares").checked;

  if(useSquares){
    const {squareSize, squareSpacing} = config;
    const squaresPerRow = Math.ceil(canvas.width / (squareSize + squareSpacing));

    for(let i = 0; i < squaresPerRow; i++){
      const dataIndex = i % config.barCount;
      let value = dataArray[dataIndex] * config.sensitivity * config.amplification;
      const height = Math.min(value, canvas.height); // cap at canvas height

      const x = i * (squareSize + squareSpacing) + config.barXOffset;
      const y = canvas.height - height + config.barYOffset;

      ctx.fillStyle = getBarColor(dataIndex);
      ctx.fillRect(x, y, squareSize, squareSize); // true squares
    }
  } else { // Normal bars
    const barWidth = canvas.width / config.barCount;
    for(let i=0; i<config.barCount; i++){
      let value = dataArray[i] * config.sensitivity * config.amplification;
      const x = i * barWidth + config.barXOffset;
      const y = canvas.height - value + config.barYOffset;
      ctx.fillStyle = getBarColor(i);
      ctx.fillRect(x, y, barWidth, value);
    }
  }
}

// --- Config toggle ---
const toggleConfig = document.getElementById("toggle-config");
const configContent = document.getElementById("config-content");
toggleConfig.addEventListener("click",()=>{
  if(configContent.style.display==="flex"){
    configContent.style.display="none";
  } else {
    configContent.style.display="flex";
  }
});

// --- Config sliders ---
function bindSlider(id, key){
  const slider = document.getElementById(id);
  const valueSpan = document.getElementById(id+"Value");
  slider.addEventListener("input", ()=>{
    config[key] = parseFloat(slider.value);
    valueSpan.textContent = slider.value;
  });
}
bindSlider("smoothing","smoothing");
bindSlider("barCount","barCount");
bindSlider("sensitivity","sensitivity");
bindSlider("amplification","amplification");
bindSlider("barXOffset","barXOffset");
bindSlider("barYOffset","barYOffset");

// --- Color preset ---
const colorPresetSelect = document.getElementById("colorPreset");
colorPresetSelect.addEventListener("change", ()=>{
  config.colorPreset = colorPresetSelect.value;
});

// --- Custom hex color ---
const hexInput = document.getElementById("hexColor");
hexInput.addEventListener("input", ()=>{
  config.customColor = hexInput.value;
});

// --- Reset config ---
const resetBtn = document.getElementById("reset-config");
resetBtn.addEventListener("click", ()=>{
  config = {...defaultConfig};
  document.getElementById("smoothing").value = config.smoothing;
  document.getElementById("smoothingValue").textContent = config.smoothing;
  document.getElementById("barCount").value = config.barCount;
  document.getElementById("barCountValue").textContent = config.barCount;
  document.getElementById("sensitivity").value = config.sensitivity;
  document.getElementById("sensitivityValue").textContent = config.sensitivity;
  document.getElementById("amplification").value = config.amplification;
  document.getElementById("amplificationValue").textContent = config.amplification;
  document.getElementById("barXOffset").value = config.barXOffset;
  document.getElementById("barXOffsetValue").textContent = config.barXOffset;
  document.getElementById("barYOffset").value = config.barYOffset;
  document.getElementById("barYOffsetValue").textContent = config.barYOffset;
  colorPresetSelect.value = config.colorPreset;
  hexInput.value = config.customColor;
  document.getElementById("useSquares").checked = false;
});
