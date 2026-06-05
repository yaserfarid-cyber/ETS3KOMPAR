const condition = document.getElementById("condition");
const sampleCount = document.getElementById("sampleCount");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const clearBtn = document.getElementById("clearBtn");
const convertBtn = document.getElementById("convertBtn");
const adcManual = document.getElementById("adcManual");
const convertResult = document.getElementById("convertResult");

const sysEl = document.getElementById("sys");
const diaEl = document.getElementById("dia");
const pulseEl = document.getElementById("pulse");
const mapEl = document.getElementById("map");
const adcEl = document.getElementById("adc");
const signalEl = document.getElementById("signal");
const resultStatus = document.getElementById("resultStatus");
const historyBody = document.getElementById("historyBody");
const heroStatus = document.getElementById("heroStatus");

const canvas = document.getElementById("chart");
const ctx = canvas.getContext("2d");

let timer = null;
let pressureWave = [];
let indexWave = 0;

function rand(min, max) {
  return Math.round(min + Math.random() * (max - min));
}

function scenario(type) {
  if (type === "stable") {
    return { sys: rand(106, 119), dia: rand(68, 79), pulse: rand(64, 82) };
  }

  if (type === "medium") {
    return { sys: rand(120, 139), dia: rand(80, 89), pulse: rand(74, 92) };
  }

  return { sys: rand(140, 169), dia: rand(90, 110), pulse: rand(85, 108) };
}

function mapPressure(sys, dia) {
  return Math.round((sys + (2 * dia)) / 3);
}

function adcToVoltage(adc) {
  return (adc / 1023) * 3.3;
}

function voltageToPressure(voltage) {
  const value = ((voltage - 0.18) / 2.9) * 230;
  return Math.max(0, Math.round(value));
}

function pressureToAdc(pressure) {
  const voltage = 0.18 + (pressure / 230) * 2.9;
  return Math.max(0, Math.min(1023, Math.round((voltage / 3.3) * 1023)));
}

function classify(sys, dia) {
  if (sys < 120 && dia < 80) {
    return {
      label: "Normal",
      message: "Hasil normal. Tekanan darah berada pada rentang stabil.",
      className: "good"
    };
  }

  if (sys < 140 || dia < 90) {
    return {
      label: "Perhatian",
      message: "Hasil perlu perhatian. Tekanan darah mulai meningkat.",
      className: "warn"
    };
  }

  return {
    label: "Tinggi",
    message: "Hasil tinggi. Tekanan darah berada pada rentang hipertensi.",
    className: "bad"
  };
}

function sensorWave(data) {
  const middle = (data.sys + data.dia) / 2;
  const pulse = Math.sin(indexWave / 2.8) * 8;
  const drift = Math.sin(indexWave / 16) * 5;
  const noise = (Math.random() - 0.5) * 4;

  indexWave++;
  return Math.max(0, Math.round(middle + pulse + drift + noise));
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const pad = 42;
  const width = canvas.width - pad * 2;
  const height = canvas.height - pad * 2;

  ctx.strokeStyle = "#d9e2ec";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i++) {
    const y = pad + (height / 5) * i;
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(canvas.width - pad, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#708197";
  ctx.font = "14px Arial";
  ctx.fillText("Realtime Pressure Wave", pad, 25);

  if (pressureWave.length < 2) return;

  ctx.strokeStyle = "#0f766e";
  ctx.lineWidth = 3;
  ctx.beginPath();

  pressureWave.forEach((point, i) => {
    const x = pad + (i / (pressureWave.length - 1)) * width;
    const y = pad + height - (point / 180) * height;

    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();
}

function addHistory(data, status) {
  const now = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });

  if (historyBody.children.length === 1 && historyBody.innerText.includes("Belum ada data")) {
    historyBody.innerHTML = "";
  }

  const row = document.createElement("tr");
  row.innerHTML = `
    <td>${now}</td>
    <td>${data.sys}/${data.dia} mmHg</td>
    <td>${data.pulse} bpm</td>
    <td>${status.label}</td>
  `;

  historyBody.prepend(row);

  while (historyBody.children.length > 10) {
    historyBody.removeChild(historyBody.lastChild);
  }
}

function updateDashboard() {
  const data = scenario(condition.value);
  const pressure = sensorWave(data);
  const adc = pressureToAdc(pressure);
  const signalMv = Math.round(adcToVoltage(adc) * 1000);
  const map = mapPressure(data.sys, data.dia);
  const status = classify(data.sys, data.dia);

  sysEl.textContent = data.sys;
  diaEl.textContent = data.dia;
  pulseEl.textContent = data.pulse;
  mapEl.textContent = map;
  adcEl.textContent = adc;
  signalEl.textContent = signalMv;

  resultStatus.textContent = status.message;
  resultStatus.className = `result-status ${status.className}`;
  heroStatus.textContent = status.label;

  pressureWave.push(pressure);
  const maxSamples = Math.max(5, Math.min(30, Number(sampleCount.value || 12))) * 4;
  if (pressureWave.length > maxSamples) {
    pressureWave.shift();
  }

  addHistory(data, status);
  draw();
}

function start() {
  stop();
  updateDashboard();
  timer = setInterval(updateDashboard, 700);
}

function stop() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function clearAll() {
  stop();
  pressureWave = [];
  indexWave = 0;

  sysEl.textContent = "---";
  diaEl.textContent = "---";
  pulseEl.textContent = "--";
  mapEl.textContent = "--";
  adcEl.textContent = "--";
  signalEl.textContent = "--";
  heroStatus.textContent = "Ready";
  resultStatus.textContent = "Belum ada pembacaan.";
  resultStatus.className = "result-status";
  historyBody.innerHTML = `<tr><td colspan="4">Belum ada data.</td></tr>`;
  draw();
}

function convertManual() {
  const adc = Number(adcManual.value);

  if (Number.isNaN(adc) || adc < 0 || adc > 1023) {
    convertResult.textContent = "Nilai ADC harus dari 0 sampai 1023.";
    return;
  }

  const voltage = adcToVoltage(adc);
  const pressure = voltageToPressure(voltage);
  convertResult.textContent = `ADC ${adc} ≈ ${voltage.toFixed(2)} V ≈ ${pressure} mmHg.`;
}

startBtn.addEventListener("click", start);
stopBtn.addEventListener("click", stop);
clearBtn.addEventListener("click", clearAll);
convertBtn.addEventListener("click", convertManual);

draw();
