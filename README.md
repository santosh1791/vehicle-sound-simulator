# AcousticMotors Web Vehicle Sound Simulator

An interactive, browser-based vehicle sound simulator utilizing the Web Audio API to reproduce the acoustics and physics of performance sports cars and superbikes.

## Features

- **Dynamic Audio Engine:** Procedural engine sound synthesis combined with multi-sample layered playback across the entire RPM curve.
- **Realistic Gearing & Calibrations:** Accurate primary reduction, final drive, and individual transmission gear ratios.
- **Audio Visualizer:** Real-time waveform and frequency spectrum analysis.
- **Supported Vehicles:**
  - Formula 1 V10
  - Ferrari V12 & F1
  - Rotary 4-Rotor
  - American V8 Muscle
  - Yamaha Crossplane Inline-4
  - Kawasaki Screamer
  - V-Twin Cruiser
  - Porsche Flat-6

## Running Locally

Simply serve the root directory with any HTTP server:

```powershell
# Using Python
python -m http.server 8080

# Or using npx
npx serve .
```

Open `http://localhost:8080` in your web browser.

## Calibration Tools

The `tools/` folder contains Python verification scripts (`audit_speeds.py`, `update_gearings.py`, `verify_calibrations.py`) used to audit speeds, calibrate gear ratios, and ensure physics fidelity against real-world telemetry.
