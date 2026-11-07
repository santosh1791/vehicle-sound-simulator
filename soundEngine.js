/**
 * Vehicle Sound Simulation & Dynamics Engine (Web Audio API)
 * High-fidelity Hybrid Granular + Procedural Road Acoustics
 * Features:
 * - Real Road Load Dynamics: Curb Weight + 75 kg Driver Load (1 Person)
 * - Aerodynamic Drag (Cd, Frontal Area) & Rolling Resistance
 * - Load-dependent BMEP Cylinder Combustion Pressure & Helmholtz Airbox Roar
 * - Granular Sample Playback blended with procedural harmonic physics
 * - Starter crank, turbo spool, blow-off valve flutter, rev limiter, and overrun pops
 */

class VehicleSoundEngine {
  constructor() {
    this.audioCtx = null;
    this.isInitialized = false;
    this.isRunning = false;
    this.isStarting = false;

    // Vehicle Configuration
    this.vehicle = null;

    // Physical State (Road Load & Vehicle Dynamics)
    this.rpm = 0;
    this.targetRpm = 0;
    this.throttle = 0; // 0.0 to 1.0
    this.brake = 0; // 0.0 to 1.0
    this.currentGear = 1;
    this.speedKmh = 0;
    this.engineLoad = 0; // 0.0 (idle/coast) to 1.0 (full road load under driver mass & aero)
    this.aeroDragN = 0;
    this.boostBar = 0;
    this.isRevLimiting = false;
    this.limiterTimer = 0;
    this.lastThrottle = 0;
    this.shiftCooldown = 0;
    this.driveMode = "drive"; // "drive" or "neutral"
    this.isCruiseHolding = false;
    this.cruiseTargetRpm = 0;
    this.cruiseTargetSpeed = 0;
    this.airSoundEnabled = false; // false = Raw Engine Sound, true = Real-World Air & Road Sound

    // Granular Audio Sample Buffer Cache
    this.sampleBuffer = null;
    this.sampleSource = null;
    this.sampleGain = null;
    this.sampleLoaded = false;
    this.sampleLoading = false;

    // Audio Graph Nodes
    this.masterGain = null;
    this.limiterNode = null;
    this.analyser = null;

    // Engine Harmonic Nodes
    this.fundamentalOsc = null;
    this.subOsc = null;
    this.harmonic2Osc = null;
    this.harmonic3Osc = null;
    this.engineGain = null;
    this.distortionNode = null;
    this.exhaustFilter = null;
    this.intakeFilter = null;
    this.roughnessLfo = null;
    this.roughnessGain = null;

    // Load-Dependent Acoustic Resonators (BMEP & Airbox)
    this.bmepBassFilter = null; // Cylinder pressure thrust under load
    this.airboxResonator = null; // Helmholtz induction roar
    this.airboxGain = null;

    // Road Surface & Airflow Acoustics
    this.noiseNode = null;
    this.noiseFilter = null;
    this.noiseGain = null;
    this.roadRumbleNode = null;
    this.roadRumbleFilter = null;
    this.roadRumbleGain = null;

    // Forced Induction Nodes
    this.turboOsc = null;
    this.turboGain = null;
    this.turboNoise = null;
    this.turboNoiseFilter = null;
    this.turboNoiseGain = null;
    this.superchargerOsc = null;
    this.superchargerGain = null;

    // Brake Acoustics
    this.brakeNoiseNode = null;
    this.brakeNoiseFilter = null;
    this.brakeNoiseGain = null;

    // Animation / Physics Loop
    this.rafId = null;
    this.lastTimestamp = performance.now();

    // Callbacks for UI updates
    this.onTelemetryUpdate = null;
    this.onStateChange = null;
    this.onBackfire = null;
  }

  /**
   * Initialize AudioContext on user gesture
   */
  async init() {
    if (this.isInitialized && this.audioCtx) {
      if (this.audioCtx.state === "suspended") {
        await this.audioCtx.resume();
      }
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioContextClass({ latencyHint: "interactive" });

    // Dynamics Compressor to prevent clipping while allowing massive transients
    this.limiterNode = this.audioCtx.createDynamicsCompressor();
    this.limiterNode.threshold.setValueAtTime(-3, this.audioCtx.currentTime);
    this.limiterNode.knee.setValueAtTime(6, this.audioCtx.currentTime);
    this.limiterNode.ratio.setValueAtTime(14, this.audioCtx.currentTime);
    this.limiterNode.attack.setValueAtTime(0.002, this.audioCtx.currentTime);
    this.limiterNode.release.setValueAtTime(0.05, this.audioCtx.currentTime);

    // High-resolution Analyser for Oscilloscope & Spectrum
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.8;

    // Master Output
    this.masterGain = this.audioCtx.createGain();
    this.masterGain.gain.setValueAtTime(0.9, this.audioCtx.currentTime);

    this.limiterNode.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.audioCtx.destination);

    this.isInitialized = true;
  }

  /**
   * Load Vehicle & Preload Granular Audio Track
   */
  async loadVehicle(vehicle) {
    this.stopEngine();

    this.vehicle = vehicle;
    this.rpm = 0;
    this.targetRpm = 0;
    this.throttle = 0;
    this.brake = 0;
    this.currentGear = 1;
    this.speedKmh = 0;
    this.engineLoad = 0;
    this.aeroDragN = 0;
    this.boostBar = 0;
    this.isRevLimiting = false;
    this.isCruiseHolding = false;
    this.cruiseTargetRpm = 0;
    this.cruiseTargetSpeed = 0;

    // Preload Granular Sample
    this.sampleLoaded = false;
    this.sampleBuffer = null;
    if (vehicle.audioSample) {
      this.loadAudioSample(vehicle.audioSample);
    }

    if (this.onTelemetryUpdate) {
      this.onTelemetryUpdate(this.getTelemetry());
    }
  }

  /**
   * Fetch and decode authentic recorded audio sample into memory
   */
  async loadAudioSample(url) {
    if (this.sampleLoading) return;
    this.sampleLoading = true;

    try {
      if (!this.audioCtx) await this.init();
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const arrayBuffer = await response.arrayBuffer();
      this.sampleBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
      this.sampleLoaded = true;
      console.log(`[AudioEngine] Granular sample loaded: ${url}`);

      // If engine is already running, dynamically hook up sampleSource!
      if (this.isRunning && !this.sampleSource && this.audioCtx) {
        const t = this.audioCtx.currentTime;
        this.sampleSource = this.audioCtx.createBufferSource();
        this.sampleSource.buffer = this.sampleBuffer;
        this.sampleSource.loop = true;
        this.sampleGain = this.audioCtx.createGain();
        this.sampleGain.gain.setValueAtTime(0.4, t);
        const baseRpm = this.vehicle.baseSampleRpm || 5000;
        this.sampleSource.playbackRate.setValueAtTime(Math.max(0.4, this.rpm / baseRpm), t);
        this.sampleSource.connect(this.sampleGain);
        this.sampleGain.connect(this.limiterNode);
        this.sampleSource.start(t);
      }
    } catch (err) {
      console.warn(`[AudioEngine] Could not load sample ${url}, using enhanced procedural road synthesis.`, err);
      this.sampleLoaded = false;
      this.sampleBuffer = null;
    } finally {
      this.sampleLoading = false;
    }
  }

  /**
   * Distortion curve for combustion chamber non-linear saturation
   */
  makeDistortionCurve(amount = 25) {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  createNoiseBuffer() {
    const bufferSize = this.audioCtx.sampleRate * 2;
    const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  getFundamentalFreq(rpm) {
    if (!this.vehicle) return 50;
    const revsPerSec = Math.max(10, rpm) / 60;

    if (this.vehicle.twoStroke) {
      return revsPerSec * this.vehicle.cylinderCount * this.vehicle.baseTone;
    }

    if (this.vehicle.engineType === "rotary-4") {
      return revsPerSec * 4 * 1.5 * this.vehicle.baseTone;
    }

    if (this.vehicle.engineType === "scooter-single") {
      // Single-cylinder commuter scooter (Activa): Primary audible exhaust pulse + crankshaft harmonic
      return revsPerSec * 2.0 * (this.vehicle.baseTone || 1.0);
    }

    // Standard 4-stroke: (RPM / 60) * (Cylinders / 2)
    return revsPerSec * (this.vehicle.cylinderCount / 2) * this.vehicle.baseTone;
  }

  /**
   * Start Engine: starter motor crank & flare
   */
  async startEngine() {
    if (!this.vehicle || this.isRunning || this.isStarting) return;
    await this.init();

    this.isStarting = true;
    if (this.onStateChange) this.onStateChange("starting");

    const t = this.audioCtx.currentTime;

    // ACG SILENT START (Modern Honda Activa eSP Technology)
    if (this.vehicle.silentStart) {
      const acgOsc = this.audioCtx.createOscillator();
      const acgGain = this.audioCtx.createGain();
      acgOsc.type = "sine";
      acgOsc.frequency.setValueAtTime(45, t);
      acgOsc.frequency.linearRampToValueAtTime(115, t + 0.32);
      acgGain.gain.setValueAtTime(0.12, t);
      acgGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

      acgOsc.connect(acgGain);
      acgGain.connect(this.limiterNode);
      acgOsc.start(t);
      acgOsc.stop(t + 0.35);

      setTimeout(() => {
        if (!this.isStarting) return;
        this.buildAudioGraph();
        this.isRunning = true;
        this.isStarting = false;
        this.rpm = this.vehicle.idleRpm;
        this.targetRpm = this.vehicle.idleRpm;
        if (this.onStateChange) this.onStateChange("running");
        this.startPhysicsLoop();
      }, 350);
      return;
    }

    // Starter motor sound (Conventional Vehicles)
    const starterOsc = this.audioCtx.createOscillator();
    const starterGain = this.audioCtx.createGain();
    const starterFilter = this.audioCtx.createBiquadFilter();

    starterOsc.type = "sawtooth";
    starterOsc.frequency.setValueAtTime(32, t);
    starterOsc.frequency.linearRampToValueAtTime(38, t + 0.8);

    const crankLfo = this.audioCtx.createOscillator();
    const crankLfoGain = this.audioCtx.createGain();
    crankLfo.frequency.setValueAtTime(14, t);
    crankLfoGain.gain.setValueAtTime(0.6, t);
    crankLfo.connect(starterGain.gain);

    starterFilter.type = "bandpass";
    starterFilter.frequency.setValueAtTime(280, t);
    starterFilter.Q.setValueAtTime(2.5, t);

    starterGain.gain.setValueAtTime(0.25, t);
    starterGain.gain.linearRampToValueAtTime(0.35, t + 0.6);
    starterGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1);

    starterOsc.connect(starterFilter);
    starterFilter.connect(starterGain);
    starterGain.connect(this.limiterNode);

    starterOsc.start(t);
    crankLfo.start(t);
    starterOsc.stop(t + 1.15);
    crankLfo.stop(t + 1.15);

    setTimeout(() => {
      if (!this.isStarting) return;

      this.buildAudioGraph();
      this.isRunning = true;
      this.isStarting = false;

      // Ignition catch flare
      const flareRpm = Math.min(this.vehicle.redlineRpm * 0.35, this.vehicle.idleRpm * 2.2);
      this.rpm = flareRpm;
      this.targetRpm = this.vehicle.idleRpm;

      this.triggerBackfire(0.7, 180);

      if (this.onStateChange) this.onStateChange("running");
      this.startPhysicsLoop();
    }, 950);
  }

  /**
   * Build Synthesis Graph with Road Load Resonators & Granular Blending
   */
  buildAudioGraph() {
    const t = this.audioCtx.currentTime;

    // Harmonic Oscillators
    this.fundamentalOsc = this.audioCtx.createOscillator();
    this.subOsc = this.audioCtx.createOscillator();
    this.harmonic2Osc = this.audioCtx.createOscillator();
    this.harmonic3Osc = this.audioCtx.createOscillator();

    // Waveform selection based on acoustic character
    if (this.vehicle.engineType === "scooter-single") {
      // Honda Activa muffled single-cylinder commuter putter
      this.fundamentalOsc.type = "triangle";
      this.subOsc.type = "triangle";
      this.harmonic2Osc.type = "sawtooth";
      this.harmonic3Osc.type = "sine";
    } else if (this.vehicle.engineType === "f1-v10" || this.vehicle.twoStroke) {
      this.fundamentalOsc.type = "sawtooth";
      this.subOsc.type = "triangle";
      this.harmonic2Osc.type = "sawtooth";
      this.harmonic3Osc.type = "sine";
    } else if (this.vehicle.engineType.includes("v-twin") || this.vehicle.engineType.includes("crossplane")) {
      this.fundamentalOsc.type = "sawtooth";
      this.subOsc.type = "sawtooth";
      this.harmonic2Osc.type = "triangle";
      this.harmonic3Osc.type = "sine";
    } else {
      this.fundamentalOsc.type = "sawtooth";
      this.subOsc.type = "triangle";
      this.harmonic2Osc.type = "sawtooth";
      this.harmonic3Osc.type = "triangle";
    }

    const fundGain = this.audioCtx.createGain();
    const subGain = this.audioCtx.createGain();
    const h2Gain = this.audioCtx.createGain();
    const h3Gain = this.audioCtx.createGain();

    if (this.vehicle.engineType === "scooter-single") {
      fundGain.gain.setValueAtTime(0.65, t);
      subGain.gain.setValueAtTime(0.45, t);
      h2Gain.gain.setValueAtTime(0.35, t);
      h3Gain.gain.setValueAtTime(0.2, t);
    } else {
      fundGain.gain.setValueAtTime(0.7, t);
      subGain.gain.setValueAtTime(0.5, t);
      h2Gain.gain.setValueAtTime(0.35, t);
      h3Gain.gain.setValueAtTime(0.2, t);
    }

    // Firing Roughness LFO
    this.roughnessLfo = this.audioCtx.createOscillator();
    this.roughnessGain = this.audioCtx.createGain();
    this.roughnessLfo.frequency.setValueAtTime(12, t);
    this.roughnessGain.gain.setValueAtTime(this.vehicle.roughness * 0.35, t);
    this.roughnessLfo.connect(this.roughnessGain);

    const combustionMixer = this.audioCtx.createGain();

    this.fundamentalOsc.connect(fundGain);
    this.subOsc.connect(subGain);
    this.harmonic2Osc.connect(h2Gain);
    this.harmonic3Osc.connect(h3Gain);

    fundGain.connect(combustionMixer);
    subGain.connect(combustionMixer);
    h2Gain.connect(combustionMixer);
    h3Gain.connect(combustionMixer);

    this.roughnessGain.connect(combustionMixer.gain);

    // Non-linear cylinder saturation (low for commuter scooter, high for race engines)
    const satAmount = this.vehicle.engineType === "scooter-single" ? 6 : 22;
    this.distortionNode = this.audioCtx.createWaveShaper();
    this.distortionNode.curve = this.makeDistortionCurve(satAmount);
    this.distortionNode.oversample = "2x";
    combustionMixer.connect(this.distortionNode);

    // Exhaust Header Resonator
    this.exhaustFilter = this.audioCtx.createBiquadFilter();
    this.exhaustFilter.type = "peaking";
    this.exhaustFilter.frequency.setValueAtTime(this.vehicle.exhaustResonance, t);
    this.exhaustFilter.Q.setValueAtTime(this.vehicle.engineType === "scooter-single" ? 1.8 : 3.2, t);
    this.exhaustFilter.gain.setValueAtTime(this.vehicle.engineType === "scooter-single" ? 4.5 : 6.0, t);

    // UPGRADE: BMEP Cylinder Combustion Pressure Thrust Filter (Road Load Sub-bass)
    this.bmepBassFilter = this.audioCtx.createBiquadFilter();
    this.bmepBassFilter.type = "lowshelf";
    this.bmepBassFilter.frequency.setValueAtTime(65, t);
    this.bmepBassFilter.gain.setValueAtTime(3.0, t); // Boosts when road load increases!

    // UPGRADE: Helmholtz Induction Airbox Roar Resonator
    this.airboxResonator = this.audioCtx.createBiquadFilter();
    this.airboxResonator.type = "bandpass";
    this.airboxResonator.frequency.setValueAtTime(240, t);
    this.airboxResonator.Q.setValueAtTime(2.2, t);

    this.airboxGain = this.audioCtx.createGain();
    this.airboxGain.gain.setValueAtTime(0.0, t); // opens wide under heavy throttle + load

    // Throttle Low-pass Filter
    this.intakeFilter = this.audioCtx.createBiquadFilter();
    this.intakeFilter.type = "lowpass";
    this.intakeFilter.frequency.setValueAtTime(700, t);
    this.intakeFilter.Q.setValueAtTime(1.2, t);

    // Audio routing through load filters
    this.distortionNode.connect(this.exhaustFilter);
    this.exhaustFilter.connect(this.bmepBassFilter);
    this.bmepBassFilter.connect(this.intakeFilter);

    // Parallel airbox branch
    this.distortionNode.connect(this.airboxResonator);
    this.airboxResonator.connect(this.airboxGain);
    this.airboxGain.connect(this.limiterNode);

    // Master Engine Combustion Gain
    this.engineGain = this.audioCtx.createGain();
    this.engineGain.gain.setValueAtTime(0.4, t);
    this.intakeFilter.connect(this.engineGain);
    this.engineGain.connect(this.limiterNode);

    // Continuous Airflow / Mechanical Noise
    const noiseBuffer = this.createNoiseBuffer();
    this.noiseNode = this.audioCtx.createBufferSource();
    this.noiseNode.buffer = noiseBuffer;
    this.noiseNode.loop = true;

    this.noiseFilter = this.audioCtx.createBiquadFilter();
    this.noiseFilter.type = "bandpass";
    this.noiseFilter.frequency.setValueAtTime(450, t);
    this.noiseFilter.Q.setValueAtTime(2.0, t);

    this.noiseGain = this.audioCtx.createGain();
    this.noiseGain.gain.setValueAtTime(0.08, t);

    this.noiseNode.connect(this.noiseFilter);
    this.noiseFilter.connect(this.noiseGain);
    this.noiseGain.connect(this.limiterNode);

    // UPGRADE: Road Surface Asphalt Rumble (scales with vehicle speed & curb mass)
    this.roadRumbleNode = this.audioCtx.createBufferSource();
    this.roadRumbleNode.buffer = noiseBuffer;
    this.roadRumbleNode.loop = true;

    this.roadRumbleFilter = this.audioCtx.createBiquadFilter();
    this.roadRumbleFilter.type = "lowpass";
    this.roadRumbleFilter.frequency.setValueAtTime(120, t);

    this.roadRumbleGain = this.audioCtx.createGain();
    this.roadRumbleGain.gain.setValueAtTime(0.0, t);

    this.roadRumbleNode.connect(this.roadRumbleFilter);
    this.roadRumbleFilter.connect(this.roadRumbleGain);
    this.roadRumbleGain.connect(this.limiterNode);

    // UPGRADE: Granular Sample Layer (Real recorded track audio loop)
    if (this.sampleBuffer) {
      this.sampleSource = this.audioCtx.createBufferSource();
      this.sampleSource.buffer = this.sampleBuffer;
      this.sampleSource.loop = true;

      this.sampleGain = this.audioCtx.createGain();
      this.sampleGain.gain.setValueAtTime(0.35, t);

      // Pitch initial
      const baseRpm = this.vehicle.baseSampleRpm || 5000;
      this.sampleSource.playbackRate.setValueAtTime(Math.max(0.4, this.vehicle.idleRpm / baseRpm), t);

      this.sampleSource.connect(this.sampleGain);
      this.sampleGain.connect(this.limiterNode);
      this.sampleSource.start(t);
    }

    // Forced Induction (Turbo / Supercharger)
    if (this.vehicle.turbo) {
      this.turboOsc = this.audioCtx.createOscillator();
      this.turboOsc.type = "sine";
      this.turboOsc.frequency.setValueAtTime(1200, t);

      this.turboGain = this.audioCtx.createGain();
      this.turboGain.gain.setValueAtTime(0.0, t);

      this.turboNoise = this.audioCtx.createBufferSource();
      this.turboNoise.buffer = noiseBuffer;
      this.turboNoise.loop = true;

      this.turboNoiseFilter = this.audioCtx.createBiquadFilter();
      this.turboNoiseFilter.type = "highpass";
      this.turboNoiseFilter.frequency.setValueAtTime(2400, t);

      this.turboNoiseGain = this.audioCtx.createGain();
      this.turboNoiseGain.gain.setValueAtTime(0.0, t);

      this.turboOsc.connect(this.turboGain);
      this.turboGain.connect(this.limiterNode);

      this.turboNoise.connect(this.turboNoiseFilter);
      this.turboNoiseFilter.connect(this.turboNoiseGain);
      this.turboNoiseGain.connect(this.limiterNode);

      this.turboOsc.start(t);
      this.turboNoise.start(t);
    }

    if (this.vehicle.supercharged) {
      this.superchargerOsc = this.audioCtx.createOscillator();
      this.superchargerOsc.type = "sawtooth";
      this.superchargerOsc.frequency.setValueAtTime(800, t);

      const scFilter = this.audioCtx.createBiquadFilter();
      scFilter.type = "bandpass";
      scFilter.frequency.setValueAtTime(1800, t);
      scFilter.Q.setValueAtTime(4.0, t);

      this.superchargerGain = this.audioCtx.createGain();
      this.superchargerGain.gain.setValueAtTime(0.0, t);

      this.superchargerOsc.connect(scFilter);
      scFilter.connect(this.superchargerGain);
      this.superchargerGain.connect(this.limiterNode);

      this.superchargerOsc.start(t);
    }

    // Brake Friction
    this.brakeNoiseNode = this.audioCtx.createBufferSource();
    this.brakeNoiseNode.buffer = noiseBuffer;
    this.brakeNoiseNode.loop = true;

    this.brakeNoiseFilter = this.audioCtx.createBiquadFilter();
    this.brakeNoiseFilter.type = "bandpass";
    this.brakeNoiseFilter.frequency.setValueAtTime(1200, t);
    this.brakeNoiseFilter.Q.setValueAtTime(3.5, t);

    this.brakeNoiseGain = this.audioCtx.createGain();
    this.brakeNoiseGain.gain.setValueAtTime(0.0, t);

    this.brakeNoiseNode.connect(this.brakeNoiseFilter);
    this.brakeNoiseFilter.connect(this.brakeNoiseGain);
    this.brakeNoiseGain.connect(this.limiterNode);

    // Start continuous generators
    this.fundamentalOsc.start(t);
    this.subOsc.start(t);
    this.harmonic2Osc.start(t);
    this.harmonic3Osc.start(t);
    this.roughnessLfo.start(t);
    this.noiseNode.start(t);
    this.roadRumbleNode.start(t);
    this.brakeNoiseNode.start(t);
  }

  stopEngine() {
    this.isRunning = false;
    this.isStarting = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    const t = this.audioCtx ? this.audioCtx.currentTime : 0;
    try {
      if (this.engineGain) {
        this.engineGain.gain.linearRampToValueAtTime(0.001, t + 0.3);
      }
      if (this.sampleGain) {
        this.sampleGain.gain.linearRampToValueAtTime(0.001, t + 0.3);
      }
      setTimeout(() => {
        try {
          if (this.fundamentalOsc) this.fundamentalOsc.stop();
          if (this.subOsc) this.subOsc.stop();
          if (this.harmonic2Osc) this.harmonic2Osc.stop();
          if (this.harmonic3Osc) this.harmonic3Osc.stop();
          if (this.roughnessLfo) this.roughnessLfo.stop();
          if (this.noiseNode) this.noiseNode.stop();
          if (this.roadRumbleNode) this.roadRumbleNode.stop();
          if (this.sampleSource) this.sampleSource.stop();
          if (this.turboOsc) this.turboOsc.stop();
          if (this.turboNoise) this.turboNoise.stop();
          if (this.superchargerOsc) this.superchargerOsc.stop();
          if (this.brakeNoiseNode) this.brakeNoiseNode.stop();
        } catch (e) {
          // ignore
        }
      }, 350);
    } catch (e) {
      // ignore
    }

    this.rpm = 0;
    this.speedKmh = 0;
    this.engineLoad = 0;
    this.aeroDragN = 0;
    this.boostBar = 0;
    this.throttle = 0;
    this.brake = 0;
    this.isCruiseHolding = false;

    if (this.onStateChange) this.onStateChange("stopped");
    if (this.onTelemetryUpdate) this.onTelemetryUpdate(this.getTelemetry());
  }

  setThrottle(value) {
    if (!this.isRunning) return;
    this.isCruiseHolding = false;
    this.throttle = Math.max(0, Math.min(1, value));
  }

  setBrake(value) {
    if (!this.isRunning) return;
    this.isCruiseHolding = false;
    this.brake = Math.max(0, Math.min(1, value));
  }

  setDriveMode(mode) {
    this.driveMode = mode;
  }

  setCruiseHold(active) {
    if (!this.isRunning || this.driveMode === "neutral") {
      this.isCruiseHolding = false;
      return;
    }
    this.isCruiseHolding = !!active;
    if (this.isCruiseHolding) {
      this.cruiseTargetRpm = Math.max(this.vehicle.idleRpm, this.rpm);
      this.cruiseTargetSpeed = Math.max(0, this.speedKmh);
      this.brake = 0;
    }
  }

  setAirSoundEnabled(enabled) {
    this.airSoundEnabled = !!enabled;
  }

  shiftUp() {
    if (!this.isRunning || !this.vehicle || this.vehicle.isCvt) return;
    const gearRatios = this.vehicle.gearRatios;
    if (this.currentGear < gearRatios.length && this.shiftCooldown <= 0) {
      this.triggerQuickshiftPop();
      const currentRatio = gearRatios[this.currentGear - 1];
      const nextRatio = gearRatios[this.currentGear];
      this.currentGear++;
      this.rpm = Math.max(this.vehicle.idleRpm, this.rpm * (nextRatio / currentRatio));
      this.shiftCooldown = 0.35;
      if (this.isCruiseHolding) {
        this.cruiseTargetRpm = this.rpm;
      }
    }
  }

  shiftDown() {
    if (!this.isRunning || !this.vehicle || this.vehicle.isCvt) return;
    const gearRatios = this.vehicle.gearRatios;
    if (this.currentGear > 1 && this.shiftCooldown <= 0) {
      const currentRatio = gearRatios[this.currentGear - 1];
      const lowerRatio = gearRatios[this.currentGear - 2];
      const targetRpm = this.rpm * (lowerRatio / currentRatio);
      if (targetRpm < this.vehicle.redlineRpm * 0.98) {
        this.currentGear--;
        this.rpm = Math.min(this.vehicle.redlineRpm * 0.95, targetRpm * 1.08); // rev match blip
        this.shiftCooldown = 0.35;
        this.triggerBackfire(0.7, 220);
        if (this.isCruiseHolding) {
          this.cruiseTargetRpm = this.rpm;
        }
      }
    }
  }

  startPhysicsLoop() {
    const loop = (timestamp) => {
      if (!this.isRunning) return;

      const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
      this.lastTimestamp = timestamp;

      this.updatePhysics(dt);
      this.updateAcoustics(dt);

      if (this.onTelemetryUpdate) {
        this.onTelemetryUpdate(this.getTelemetry());
      }

      this.rafId = requestAnimationFrame(loop);
    };

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(loop);
  }

  /**
   * UPGRADE 1: True Vehicle Dynamics & Road Load Physics Engine (1-Person Load)
   */
  updatePhysics(dt) {
    const v = this.vehicle;
    if (!v) return;

    const idleRpm = v.idleRpm;
    const redlineRpm = v.redlineRpm;
    const gearRatios = v.gearRatios;
    const currentRatio = gearRatios[this.currentGear - 1] || 1.0;
    const finalDrive = v.finalDrive || 3.0;
    const primaryReduction = v.primaryReduction || 1.0;
    const totalDriveRatio = currentRatio * finalDrive * primaryReduction;

    // Shift cooldown
    if (this.shiftCooldown > 0) {
      this.shiftCooldown -= dt;
    }

    // Vehicle Physical Masses & Aerodynamics (Available for all drive modes & CVT)
    const totalMassKg = v.totalMassKg || ((v.curbWeightKg || 1200) + 75); // Curb + 75 kg driver load
    const cd = v.cd || 0.35;
    const frontalArea = v.frontalAreaM2 || 2.0;
    const vMs = (this.speedKmh / 3.6); // speed in m/s

    // Aerodynamic Drag Force: F_drag = 0.5 * rho * Cd * A * v^2
    const airDensity = 1.225;
    this.aeroDragN = 0.5 * airDensity * cd * frontalArea * vMs * vMs;

    // Rolling Resistance: F_rr = C_rr * M * g
    const rollingResistanceN = 0.015 * totalMassKg * 9.81;
    const totalRoadResistanceN = this.aeroDragN + rollingResistanceN;

    // Wheel Radius (vehicle specific or calibrated default)
    const wheelRadiusM = v.wheelRadiusM || (v.category && v.category.includes("Car") ? 0.34 : 0.32);

    // CRUISE / HOLD CURRENT SPEED & RPM (Center D-Pad Control)
    if (this.isCruiseHolding && this.driveMode !== "neutral") {
      this.speedKmh = Math.max(0, this.cruiseTargetSpeed);
      this.rpm = Math.max(idleRpm, Math.min(redlineRpm, this.cruiseTargetRpm));
      this.throttle = Math.min(0.85, Math.max(0.15, (totalRoadResistanceN / 1200)));
      this.engineLoad = Math.min(1.0, Math.max(0.25, this.throttle * 0.7));
      this.brake = 0;
      this.lastThrottle = this.throttle;
      return;
    }

    // NEUTRAL / FREE REV MODE (Pit Lane / Stationary Revving)
    if (this.driveMode === "neutral") {
      this.speedKmh = 0;
      this.aeroDragN = 0;
      this.engineLoad = this.throttle * 0.45;
      
      if (this.throttle > 0.05) {
        // Smooth free-rev climb
        const freeRevAccel = (4500 + (redlineRpm * 0.55)) * this.throttle;
        this.rpm = Math.min(redlineRpm, this.rpm + freeRevAccel * dt);
      } else {
        // Smooth free-rev decay
        this.rpm = Math.max(idleRpm, this.rpm - 3600 * dt);
        if (this.lastThrottle > 0.5 && this.throttle === 0 && this.rpm > idleRpm * 2.2) {
          if (Math.random() < 0.35) this.triggerBackfire(0.65, 200);
        }
      }

      // Rev Limiter in Neutral
      if (this.rpm >= redlineRpm) {
        this.rpm = redlineRpm;
        this.isRevLimiting = true;
        this.limiterTimer += dt;
        const cycle = Math.sin(this.limiterTimer * 22 * Math.PI * 2);
        if (cycle > 0.6 && Math.random() < 0.5) {
          this.triggerBackfire(0.95, 260);
        }
      } else {
        this.isRevLimiting = false;
        this.limiterTimer = 0;
      }

      this.lastThrottle = this.throttle;
      return;
    }

    // CVT TRANSMISSION DYNAMICS (Honda Activa & Scooters)
    if (this.vehicle.isCvt) {
      this.currentGear = "CVT";

      if (this.brake > 0.05) {
        // Active disc/drum braking
        const brakeDecel = 22 * this.brake;
        this.speedKmh = Math.max(0, this.speedKmh - brakeDecel * 3.6 * dt);
        // Engine immediately returns to idle as centrifugal clutch disengages
        this.rpm = Math.max(idleRpm, this.rpm - 4000 * dt);
        this.engineLoad = 0.05;
      } else if (this.throttle > 0.05) {
        // Continuous CVT variator drone
        // When throttle is applied, Activa immediately spins to ~5200-5800 RPM torque band
        const targetCvtRpm = Math.min(redlineRpm, 4800 + (this.throttle * 1200) + (this.speedKmh * 18));
        this.rpm += (targetCvtRpm - this.rpm) * 4.5 * dt;

        // Scooter accelerates smoothly without gear shifting
        const maxSpeed = 85; // km/h
        const accelRate = (this.throttle * 2.6) * Math.max(0.1, 1.0 - (this.speedKmh / maxSpeed));
        this.speedKmh = Math.min(maxSpeed, Math.max(0, this.speedKmh + accelRate * 3.6 * dt));
        this.engineLoad = Math.min(1.0, 0.4 + this.throttle * 0.4);
      } else {
        // Throttle released: Centrifugal clutch disengages!
        // Engine returns smoothly and quietly to 1,350 RPM idle
        this.rpm = Math.max(idleRpm, this.rpm - 3200 * dt);
        // Scooter coasts down smoothly with low friction
        const coastDecel = (totalRoadResistanceN / totalMassKg) + 0.3;
        this.speedKmh = Math.max(0, this.speedKmh - coastDecel * 3.6 * dt);
        this.engineLoad = 0.05;
      }

      this.lastThrottle = this.throttle;
      return;
    }

    // Engine Output Torque (Nm) modeled from RPM power band
    const rpmFraction = Math.max(0, Math.min(1, this.rpm / redlineRpm));
    const torqueCurveFactor = Math.sin(rpmFraction * Math.PI * 0.85 + 0.25);
    const availableTorque = (v.peakTorqueNm || 350) * Math.max(0.4, torqueCurveFactor);

    // 1. BRAKE APPLIED (Back Arrow)
    if (this.brake > 0.05) {
      // Strong disc braking force
      const brakeForceN = (2800 * this.brake * 9.81) + totalRoadResistanceN;
      const decelMs2 = brakeForceN / totalMassKg;
      
      // Calculate RPM deceleration from wheel braking
      const rpmDecelRate = Math.max(1200, (decelMs2 * 3.6 * totalDriveRatio * 1000) / (60 * (2 * Math.PI * wheelRadiusM)));
      this.rpm = Math.max(idleRpm, this.rpm - rpmDecelRate * dt);
      this.speedKmh = Math.max(0, (this.rpm * 60 * (2 * Math.PI * wheelRadiusM)) / (totalDriveRatio * 1000));
      this.engineLoad = 0.1;

      // Downshift rev-matching blip
      if (this.currentGear > 1 && this.shiftCooldown <= 0) {
        const lowerRatio = gearRatios[this.currentGear - 2];
        const prospectiveRpm = this.rpm * (lowerRatio / currentRatio);

        if (this.rpm < idleRpm + (redlineRpm - idleRpm) * 0.35 && prospectiveRpm < redlineRpm * 0.85) {
          this.currentGear--;
          this.rpm = Math.min(redlineRpm * 0.9, prospectiveRpm * 1.15);
          this.shiftCooldown = 0.35;
          this.triggerBackfire(0.85, 220);
        }
      }
    } else if (this.throttle > 0.05) {
      // 2. THROTTLE APPLIED (Front Arrow Hold)
      // Tractive Force at drive wheels
      const engineDriveTorque = availableTorque * this.throttle;
      const tractiveForceN = (engineDriveTorque * totalDriveRatio) / wheelRadiusM;

      // Net force accelerating the vehicle against 1-person curb mass & aero drag
      const netForceN = tractiveForceN - totalRoadResistanceN;
      const accelMs2 = netForceN > 0 ? (netForceN / totalMassKg) : 0;

      // Physical rate of RPM increase based on vehicle acceleration in current gear
      // Lighter vehicles & lower gears rev faster; high gears & heavy load rev gradually
      const theoreticalRpmRate = (accelMs2 * 3.6 * totalDriveRatio * 1000) / (60 * (2 * Math.PI * wheelRadiusM));
      
      // Bound the RPM climb rate to realistic engine rev speeds (e.g. 1800 - 4500 RPM/sec in gear)
      const gearWeightFactor = Math.max(0.65, 3.2 / currentRatio);
      const maxRpmRate = (3200 + (v.peakPowerHp || 200) * 8.5) / gearWeightFactor;
      const actualRpmRate = (accelMs2 > 0 ? Math.min(maxRpmRate, Math.max(120, theoreticalRpmRate)) : 0) * this.throttle;

      // GRADUAL RPM INCREASE: Always add incremental acceleration (never jump or teleport!)
      this.rpm = Math.min(redlineRpm, this.rpm + actualRpmRate * dt);

      // Vehicle speed strictly follows engine RPM and transmission gear
      this.speedKmh = Math.max(0, (this.rpm * 60 * (2 * Math.PI * wheelRadiusM)) / (totalDriveRatio * 1000));

      // Calculate Dynamic Engine Road Load (0.0 to 1.0)
      const loadRatio = (totalRoadResistanceN + Math.max(0, netForceN * 0.6)) / (tractiveForceN + 500);
      this.engineLoad = Math.min(1.0, Math.max(0.35, loadRatio * this.throttle));

      // Auto-upshift near redline
      if (this.rpm >= redlineRpm * 0.96 && this.currentGear < gearRatios.length && this.shiftCooldown <= 0) {
        this.triggerQuickshiftPop();
        const nextRatio = gearRatios[this.currentGear];
        this.currentGear++;
        this.rpm = (this.rpm * (nextRatio / currentRatio));
        this.shiftCooldown = 0.42;
      }

      // Turbo / Supercharger Boost
      if (v.turbo) {
        const targetBoost = this.engineLoad * 1.85;
        this.boostBar += (targetBoost - this.boostBar) * 2.8 * dt;
      } else if (v.supercharged) {
        this.boostBar = (this.rpm / redlineRpm) * 1.4;
      }
    } else {
      // 3. ENGINE BRAKING (Throttle Released)
      this.engineLoad = 0.05;
      
      // Natural engine compression drag (vacuum) + road resistance
      const engineBrakeTorque = 85; // Nm of engine vacuum braking
      const engineBrakeForceN = (engineBrakeTorque * totalDriveRatio) / wheelRadiusM;
      const totalBrakeForceN = engineBrakeForceN + totalRoadResistanceN;
      const decelMs2 = totalBrakeForceN / totalMassKg;

      // Gradual RPM decay under engine braking
      const rpmDecelRate = Math.max(1100, (decelMs2 * 3.6 * totalDriveRatio * 1000) / (60 * (2 * Math.PI * wheelRadiusM)));
      this.rpm = Math.max(idleRpm, this.rpm - rpmDecelRate * dt);

      // Speed matches RPM smoothly
      this.speedKmh = Math.max(0, (this.rpm * 60 * (2 * Math.PI * wheelRadiusM)) / (totalDriveRatio * 1000));

      // Downshift under engine braking when RPM approaches idle
      if (this.currentGear > 1 && this.rpm <= idleRpm + 380 && this.shiftCooldown <= 0) {
        const lowerRatio = gearRatios[this.currentGear - 2];
        this.currentGear--;
        this.rpm = Math.min(redlineRpm * 0.75, this.rpm * (lowerRatio / currentRatio));
        this.shiftCooldown = 0.38;
        this.triggerBackfire(0.55, 170);
      }

      // BOV trigger on lift
      if (v.turbo && this.lastThrottle > 0.6 && this.throttle < 0.1 && this.boostBar > 0.45) {
        this.triggerBlowOffValve(this.boostBar);
        this.boostBar = 0;
      } else if (v.turbo) {
        this.boostBar = Math.max(0, this.boostBar - 4.5 * dt);
      } else if (v.supercharged) {
        this.boostBar = (this.rpm / redlineRpm) * 1.4;
      }

      // Overrun crackles
      if (this.lastThrottle > 0.5 && this.throttle === 0 && this.rpm > idleRpm * 2.2) {
        if (Math.random() < 0.35) {
          this.triggerBackfire(0.65, 200);
        }
      }
    }

    // 4. Rev Limiter Bouncing
    if (this.rpm >= redlineRpm) {
      this.rpm = redlineRpm;
      this.isRevLimiting = true;
      this.limiterTimer += dt;

      const cycle = Math.sin(this.limiterTimer * 22 * Math.PI * 2);
      if (cycle > 0.6 && Math.random() < 0.5) {
        this.triggerBackfire(0.95, 260);
      }
    } else {
      this.isRevLimiting = false;
      this.limiterTimer = 0;
    }

    this.lastThrottle = this.throttle;
  }

  /**
   * UPGRADE 2: Load-Dependent Acoustics & Granular Blending
   */
  updateAcoustics(dt) {
    if (!this.audioCtx || !this.isRunning) return;

    const t = this.audioCtx.currentTime;
    const f0 = this.getFundamentalFreq(this.rpm);
    const redline = this.vehicle.redlineRpm;
    const rpmRatio = Math.max(0, Math.min(1, this.rpm / redline));

    // Update Frequencies
    this.fundamentalOsc.frequency.setTargetAtTime(f0, t, 0.03);
    this.subOsc.frequency.setTargetAtTime(f0 * 0.5, t, 0.03);
    this.harmonic2Osc.frequency.setTargetAtTime(f0 * 2, t, 0.03);
    this.harmonic3Osc.frequency.setTargetAtTime(f0 * 3, t, 0.03);

    this.roughnessLfo.frequency.setTargetAtTime(Math.max(6, f0 * 0.4), t, 0.03);

    // BMEP Cylinder Pressure Low-Shelf Boost:
    // When engine is under heavy load (fighting driver mass + wind), boost 55Hz sub-bass by up to +12dB!
    const bmepBoostDb = 2.0 + this.engineLoad * 10.0 * this.throttle;
    this.bmepBassFilter.gain.setTargetAtTime(bmepBoostDb, t, 0.04);

    // Helmholtz Induction Airbox Roar:
    // Opens up under heavy throttle and road load
    const airboxOpening = this.throttle * Math.max(0, this.engineLoad - 0.2) * 0.45;
    this.airboxGain.gain.setTargetAtTime(airboxOpening, t, 0.04);
    this.airboxResonator.frequency.setTargetAtTime(220 + rpmRatio * 180, t, 0.04);

    // Throttle Intake Opening (Damped under-seat plastic enclosure for scooter)
    const intakeBaseFreq = this.vehicle.engineType === "scooter-single"
      ? (450 + this.throttle * 900)
      : (500 + this.throttle * 4500 + rpmRatio * 3500);
    this.intakeFilter.frequency.setTargetAtTime(intakeBaseFreq, t, 0.04);

    // Exhaust Pipe Resonant frequency sweeps upwards
    const exhaustFreq = this.vehicle.exhaustResonance + rpmRatio * 420;
    this.exhaustFilter.frequency.setTargetAtTime(exhaustFreq, t, 0.04);

    // Master Combustion Gain (Warm, distinct, audible for scooter)
    let currentMaster = this.vehicle.engineType === "scooter-single"
      ? (0.42 + this.throttle * 0.38)
      : (0.32 + this.throttle * 0.38 + rpmRatio * 0.3);

    if (this.isRevLimiting) {
      const stutter = Math.sin(this.limiterTimer * 22 * Math.PI * 2) > 0 ? 0.15 : 1.0;
      currentMaster *= stutter;
    }
    this.engineGain.gain.setTargetAtTime(currentMaster, t, 0.02);

    // Continuous Airflow / Road Noise (RAW ENGINE vs REAL-WORLD AIR)
    if (this.airSoundEnabled) {
      // REAL-WORLD AIR MODE: High velocity wind shear + asphalt tire roar
      const speedRatio = Math.min(1.0, this.speedKmh / 260);
      const windVolume = Math.min(0.40, Math.pow(speedRatio, 1.7) * 0.45);
      this.noiseFilter.frequency.setTargetAtTime(600 + speedRatio * 3400, t, 0.04);
      this.noiseGain.gain.setTargetAtTime(windVolume + (this.throttle * 0.06), t, 0.04);

      const roadRumbleLevel = speedRatio * 0.20 * Math.min(1.5, (this.vehicle.totalMassKg || 1000) / 1000);
      this.roadRumbleGain.gain.setTargetAtTime(roadRumbleLevel, t, 0.04);
      this.roadRumbleFilter.frequency.setTargetAtTime(70 + speedRatio * 150, t, 0.04);
    } else {
      // RAW ENGINE MODE: Pure mechanical cylinder combustion, intake airbox roar & exhaust harmonics (wind and road muted)
      this.noiseGain.gain.setTargetAtTime(0.015 * this.throttle, t, 0.04);
      this.roadRumbleGain.gain.setTargetAtTime(0.0, t, 0.04);
    }

    // GRANULAR SAMPLE LAYER BLENDING (Authentic Track Recording)
    if (this.sampleSource && this.sampleGain && this.sampleBuffer) {
      const baseRpm = this.vehicle.baseSampleRpm || 5000;
      const targetRate = Math.max(0.35, Math.min(2.8, this.rpm / baseRpm));
      this.sampleSource.playbackRate.setTargetAtTime(targetRate, t, 0.03);

      // Prioritize authentic Activa muffled audio sample over procedural oscillators
      const targetSampleGain = this.vehicle.engineType === "scooter-single"
        ? (0.55 + this.throttle * 0.35)
        : (0.28 + this.throttle * 0.25 + this.engineLoad * 0.2);
      this.sampleGain.gain.setTargetAtTime(targetSampleGain, t, 0.04);
    }

    // Turbo Spool Acoustics
    if (this.vehicle.turbo && this.turboOsc) {
      const spoolFreq = 1100 + this.boostBar * 2400 + rpmRatio * 1200;
      this.turboOsc.frequency.setTargetAtTime(spoolFreq, t, 0.04);
      this.turboGain.gain.setTargetAtTime(this.boostBar * 0.16, t, 0.04);

      this.turboNoiseFilter.frequency.setTargetAtTime(2000 + this.boostBar * 2000, t, 0.04);
      this.turboNoiseGain.gain.setTargetAtTime(this.boostBar * 0.12, t, 0.04);
    }

    // Supercharger Whine Acoustics
    if (this.vehicle.supercharged && this.superchargerOsc) {
      const scFreq = 700 + rpmRatio * 2600;
      this.superchargerOsc.frequency.setTargetAtTime(scFreq, t, 0.03);
      this.superchargerGain.gain.setTargetAtTime(0.08 + rpmRatio * 0.22, t, 0.03);
    }

    // Brake Friction Acoustic Noise
    if (this.brakeNoiseGain) {
      const brakeNoiseLevel = this.brake * Math.min(1.0, this.speedKmh / 40) * 0.18;
      this.brakeNoiseGain.gain.setTargetAtTime(brakeNoiseLevel, t, 0.03);
    }
  }

  triggerBackfire(intensity = 0.7, resonance = 200) {
    if (!this.audioCtx || !this.isRunning) return;
    if (this.vehicle && this.vehicle.noBackfire) return; // Commuter scooters never backfire

    const t = this.audioCtx.currentTime;

    const popBuffer = this.audioCtx.createBuffer(1, Math.floor(this.audioCtx.sampleRate * 0.08), this.audioCtx.sampleRate);
    const channel = popBuffer.getChannelData(0);
    for (let i = 0; i < channel.length; i++) {
      channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.audioCtx.sampleRate * 0.015));
    }

    const popSource = this.audioCtx.createBufferSource();
    popSource.buffer = popBuffer;

    const popFilter = this.audioCtx.createBiquadFilter();
    popFilter.type = "lowpass";
    popFilter.frequency.setValueAtTime(resonance + Math.random() * 150, t);
    popFilter.Q.setValueAtTime(3.0, t);

    const subPunch = this.audioCtx.createOscillator();
    subPunch.type = "sine";
    subPunch.frequency.setValueAtTime(95, t);
    subPunch.frequency.exponentialRampToValueAtTime(32, t + 0.06);

    const punchGain = this.audioCtx.createGain();
    punchGain.gain.setValueAtTime(intensity * 0.85, t);
    punchGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    const popGain = this.audioCtx.createGain();
    popGain.gain.setValueAtTime(intensity * 0.95, t);
    popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

    popSource.connect(popFilter);
    popFilter.connect(popGain);
    popGain.connect(this.limiterNode);

    subPunch.connect(punchGain);
    punchGain.connect(this.limiterNode);

    popSource.start(t);
    subPunch.start(t);
    subPunch.stop(t + 0.07);

    if (this.onBackfire) {
      this.onBackfire(intensity);
    }
  }

  triggerQuickshiftPop() {
    if (!this.audioCtx || !this.isRunning) return;
    const t = this.audioCtx.currentTime;

    if (this.engineGain) {
      this.engineGain.gain.setValueAtTime(0.05, t);
      this.engineGain.gain.setValueAtTime(0.5, t + 0.08);
    }

    setTimeout(() => {
      this.triggerBackfire(0.88, 240);
    }, 70);
  }

  triggerBlowOffValve(boostLevel) {
    if (!this.audioCtx) return;

    const t = this.audioCtx.currentTime;
    const duration = 0.45;

    const noiseBuffer = this.createNoiseBuffer();
    const bovSource = this.audioCtx.createBufferSource();
    bovSource.buffer = noiseBuffer;

    const bovFilter = this.audioCtx.createBiquadFilter();
    bovFilter.type = "bandpass";
    bovFilter.frequency.setValueAtTime(2800, t);
    bovFilter.Q.setValueAtTime(4.0, t);

    const flutterLfo = this.audioCtx.createOscillator();
    flutterLfo.frequency.setValueAtTime(14, t);

    const flutterGain = this.audioCtx.createGain();
    flutterGain.gain.setValueAtTime(0.5, t);

    const bovGain = this.audioCtx.createGain();
    bovGain.gain.setValueAtTime(boostLevel * 0.28, t);
    bovGain.gain.exponentialRampToValueAtTime(0.001, t + duration);

    flutterLfo.connect(flutterGain);
    flutterGain.connect(bovGain.gain);

    bovSource.connect(bovFilter);
    bovFilter.connect(bovGain);
    bovGain.connect(this.limiterNode);

    bovSource.start(t);
    flutterLfo.start(t);
    bovSource.stop(t + duration);
    flutterLfo.stop(t + duration);
  }

  getTelemetry() {
    return {
      rpm: Math.round(this.rpm),
      redline: this.vehicle ? this.vehicle.redlineRpm : 8000,
      idle: this.vehicle ? this.vehicle.idleRpm : 1000,
      gear: (this.vehicle && this.vehicle.isCvt) ? "CVT" : this.currentGear,
      isCvt: !!(this.vehicle && this.vehicle.isCvt),
      speedKmh: Math.round(this.speedKmh),
      engineLoad: Math.round(this.engineLoad * 100), // 0 to 100%
      aeroDragN: Math.round(this.aeroDragN), // Newtons of drag
      totalMassKg: this.vehicle ? this.vehicle.totalMassKg : 1075,
      boostBar: Math.round(this.boostBar * 10) / 10,
      throttle: this.throttle,
      brake: this.brake,
      sampleActive: this.sampleLoaded,
      isRevLimiting: this.isRevLimiting,
      isRunning: this.isRunning,
      isStarting: this.isStarting,
      isCruiseHolding: this.isCruiseHolding,
      airSoundEnabled: this.airSoundEnabled
    };
  }
}

// Global Export
window.soundEngine = new VehicleSoundEngine();
