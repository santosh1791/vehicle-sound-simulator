/**
 * Acoustic Visualizer & HUD Engine
 * Purely audio-driven telemetry and waveform visualization (Zero vehicle images).
 * Displays real-time oscilloscope waveform, frequency spectrum bars,
 * tachometer sweep, and backfire flash pulses.
 */

class AudioHUDVisualizer {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.ctx = canvasElement.getContext("2d");
    this.analyser = null;
    this.rafId = null;

    // Buffer arrays
    this.dataArray = null;
    this.freqArray = null;
    this.bufferLength = 0;

    // Visual State
    this.flashAlpha = 0;
    this.telemetry = {
      rpm: 0,
      redline: 8000,
      idle: 1000,
      gear: 1,
      speedKmh: 0,
      boostBar: 0,
      throttle: 0,
      brake: 0,
      isRevLimiting: false,
      isRunning: false
    };

    this.resizeCanvas();
    window.addEventListener("resize", () => this.resizeCanvas());
  }

  resizeCanvas() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = (rect.width || 360) * dpr;
    this.canvas.height = (rect.height || 220) * dpr;
    this.ctx.scale(dpr, dpr);
    this.displayWidth = rect.width || 360;
    this.displayHeight = rect.height || 220;
  }

  setAnalyser(analyserNode) {
    this.analyser = analyserNode;
    this.bufferLength = analyserNode.frequencyBinCount;
    this.dataArray = new Uint8Array(this.bufferLength);
    this.freqArray = new Uint8Array(this.bufferLength);
  }

  updateTelemetry(telemetry) {
    this.telemetry = telemetry;
  }

  triggerBackfireFlash(intensity = 0.8) {
    this.flashAlpha = Math.min(1.0, this.flashAlpha + intensity * 0.7);
  }

  start() {
    if (this.rafId) return;

    const render = () => {
      this.draw();
      this.rafId = requestAnimationFrame(render);
    };
    this.rafId = requestAnimationFrame(render);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.displayWidth;
    const h = this.displayHeight;

    ctx.clearRect(0, 0, w, h);

    // Background Gradient (Dark Acoustic Chamber)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "rgba(10, 14, 22, 0.95)");
    bgGrad.addColorStop(1, "rgba(5, 7, 12, 0.98)");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Grid Lines (Acoustic Oscilloscope Grid)
    ctx.strokeStyle = "rgba(40, 60, 90, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 20; x < w; x += 30) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 20; y < h; y += 30) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // If analyser is not active, render calm standby line
    if (!this.analyser || !this.telemetry.isRunning) {
      this.drawStandbyWave(ctx, w, h);
      return;
    }

    this.analyser.getByteTimeDomainData(this.dataArray);
    this.analyser.getByteFrequencyData(this.freqArray);

    // 1. Draw Real-time Frequency Spectrum Bars in Background
    this.drawSpectrumBars(ctx, w, h);

    // 2. Draw Real-time Oscilloscope Combustion Waveform
    this.drawCombustionWaveform(ctx, w, h);

    // 3. Backfire Explosion Flash
    if (this.flashAlpha > 0.01) {
      const flashGrad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 1.5);
      flashGrad.addColorStop(0, `rgba(255, 120, 30, ${this.flashAlpha * 0.4})`);
      flashGrad.addColorStop(0.5, `rgba(255, 50, 0, ${this.flashAlpha * 0.25})`);
      flashGrad.addColorStop(1, "rgba(255, 0, 0, 0)");
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, w, h);
      this.flashAlpha *= 0.88; // decay
    }

    // 4. Rev Limiter Stutter Glow Warning
    if (this.telemetry.isRevLimiting) {
      ctx.strokeStyle = "rgba(255, 30, 60, 0.7)";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    }
  }

  drawStandbyWave(ctx, w, h) {
    ctx.strokeStyle = "rgba(0, 230, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const midY = h / 2;
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    ctx.fillStyle = "rgba(160, 190, 220, 0.5)";
    ctx.font = "11px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("ACOUSTIC TELEMETRY • STANDBY (ENGINE OFF)", w / 2, midY - 14);
  }

  drawSpectrumBars(ctx, w, h) {
    const bars = 48;
    const barWidth = (w - (bars * 2)) / bars;
    const step = Math.floor(this.bufferLength / bars / 2.5);

    for (let i = 0; i < bars; i++) {
      const freqVal = this.freqArray[i * step] || 0;
      const barHeight = (freqVal / 255) * (h * 0.55);

      const x = i * (barWidth + 2) + 2;
      const y = h - barHeight;

      // Color from deep blue to aggressive amber/crimson on high frequencies
      const ratio = i / bars;
      let barColor;
      if (this.telemetry.isRevLimiting) {
        barColor = `rgba(255, ${Math.floor(40 + (1 - ratio) * 60)}, 40, 0.5)`;
      } else {
        barColor = `rgba(${Math.floor(20 + ratio * 220)}, ${Math.floor(180 - ratio * 80)}, 255, 0.45)`;
      }

      ctx.fillStyle = barColor;
      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }

  drawCombustionWaveform(ctx, w, h) {
    ctx.beginPath();
    ctx.lineWidth = 2.5;

    // Glowing dynamic color based on RPM and throttle
    const rpmRatio = this.telemetry.rpm / (this.telemetry.redline || 8000);
    if (this.telemetry.isRevLimiting) {
      ctx.strokeStyle = "#ff2244";
      ctx.shadowColor = "#ff0033";
      ctx.shadowBlur = 12;
    } else if (rpmRatio > 0.8) {
      ctx.strokeStyle = "#ff9900";
      ctx.shadowColor = "#ff6600";
      ctx.shadowBlur = 8;
    } else {
      ctx.strokeStyle = "#00f0ff";
      ctx.shadowColor = "#00c0ff";
      ctx.shadowBlur = 6;
    }

    const sliceWidth = w / this.bufferLength;
    let x = 0;

    for (let i = 0; i < this.bufferLength; i++) {
      const v = this.dataArray[i] / 128.0; // 0.0 to 2.0
      const y = (v * h) / 2;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      x += sliceWidth;
    }

    ctx.stroke();
    ctx.shadowBlur = 0; // reset
  }
}

// Export
window.AudioHUDVisualizer = AudioHUDVisualizer;
