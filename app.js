/**
 * Application Controller & Flow State Machine
 * Manages 4-step hierarchy:
 * 1. Category (2-Wheeler vs 4-Wheeler)
 * 2. Operating Companies/Manufacturers
 * 3. Specific Vehicle Models
 * 4. Sound Simulator Deck with Front/Back Arrows
 */

document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const screenCategories = document.getElementById("screen-categories");
  const screenCompanies = document.getElementById("screen-companies");
  const screenModels = document.getElementById("screen-models");
  const screenSimulator = document.getElementById("screen-simulator");

  const companyContainer = document.getElementById("company-container");
  const modelContainer = document.getElementById("model-container");

  const btnHeaderBack = document.getElementById("btn-header-back");
  const breadcrumbs = document.getElementById("breadcrumbs");
  const pageTitle = document.getElementById("page-title");
  const statusText = document.getElementById("status-text");

  // Simulator Elements
  const simVehicleName = document.getElementById("sim-vehicle-name");
  const simVehicleClass = document.getElementById("sim-vehicle-class");
  const simEngineSpec = document.getElementById("sim-engine-spec");
  const simSoundNotes = document.getElementById("sim-sound-notes");
  const canvasElement = document.getElementById("audio-visualizer-canvas");

  const valRpm = document.getElementById("val-rpm");
  const valGear = document.getElementById("val-gear");
  const valSpeed = document.getElementById("val-speed");
  const valBoost = document.getElementById("val-boost");
  const rpmFill = document.getElementById("rpm-fill");
  const limiterBadge = document.getElementById("limiter-badge");
  const boostGaugeBox = document.getElementById("boost-gauge-box");

  // Road Load & 1-Person Payload Elements
  const valLoad = document.getElementById("val-load");
  const loadBarFill = document.getElementById("load-bar-fill");
  const pillPayload = document.getElementById("pill-payload");
  const pillDrag = document.getElementById("pill-drag");
  const pillAudioMode = document.getElementById("pill-audio-mode");

  const btnIgnition = document.getElementById("btn-ignition");
  const btnModeDrive = document.getElementById("btn-mode-drive");
  const btnModeFree = document.getElementById("btn-mode-free");
  const btnFrontArrow = document.getElementById("btn-front-arrow");
  const btnBackArrow = document.getElementById("btn-back-arrow");

  // Application State
  const state = {
    currentScreen: "categories", // "categories" | "companies" | "models" | "simulator"
    selectedCategoryId: null,
    selectedCategoryData: null,
    selectedCompanyId: null,
    selectedCompanyData: null,
    selectedVehicle: null,
    driveMode: "drive" // "drive" | "neutral"
  };

  // Initialize Visualizer
  const visualizer = new AudioHUDVisualizer(canvasElement);
  visualizer.start();

  // ================= STATE MACHINE & NAVIGATION =================

  function showScreen(screenId) {
    state.currentScreen = screenId;

    [screenCategories, screenCompanies, screenModels, screenSimulator].forEach(el => {
      el.classList.remove("active");
    });

    if (screenId === "categories") {
      screenCategories.classList.add("active");
      btnHeaderBack.classList.add("hidden");
      renderBreadcrumbs();
    } else if (screenId === "companies") {
      screenCompanies.classList.add("active");
      btnHeaderBack.classList.remove("hidden");
      renderBreadcrumbs();
    } else if (screenId === "models") {
      screenModels.classList.add("active");
      btnHeaderBack.classList.remove("hidden");
      renderBreadcrumbs();
    } else if (screenId === "simulator") {
      screenSimulator.classList.add("active");
      btnHeaderBack.classList.remove("hidden");
      renderBreadcrumbs();
      visualizer.resizeCanvas();
    }
  }

  function renderBreadcrumbs() {
    breadcrumbs.innerHTML = "";

    // 1. Categories
    const crumb1 = document.createElement("span");
    crumb1.className = `crumb ${state.currentScreen === "categories" ? "active" : ""}`;
    crumb1.textContent = "Categories";
    crumb1.addEventListener("click", () => {
      window.soundEngine.stopEngine();
      showScreen("categories");
    });
    breadcrumbs.appendChild(crumb1);

    // 2. Category Name
    if (state.selectedCategoryData) {
      appendSeparator();
      const crumb2 = document.createElement("span");
      crumb2.className = `crumb ${state.currentScreen === "companies" ? "active" : ""}`;
      crumb2.textContent = state.selectedCategoryData.label;
      crumb2.addEventListener("click", () => {
        window.soundEngine.stopEngine();
        selectCategory(state.selectedCategoryId);
      });
      breadcrumbs.appendChild(crumb2);
    }

    // 3. Company Name
    if (state.selectedCompanyData) {
      appendSeparator();
      const crumb3 = document.createElement("span");
      crumb3.className = `crumb ${state.currentScreen === "models" ? "active" : ""}`;
      crumb3.textContent = state.selectedCompanyData.name;
      crumb3.addEventListener("click", () => {
        window.soundEngine.stopEngine();
        selectCompany(state.selectedCompanyId);
      });
      breadcrumbs.appendChild(crumb3);
    }

    // 4. Vehicle Model
    if (state.selectedVehicle && state.currentScreen === "simulator") {
      appendSeparator();
      const crumb4 = document.createElement("span");
      crumb4.className = "crumb active";
      crumb4.textContent = state.selectedVehicle.name;
      breadcrumbs.appendChild(crumb4);
    }
  }

  function appendSeparator() {
    const sep = document.createElement("span");
    sep.className = "crumb-sep";
    sep.textContent = "›";
    breadcrumbs.appendChild(sep);
  }

  // Header Back Button Logic
  window.handleAppBack = function() {
    window.soundEngine.stopEngine();
    if (state.currentScreen === "simulator") {
      showScreen("models");
      return true;
    } else if (state.currentScreen === "models") {
      showScreen("companies");
      return true;
    } else if (state.currentScreen === "companies") {
      showScreen("categories");
      return true;
    }
    return false;
  };

  btnHeaderBack.addEventListener("click", () => {
    window.handleAppBack();
  });

  // ================= STEP 1: CATEGORY SELECTION =================

  document.querySelectorAll(".category-card").forEach(card => {
    card.addEventListener("click", () => {
      const catKey = card.getAttribute("data-category");
      selectCategory(catKey);
    });
  });

  function selectCategory(catKey) {
    state.selectedCategoryId = catKey;
    state.selectedCategoryData = VEHICLE_DATA[catKey];
    state.selectedCompanyId = null;
    state.selectedCompanyData = null;
    state.selectedVehicle = null;

    renderCompanies(state.selectedCategoryData);
    showScreen("companies");
  }

  // ================= STEP 2: COMPANY SELECTION =================

  function renderCompanies(categoryData) {
    document.getElementById("company-screen-title").textContent = `${categoryData.label.toUpperCase()} MANUFACTURERS`;
    document.getElementById("company-screen-subheading").textContent = `Select an operating brand in ${categoryData.label}`;

    companyContainer.innerHTML = "";

    categoryData.companies.forEach(company => {
      const card = document.createElement("div");
      card.className = "company-item-card";
      card.innerHTML = `
        <div class="company-info">
          <h3>${company.name}</h3>
          <p class="company-origin">HQ: ${company.origin}</p>
        </div>
        <div class="company-count-badge">
          ${company.models.length} ${company.models.length === 1 ? "MODEL" : "MODELS"} →
        </div>
      `;

      card.addEventListener("click", () => {
        selectCompany(company.id);
      });

      companyContainer.appendChild(card);
    });
  }

  function selectCompany(companyId) {
    const company = state.selectedCategoryData.companies.find(c => c.id === companyId);
    if (!company) return;

    state.selectedCompanyId = companyId;
    state.selectedCompanyData = company;
    state.selectedVehicle = null;

    renderModels(company);
    showScreen("models");
  }

  // ================= STEP 3: MODEL SELECTION =================

  function renderModels(company) {
    document.getElementById("model-screen-title").textContent = `${company.name.toUpperCase()} VEHICLES`;
    document.getElementById("model-screen-subheading").textContent = `Choose a model to load its simulated engine sound`;

    modelContainer.innerHTML = "";

    company.models.forEach(model => {
      const card = document.createElement("div");
      card.className = "model-item-card";
      card.innerHTML = `
        <div class="model-top-row">
          <span class="model-category-pill">${model.category.toUpperCase()}</span>
          <span class="type-pill">${model.cylinderCount} CYL • ${model.redlineRpm.toLocaleString()} RPM</span>
        </div>
        <h3>${model.name}</h3>
        <p class="model-tagline">${model.tagline}</p>
        <div class="model-specs-strip">
          <div class="spec-item">
            <span class="spec-label">CONFIGURATION</span>
            <span class="spec-val">${model.engine}</span>
          </div>
          <div class="spec-item">
            <span class="spec-label">INDUCTION</span>
            <span class="spec-val">${model.turbo ? "Twin-Turbo" : (model.supercharged ? "Supercharged" : "Naturally Aspirated")}</span>
          </div>
        </div>
      `;

      card.addEventListener("click", () => {
        selectVehicleModel(model);
      });

      modelContainer.appendChild(card);
    });
  }

  function selectVehicleModel(model) {
    state.selectedVehicle = model;

    // Load into Sound Engine
    window.soundEngine.loadVehicle(model);

    // Update Simulator Deck UI
    simVehicleName.textContent = model.name;
    simVehicleClass.textContent = model.category.toUpperCase();
    simEngineSpec.textContent = `${model.engine} • ${model.redlineRpm.toLocaleString()} RPM • ${model.curbWeightKg}kg + 75kg Load (${model.totalMassKg}kg Total)`;
    simSoundNotes.textContent = model.soundDescription;

    // Show/Hide Boost gauge based on induction
    if (model.turbo || model.supercharged) {
      boostGaugeBox.style.display = "block";
    } else {
      boostGaugeBox.style.display = "none";
    }

    // Reset ignition button
    btnIgnition.classList.remove("active");
    btnIgnition.querySelector(".ignition-text").textContent = "START ENGINE";
    statusText.textContent = "READY";

    showScreen("simulator");
  }

  // ================= STEP 4: SOUND SIMULATOR DECK CONTROLS =================

  // Acoustic Atmosphere Toggle (Raw Engine vs Real-World Air)
  const btnSoundRaw = document.getElementById("btn-sound-raw");
  const btnSoundAir = document.getElementById("btn-sound-air");

  if (btnSoundRaw && btnSoundAir) {
    btnSoundRaw.addEventListener("click", () => {
      btnSoundRaw.classList.add("active");
      btnSoundAir.classList.remove("active");
      window.soundEngine.setAirSoundEnabled(false);
      if (pillAudioMode) pillAudioMode.textContent = "RAW ENGINE (NO WIND)";
    });

    btnSoundAir.addEventListener("click", () => {
      btnSoundAir.classList.add("active");
      btnSoundRaw.classList.remove("active");
      window.soundEngine.setAirSoundEnabled(true);
      if (pillAudioMode) pillAudioMode.textContent = "REAL-WORLD AIR & ROAD";
    });
  }

  // D-Pad Elements
  const dpadWheel = document.getElementById("dpad-wheel");
  const dpadBtnCenter = document.getElementById("dpad-btn-center");
  const dpadBtnUp = document.getElementById("dpad-btn-up");
  const dpadBtnDown = document.getElementById("dpad-btn-down");
  const dpadBtnLeft = document.getElementById("dpad-btn-left");
  const dpadBtnRight = document.getElementById("dpad-btn-right");
  const dpadPuck = document.getElementById("dpad-puck");
  const dpadInstructionText = document.getElementById("dpad-instruction-text");
  const badgeThrottleVal = document.getElementById("badge-throttle-val");
  const badgeCruiseVal = document.getElementById("badge-cruise-val");
  const badgeBrakeVal = document.getElementById("badge-brake-val");

  // Link Visualizer to Audio Engine
  window.soundEngine.onTelemetryUpdate = (telemetry) => {
    // Forward to Canvas Visualizer
    visualizer.updateTelemetry(telemetry);

    // Update Digital Display
    valRpm.textContent = telemetry.rpm.toLocaleString();

    // Redline marker & RPM fill
    const redline = telemetry.redline || 8000;
    const fillPercent = Math.min(100, (telemetry.rpm / redline) * 100);
    rpmFill.style.width = `${fillPercent}%`;

    // Gear indicator
    if (state.driveMode === "neutral" || !telemetry.isRunning) {
      valGear.textContent = "N";
    } else {
      valGear.textContent = telemetry.gear;
    }

    // Speed
    valSpeed.textContent = state.driveMode === "neutral" ? "0" : telemetry.speedKmh;

    // Boost
    valBoost.textContent = telemetry.boostBar.toFixed(1);

    // Rev Limiter Badge
    if (telemetry.isRevLimiting) {
      limiterBadge.classList.add("active");
    } else {
      limiterBadge.classList.remove("active");
    }

    // Update Road Load & Telemetry HUD
    if (valLoad) valLoad.textContent = `${telemetry.engineLoad}%`;
    if (loadBarFill) loadBarFill.style.width = `${telemetry.engineLoad}%`;
    if (pillPayload) pillPayload.textContent = `PAYLOAD: 75 KG LOAD (${telemetry.totalMassKg} KG TOTAL)`;
    if (pillDrag) pillDrag.textContent = `AERO DRAG: ${telemetry.aeroDragN.toLocaleString()} N`;
    if (pillAudioMode) {
      pillAudioMode.textContent = telemetry.airSoundEnabled ? "REAL-WORLD AIR & ROAD" : "RAW ENGINE (NO WIND)";
    }

    // Update D-Pad Live Badges
    if (badgeThrottleVal) badgeThrottleVal.textContent = `THROTTLE: ${Math.round(telemetry.throttle * 100)}%`;
    if (badgeBrakeVal) badgeBrakeVal.textContent = `BRAKE: ${Math.round(telemetry.brake * 100)}%`;
    if (badgeCruiseVal) {
      badgeCruiseVal.textContent = telemetry.isCruiseHolding ? "HOLD: ON" : "HOLD: OFF";
      if (telemetry.isCruiseHolding) {
        badgeCruiseVal.classList.add("active-cruise");
        if (dpadBtnCenter) dpadBtnCenter.classList.add("cruise-active");
      } else {
        badgeCruiseVal.classList.remove("active-cruise");
        if (dpadBtnCenter) dpadBtnCenter.classList.remove("cruise-active");
      }
    }
  };

  // State Change Listener
  window.soundEngine.onStateChange = (engineState) => {
    if (engineState === "running") {
      btnIgnition.classList.add("active");
      btnIgnition.querySelector(".ignition-text").textContent = "STOP ENGINE";
      statusText.textContent = "RUNNING";
      visualizer.setAnalyser(window.soundEngine.analyser);
    } else if (engineState === "starting") {
      btnIgnition.classList.add("active");
      btnIgnition.querySelector(".ignition-text").textContent = "CRANKING...";
      statusText.textContent = "STARTING";
    } else {
      btnIgnition.classList.remove("active");
      btnIgnition.querySelector(".ignition-text").textContent = "START ENGINE";
      statusText.textContent = "STANDBY";
      if (dpadBtnCenter) dpadBtnCenter.classList.remove("cruise-active");
    }
  };

  // Backfire Pop Flash
  window.soundEngine.onBackfire = (intensity) => {
    visualizer.triggerBackfireFlash(intensity);
    if ("vibrate" in navigator) {
      navigator.vibrate(Math.floor(intensity * 40));
    }
  };

  // Ignition Button Click
  btnIgnition.addEventListener("click", async () => {
    if (window.soundEngine.isRunning) {
      window.soundEngine.stopEngine();
    } else {
      await window.soundEngine.startEngine();
      visualizer.setAnalyser(window.soundEngine.analyser);
    }
  });

  // Drive Mode Toggles
  btnModeDrive.addEventListener("click", () => {
    state.driveMode = "drive";
    btnModeDrive.classList.add("active");
    btnModeFree.classList.remove("active");
    window.soundEngine.setDriveMode("drive");
  });

  btnModeFree.addEventListener("click", () => {
    state.driveMode = "neutral";
    btnModeFree.classList.add("active");
    btnModeDrive.classList.remove("active");
    window.soundEngine.setDriveMode("neutral");
  });

  // ================= TACTILE D-PAD CONTROLLER INTERACTION =================

  let isDpadDragging = false;
  let dpadRect = null;

  async function updateDpadFromCoords(clientX, clientY) {
    if (!dpadWheel) return;
    if (!dpadRect) dpadRect = dpadWheel.getBoundingClientRect();

    const centerX = dpadRect.left + dpadRect.width / 2;
    const centerY = dpadRect.top + dpadRect.height / 2;
    const maxRadius = dpadRect.width / 2;

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Visual Puck Offset clamped within wheel
    const clampDist = Math.min(dist, maxRadius - 18);
    const angle = Math.atan2(dy, dx);
    const puckX = Math.cos(angle) * (dist > 0 ? clampDist : 0);
    const puckY = Math.sin(angle) * (dist > 0 ? clampDist : 0);
    if (dpadPuck) {
      dpadPuck.style.transform = `translate(${puckX}px, ${puckY}px)`;
    }

    // Auto-start engine if starting from rest
    if (!window.soundEngine.isRunning && !window.soundEngine.isStarting) {
      await window.soundEngine.startEngine();
      visualizer.setAnalyser(window.soundEngine.analyser);
    }

    // 1. CENTER DEADZONE (< 40px): CRUISE / HOLD SPEED & RPM
    if (dist <= 40) {
      window.soundEngine.setCruiseHold(true);
      if (dpadInstructionText) dpadInstructionText.textContent = "SPEED HOLD: LOCKING CURRENT CADENCE";
      if (dpadBtnUp) dpadBtnUp.classList.remove("active");
      if (dpadBtnDown) dpadBtnDown.classList.remove("active");
      if (badgeThrottleVal) badgeThrottleVal.classList.remove("active-throttle");
      if (badgeBrakeVal) badgeBrakeVal.classList.remove("active-brake");
      return;
    }

    // Moving away from center: disengage cruise hold
    window.soundEngine.setCruiseHold(false);

    // Normalized Y (-1 = full down, +1 = full up)
    const normY = -dy / maxRadius;

    // 2. UP: PROPORTIONAL ACCELERATION THROTTLE
    if (normY > 0.12) {
      const throttleVal = Math.min(1.0, Math.max(0.1, (normY - 0.12) / 0.78));
      window.soundEngine.setThrottle(throttleVal);
      window.soundEngine.setBrake(0.0);
      if (dpadBtnUp) dpadBtnUp.classList.add("active");
      if (dpadBtnDown) dpadBtnDown.classList.remove("active");
      if (badgeThrottleVal) badgeThrottleVal.classList.add("active-throttle");
      if (badgeBrakeVal) badgeBrakeVal.classList.remove("active-brake");
      if (dpadInstructionText) dpadInstructionText.textContent = `THROTTLE: ${Math.round(throttleVal * 100)}% (PROPORTIONAL)`;
    } else if (normY < -0.12) {
      // 3. DOWN: PROPORTIONAL BRAKING
      const brakeVal = Math.min(1.0, Math.max(0.1, (-normY - 0.12) / 0.78));
      window.soundEngine.setBrake(brakeVal);
      window.soundEngine.setThrottle(0.0);
      if (dpadBtnDown) dpadBtnDown.classList.add("active");
      if (dpadBtnUp) dpadBtnUp.classList.remove("active");
      if (badgeBrakeVal) badgeBrakeVal.classList.add("active-brake");
      if (badgeThrottleVal) badgeThrottleVal.classList.remove("active-throttle");
      if (dpadInstructionText) dpadInstructionText.textContent = `BRAKE: ${Math.round(brakeVal * 100)}% (PROPORTIONAL)`;
    } else {
      window.soundEngine.setThrottle(0.0);
      window.soundEngine.setBrake(0.0);
      if (dpadBtnUp) dpadBtnUp.classList.remove("active");
      if (dpadBtnDown) dpadBtnDown.classList.remove("active");
      if (badgeThrottleVal) badgeThrottleVal.classList.remove("active-throttle");
      if (badgeBrakeVal) badgeBrakeVal.classList.remove("active-brake");
    }
  }

  function handleDpadStart(e) {
    if (e.cancelable && e.type !== "mousedown") e.preventDefault();
    isDpadDragging = true;
    if (dpadWheel) dpadRect = dpadWheel.getBoundingClientRect();
    if (dpadPuck) dpadPuck.classList.add("dragging");

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    updateDpadFromCoords(clientX, clientY);

    if ("vibrate" in navigator) navigator.vibrate(15);
  }

  function handleDpadMove(e) {
    if (!isDpadDragging) return;
    if (e.cancelable && e.type !== "mousemove") e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    updateDpadFromCoords(clientX, clientY);
  }

  function handleDpadEnd() {
    if (!isDpadDragging) return;
    isDpadDragging = false;
    dpadRect = null;
    if (dpadPuck) {
      dpadPuck.classList.remove("dragging");
      dpadPuck.style.transform = "translate(0px, 0px)";
    }
    if (dpadBtnUp) dpadBtnUp.classList.remove("active");
    if (dpadBtnDown) dpadBtnDown.classList.remove("active");

    // If cruise hold was NOT triggered, return throttle and brake to neutral
    if (!window.soundEngine.isCruiseHolding) {
      window.soundEngine.setThrottle(0.0);
      window.soundEngine.setBrake(0.0);
      if (badgeThrottleVal) badgeThrottleVal.classList.remove("active-throttle");
      if (badgeBrakeVal) badgeBrakeVal.classList.remove("active-brake");
      if (dpadInstructionText) dpadInstructionText.textContent = "COASTING • ENGINE BRAKING";
    }
  }

  if (dpadWheel) {
    dpadWheel.addEventListener("pointerdown", handleDpadStart);
    window.addEventListener("pointermove", handleDpadMove);
    window.addEventListener("pointerup", handleDpadEnd);
    window.addEventListener("pointercancel", handleDpadEnd);

    // Touch fallbacks
    dpadWheel.addEventListener("touchstart", handleDpadStart, { passive: false });
    window.addEventListener("touchmove", handleDpadMove, { passive: false });
    window.addEventListener("touchend", handleDpadEnd);
    window.addEventListener("touchcancel", handleDpadEnd);
  }

  // Center Button Direct Click (Toggle Hold Speed)
  if (dpadBtnCenter) {
    dpadBtnCenter.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!window.soundEngine.isRunning) {
        await window.soundEngine.startEngine();
        visualizer.setAnalyser(window.soundEngine.analyser);
      }
      const newCruise = !window.soundEngine.isCruiseHolding;
      window.soundEngine.setCruiseHold(newCruise);
      if (newCruise) {
        if (dpadInstructionText) dpadInstructionText.textContent = "SPEED HOLD: LOCKED AT CURRENT CADENCE";
        if ("vibrate" in navigator) navigator.vibrate(25);
      } else {
        if (dpadInstructionText) dpadInstructionText.textContent = "HOLD RELEASED: COASTING";
      }
    });
  }

  // Left & Right Buttons: Manual Shifting
  if (dpadBtnLeft) {
    dpadBtnLeft.addEventListener("click", (e) => {
      e.stopPropagation();
      window.soundEngine.shiftDown();
      dpadBtnLeft.classList.add("active");
      setTimeout(() => dpadBtnLeft.classList.remove("active"), 200);
      if ("vibrate" in navigator) navigator.vibrate(20);
    });
  }

  if (dpadBtnRight) {
    dpadBtnRight.addEventListener("click", (e) => {
      e.stopPropagation();
      window.soundEngine.shiftUp();
      dpadBtnRight.classList.add("active");
      setTimeout(() => dpadBtnRight.classList.remove("active"), 200);
      if ("vibrate" in navigator) navigator.vibrate(20);
    });
  }

  // Keyboard Shortcuts: ArrowUp/Down/Left/Right & Spacebar
  window.addEventListener("keydown", async (e) => {
    if (state.currentScreen !== "simulator") return;
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      e.preventDefault();
      if (!window.soundEngine.isRunning) await window.soundEngine.startEngine();
      window.soundEngine.setThrottle(1.0);
      if (dpadBtnUp) dpadBtnUp.classList.add("active");
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      e.preventDefault();
      window.soundEngine.setBrake(1.0);
      if (dpadBtnDown) dpadBtnDown.classList.add("active");
    } else if (e.code === "Space" || e.code === "KeyC") {
      e.preventDefault();
      const newCruise = !window.soundEngine.isCruiseHolding;
      window.soundEngine.setCruiseHold(newCruise);
    } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
      e.preventDefault();
      window.soundEngine.shiftDown();
    } else if (e.code === "ArrowRight" || e.code === "KeyD") {
      e.preventDefault();
      window.soundEngine.shiftUp();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (state.currentScreen !== "simulator") return;
    if (e.code === "ArrowUp" || e.code === "KeyW") {
      if (!window.soundEngine.isCruiseHolding) window.soundEngine.setThrottle(0.0);
      if (dpadBtnUp) dpadBtnUp.classList.remove("active");
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      if (!window.soundEngine.isCruiseHolding) window.soundEngine.setBrake(0.0);
      if (dpadBtnDown) dpadBtnDown.classList.remove("active");
    }
  });
});

