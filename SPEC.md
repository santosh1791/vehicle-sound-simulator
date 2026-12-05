# AcousticMotors Web Vehicle Sound Simulator — Application Specification

## 1. Purpose & Overview
**AcousticMotors Web Vehicle Sound Simulator** is a browser-based acoustic synthesis and vehicle dynamics sandbox built on the Web Audio API. It simulates engine note character, forced induction, exhaust resonance, transmission gearing, and real-world road-load resistance across 17 iconic 2-wheelers and 4-wheelers, paired with a real-time HTML5 Canvas oscilloscope/spectrum HUD and Python drivetrain calibration scripts.

---

## 2. Technical Stack
- **Frontend:** Vanilla HTML5, CSS3, ES6 JavaScript (`index.html`, `styles.css`, `app.js`, `vehicles.js`, `soundEngine.js`, `visualizer.js`)
- **Audio & Visualization:** Web Audio API (`AudioContext`, `OscillatorNode`, `BiquadFilterNode`, `WaveShaperNode`, `DynamicsCompressorNode`, `AnalyserNode`, granular `AudioBufferSourceNode`) + 2D `<canvas>`
- **Audio Assets:** 10 `.wav` / `.ogg` base engine samples in `audio/`
- **Calibration Tooling:** Python 3 scripts in `tools/` (`audit_speeds.py`, `update_gearings.py`, `verify_calibrations.py`)

---

## 3. Supported Vehicle Catalog (`vehicles.js`)
`VEHICLE_DATA` defines **17 models** across **2 categories** and **10 manufacturers**:

### 3.1 2-Wheelers (5 Manufacturers, 9 Models)
- **Yamaha:** `YZF-R1 (Crossplane)` (14,200 RPM), `YZR-M1 (MotoGP)` (17,800 RPM)
- **Ducati:** `Panigale V4 R` (16,500 RPM), `916 SP (Desmo L-Twin)` (10,500 RPM)
- **Kawasaki:** `Ninja H2R (Supercharged)` (14,500 RPM), `Ninja ZX-10RR (WSBK)` (15,200 RPM)
- **Harley-Davidson:** `Fat Boy 114` (5,600 RPM)
- **Honda:** `Activa 6G (110cc)` (7,800 RPM), `CBR1000RR-R Fireblade SP` (14,800 RPM)

### 3.2 4-Wheelers (5 Manufacturers, 8 Models)
- **Ferrari:** `F2004 (Formula 1 V10)` (19,000 RPM), `458 Italia (Flat-Plane V8)` (9,000 RPM), `LaFerrari (V12 Flagship)` (9,250 RPM)
- **Porsche:** `911 GT3 RS (992)` (9,000 RPM), `Carrera GT (V10 Legend)` (8,400 RPM)
- **Lamborghini:** `Aventador SVJ` (8,700 RPM)
- **Dodge:** `Challenger SRT Hellcat` (6,500 RPM)
- **Mazda Motorsport:** `787B (4-Rotor Le Mans Winner)` (10,500 RPM)

*(Note: Category overview cards in `index.html` display placeholder summary labels `"6 BRANDS • 10 MODELS"` / `"6 BRANDS • 11 MODELS"`, while the active dataset in `vehicles.js` contains 5 brands / 9 models and 5 brands / 8 models respectively.)*

---

## 4. Functional Specification

### 4.1 4-Step Cockpit Flow (`app.js`)
1. **Category Selection:** Choose between 2-Wheelers and 4-Wheelers.
2. **Manufacturer Selection:** Dynamic list of brands in the selected category.
3. **Model Selection:** Dynamic cards displaying displacement, engine configuration, redline RPM, and power.
4. **Sound Simulator Deck:**
   - **Ignition (`START ENGINE`):** Triggers starter crank sequence and settles at model `idleRpm`.
   - **Drive Modes:** `DRIVE (GEARS)` (road-load acceleration through multi-gear ratios + automatic/manual shifting) and `FREE REV (N)` (unloaded neutral revving).
   - **Acoustic Atmosphere:** Switch between `RAW ENGINE` (pure exhaust/combustion harmonics) and `REAL-WORLD AIR` (adds speed-dependent wind shear and asphalt tire rumble).
   - **Tactile Circular D-Pad Controller:** Supports pointer drag or sector button taps:
     - **Up:** Analog throttle (`0–100%`)
     - **Down:** Active braking (`0–100%`)
     - **Left / Right:** Manual `SHIFT -` / `SHIFT +`
     - **Center Hub (`HOLD SPEED`):** Cruise/speed-and-RPM hold toggle.

### 4.2 Hybrid Synthesis & Road-Load Physics (`soundEngine.js`)
- **Hybrid Audio Graph:** Blends pitch-shifted granular sample loops (`audio/*.wav|ogg` calibrated via `baseSampleRpm`) with procedural fundamental, sub, 2nd, and 3rd harmonic oscillators, roughness LFO, exhaust/intake filters, BMEP bass resonator, Helmholtz airbox resonator, forced-induction turbo/supercharger whine, rev-limiter fuel-cut stutter, and overrun backfire pops.
- **Road-Load Dynamics:** Models total mass (`curbWeightKg + 75 kg` driver payload), aerodynamic drag (`0.5 * rho * Cd * A * v^2`), rolling resistance, primary reduction, transmission `gearRatios`, `finalDrive`, and `wheelRadiusM` to compute acceleration, engine load percentage, and vehicle speed (km/h).

### 4.3 Real-Time Audio HUD (`visualizer.js`)
- Renders live time-domain oscilloscope waveforms, FFT frequency spectrum bars, and backfire flash overlays on `<canvas id="audio-visualizer-canvas">` alongside digital RPM, gear, speed, boost (bar), and road-load gauges.

### 4.4 Calibration Scripts (`tools/`)
- `audit_speeds.py` — Parses `vehicles.js` to calculate theoretical speeds per gear at redline.
- `update_gearings.py` — Updates transmission ratios, final drive, primary reduction, and wheel radius in `vehicles.js`.
- `verify_calibrations.py` — Validates geared speed targets against real-world reference top speeds.

---

## 5. Local Execution
Serve the project root over HTTP (required for fetching `audio/*` samples without CORS/file restrictions):
```powershell
python -m http.server 8080
```
Open `http://localhost:8080`.
