/* =========================================================
   Chain Reaction — 2D Arcade Puzzle Game
   Pure HTML5 Canvas + Vanilla JavaScript
   ========================================================= */

"use strict";

// -------------------- CONSTANTS & PALETTE --------------------
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;

const COLORS = {
  bg: "#080d1a",
  grid: "#111b33",
  relay: "#3b82f6",
  relayBorder: "#93c5fd",
  boost: "#06b6d4",
  boostBorder: "#a5f3fc",
  target: "#f97316",
  targetBorder: "#fed7aa",
  hazard: "#ef4444",
  hazardBorder: "#fecaca",
  activated: "#22c55e",
  activatedBorder: "#bbf7d0",
  wall: "#334155",
  wallBorder: "#64748b",
  movingWall: "#475569",
  movingWallBorder: "#94a3b8",
  pulseRelay: "rgba(56, 189, 248, 0.85)",
  pulseTarget: "rgba(249, 115, 22, 0.85)",
  pulseHazard: "rgba(239, 68, 68, 0.9)",
  connectionLine: "rgba(34, 211, 238, 0.55)",
  hoverRing: "rgba(148, 163, 184, 0.45)",
  selectedRing: "rgba(56, 189, 248, 0.85)",
  pathHint: "rgba(100, 116, 139, 0.25)"
};

const PULSE_SPEED = 175; // Pixels per second
const PULSE_LINGER = 0.18; // Extra fade time after max radius
const WIN_DELAY = 0.45; // Brief pause after last target so player sees completion

// -------------------- LEVEL DEFINITIONS --------------------
/**
 * Node types:
 *  - 'boost':  Larger starter/amplifier relay (radius 20, pulseRadius 165)
 *  - 'relay':  Standard relay node (radius 15, pulseRadius 125)
 *  - 'target': Required orange objective (radius 17, pulseRadius 90)
 *  - 'hazard': Red disruptor orb (radius 16) - breaks chain if hit by a pulse
 *
 * Motion spec (optional):
 *  { type: 'linear', ax, ay, bx, by, period, phase }
 */
const LEVELS = [
  {
    id: 1,
    name: "Basic Chain",
    difficulty: "Easy",
    timeLimit: null, // No time limit in tutorial level
    cardDesc: "6 objects, 2 static walls. Learn how pulses chain and how walls block energy.",
    instruction: "Level 1: Click ONE starting node to start a pulse. Walls block pulses — reach all 3 orange targets!",
    obstacles: [
      { x: 255, y: 75, w: 26, h: 215 },
      { x: 505, y: 195, w: 26, h: 230 }
    ],
    nodes: [
      // Correct starter (boost relay in bottom-left)
      { id: "N0", x: 145, y: 365, type: "boost", radius: 20, pulseRadius: 165 },
      // Target 1 above N0 (left of Wall 1)
      { id: "N1", x: 150, y: 215, type: "target", radius: 17, pulseRadius: 90 },
      // Relay passing below Wall 1
      { id: "N2", x: 305, y: 365, type: "relay", radius: 15, pulseRadius: 125 },
      // Center relay between walls
      { id: "N3", x: 405, y: 285, type: "relay", radius: 15, pulseRadius: 125 },
      // Target 2 above Wall 2
      { id: "N4", x: 445, y: 160, type: "target", radius: 17, pulseRadius: 90 },
      // Target 3 right of Wall 2
      { id: "N5", x: 540, y: 145, type: "target", radius: 17, pulseRadius: 90 }
    ]
  },
  {
    id: 2,
    name: "Multiple Targets",
    difficulty: "Medium",
    timeLimit: 35,
    cardDesc: "10 objects, 4 walls, 2 target groups, and a moving bridge node with a 35s timer.",
    instruction: "Level 2: Reach BOTH target groups before time runs out! Wait for the moving bridge node to align.",
    obstacles: [
      // Divides Top Target Chamber and Bottom Target Chamber
      { x: 425, y: 228, w: 300, h: 26 },
      // Upper barrier separating left launch zone from top-right targets
      { x: 285, y: 135, w: 24, h: 95 },
      // Lower barrier separating left decoy from bottom-right targets
      { x: 245, y: 315, w: 24, h: 145 },
      // Top-right partial obstacle to guide chain
      { x: 595, y: 35, w: 24, h: 115 }
    ],
    nodes: [
      // Correct starter in center-left
      { id: "L0", x: 175, y: 250, type: "boost", radius: 20, pulseRadius: 165 },
      // Top branch (Group A)
      { id: "R_top1", x: 225, y: 110, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R_top2", x: 345, y: 95, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T_A1", x: 465, y: 95, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T_A2", x: 545, y: 145, type: "target", radius: 17, pulseRadius: 90 },
      // Moving bridge node for Bottom branch (Group B)
      {
        id: "M1",
        x: 325,
        y: 265,
        type: "relay",
        radius: 15,
        pulseRadius: 125,
        motion: { type: "linear", ax: 325, ay: 255, bx: 325, by: 410, period: 4.2, phase: 0 }
      },
      // Bottom branch (Group B)
      { id: "R_bot", x: 435, y: 325, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T_B1", x: 540, y: 355, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T_B2", x: 630, y: 390, type: "target", radius: 17, pulseRadius: 90 },
      // Decoy node in bottom-left (can trigger M1 at bottom, but misses Group A!)
      { id: "R_decoy", x: 145, y: 405, type: "relay", radius: 15, pulseRadius: 125 }
    ]
  },
  {
    id: 3,
    name: "Advanced Chain Reaction",
    difficulty: "Hard",
    timeLimit: 40,
    cardDesc: "15 objects, continuous motion, sliding gate, and red hazard orbs. Precision timing required.",
    instruction: "Level 3: Avoid red Hazard Orbs, pass the sliding gate, and align all moving nodes!",
    obstacles: [
      // Static divider walls
      { x: 255, y: 145, w: 24, h: 65 },
      { x: 255, y: 295, w: 24, h: 65 },
      { x: 510, y: 280, w: 22, h: 90 },
      // Dynamic sliding gate in center corridor (opens when down near y=265)
      {
        x: 370,
        y: 165,
        w: 22,
        h: 95,
        motion: { type: "linear", ax: 370, ay: 165, bx: 370, by: 268, period: 4.6, phase: 0.55 }
      }
    ],
    nodes: [
      // Correct central starter
      { id: "S0", x: 150, y: 250, type: "boost", radius: 20, pulseRadius: 165 },

      // Upper path -> Target 1 & Target 2
      { id: "R1", x: 225, y: 115, type: "relay", radius: 15, pulseRadius: 125 },
      {
        id: "M1",
        x: 335,
        y: 100,
        type: "relay",
        radius: 15,
        pulseRadius: 125,
        motion: { type: "linear", ax: 325, ay: 100, bx: 455, by: 100, period: 4.6, phase: 0 }
      },
      { id: "T1", x: 445, y: 75, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T2", x: 535, y: 115, type: "target", radius: 17, pulseRadius: 90 },

      // Center path (through sliding gate) -> Target 3 & Target 4
      { id: "R3", x: 305, y: 250, type: "relay", radius: 15, pulseRadius: 125 },
      {
        id: "M2",
        x: 435,
        y: 250,
        type: "relay",
        radius: 15,
        pulseRadius: 125,
        motion: { type: "linear", ax: 435, ay: 218, bx: 435, by: 315, period: 4.6, phase: 0.35 }
      },
      { id: "T3", x: 555, y: 235, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T4", x: 645, y: 235, type: "target", radius: 17, pulseRadius: 90 },

      // Lower path -> Moving Target 5
      { id: "R4", x: 225, y: 385, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R5", x: 345, y: 415, type: "relay", radius: 15, pulseRadius: 125 },
      {
        id: "T5",
        x: 465,
        y: 415,
        type: "target",
        radius: 17,
        pulseRadius: 90,
        motion: { type: "linear", ax: 460, ay: 415, bx: 590, by: 415, period: 4.6, phase: 0 }
      },

      // Tempting decoy in bottom-left
      { id: "R_decoy", x: 115, y: 415, type: "relay", radius: 15, pulseRadius: 125 },

      // Dynamic Hazard Orbs (red)
      {
        id: "H1",
        x: 675,
        y: 160,
        type: "hazard",
        radius: 16,
        pulseRadius: 0,
        motion: { type: "linear", ax: 495, ay: 160, bx: 675, by: 160, period: 4.6, phase: 0.4 }
      },
      {
        id: "H2",
        x: 685,
        y: 365,
        type: "hazard",
        radius: 16,
        pulseRadius: 0,
        motion: { type: "linear", ax: 535, ay: 365, bx: 685, by: 365, period: 4.6, phase: 0.45 }
      }
    ]
  }
];

// -------------------- GAME STATE --------------------
const state = {
  screen: "menu", // 'menu' | 'game'
  currentLevelIndex: 0,
  phase: "READY", // 'READY' | 'CHAINING' | 'WIN_DELAY' | 'WON' | 'LOST'
  nodes: [],
  obstacles: [],
  pulses: [],
  connections: [],
  sparks: [],
  score: 0,
  totalCampaignScore: 0,
  completedLevels: new Set(),
  bestScores: {},
  elapsedTime: 0,
  levelClock: 0, // Continues running for smooth animations while READY/CHAINING
  winDelayTimer: 0,
  hoverNodeIndex: -1,
  keyboardNodeIndex: -1,
  lastTimestamp: 0,
  rafId: null
};

// -------------------- DOM REFERENCES --------------------
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const levelCardsContainer = document.getElementById("level-cards");
const howToModal = document.getElementById("how-to-play-modal");

const hudLevel = document.getElementById("hud-level");
const hudDifficulty = document.getElementById("hud-difficulty");
const hudScore = document.getElementById("hud-score");
const hudTargets = document.getElementById("hud-targets");
const hudTimer = document.getElementById("hud-timer");

const instructionText = document.getElementById("instruction-text");
const attemptStatus = document.getElementById("attempt-status");

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const gameoverOverlay = document.getElementById("gameover-overlay");
const gameoverReason = document.getElementById("gameover-reason");
const gameoverScore = document.getElementById("gameover-score");
const gameoverMissed = document.getElementById("gameover-missed");

const winOverlay = document.getElementById("win-overlay");
const winScore = document.getElementById("win-score");
const winTime = document.getElementById("win-time");

const congratsOverlay = document.getElementById("congrats-overlay");
const congratsScore = document.getElementById("congrats-score");
const congratsTime = document.getElementById("congrats-time");
const congratsTotal = document.getElementById("congrats-total");

// -------------------- GEOMETRY & COLLISION HELPERS --------------------
function distance(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Slab method line-segment vs axis-aligned rectangle intersection.
 * Returns true if the segment (x1,y1)->(x2,y2) intersects the rectangle.
 */
function segmentIntersectsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  // X slab
  if (Math.abs(dx) < 1e-8) {
    if (x1 < rect.x || x1 > rect.x + rect.w) return false;
  } else {
    const invD = 1 / dx;
    let t1 = (rect.x - x1) * invD;
    let t2 = (rect.x + rect.w - x1) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  // Y slab
  if (Math.abs(dy) < 1e-8) {
    if (y1 < rect.y || y1 > rect.y + rect.h) return false;
  } else {
    const invD = 1 / dy;
    let t1 = (rect.y - y1) * invD;
    let t2 = (rect.y + rect.h - y1) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  return true;
}

/**
 * Checks whether a pulse from (px, py) has an unobstructed line of sight to (nx, ny).
 */
function hasLineOfSight(px, py, nx, ny, obstacles) {
  for (let i = 0; i < obstacles.length; i++) {
    if (segmentIntersectsRect(px, py, nx, ny, obstacles[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Evaluates smooth back-and-forth sinusoidal ping-pong motion at time t.
 */
function evaluateLinearMotion(motion, t) {
  const angle = ((t / motion.period) + (motion.phase || 0)) * Math.PI * 2;
  const factor = 0.5 - 0.5 * Math.cos(angle);
  return {
    x: motion.ax + (motion.bx - motion.ax) * factor,
    y: motion.ay + (motion.by - motion.ay) * factor
  };
}

// -------------------- LEVEL LOADING & MENU RENDERING --------------------
function loadProgress() {
  try {
    const saved = localStorage.getItem("chain_reaction_progress");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.completed)) {
        state.completedLevels = new Set(parsed.completed);
      }
      if (parsed.bestScores && typeof parsed.bestScores === "object") {
        state.bestScores = parsed.bestScores;
      }
    }
  } catch (_) {
    // Ignore storage errors on restricted local file origins
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      "chain_reaction_progress",
      JSON.stringify({
        completed: Array.from(state.completedLevels),
        bestScores: state.bestScores
      })
    );
  } catch (_) {
    // Ignore storage errors
  }
}

function renderLevelMenu() {
  levelCardsContainer.innerHTML = "";
  LEVELS.forEach((lvl, idx) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "level-card";

    const diffClass =
      lvl.difficulty === "Easy"
        ? "badge-easy"
        : lvl.difficulty === "Medium"
        ? "badge-medium"
        : "badge-hard";

    const isCompleted = state.completedLevels.has(lvl.id);
    const best = state.bestScores[lvl.id];

    card.innerHTML = `
      <div>
        <div class="level-card-top">
          <span class="level-number">LEVEL ${lvl.id}</span>
          <span class="badge ${diffClass}">${lvl.difficulty}</span>
        </div>
        <h3 class="level-card-title">${lvl.name}</h3>
        <p class="level-card-desc">${lvl.cardDesc}</p>
      </div>
      <div class="level-card-footer">
        <span>${best ? "Best: " + best : "Not played"}</span>
        <span class="${isCompleted ? "status-done" : ""}">${isCompleted ? "Completed" : "Play &rarr;"}</span>
      </div>
    `;

    card.addEventListener("click", () => startLevel(idx));
    levelCardsContainer.appendChild(card);
  });
}

function showMenu() {
  state.screen = "menu";
  stopLoop();
  hideAllOverlays();
  renderLevelMenu();
  gameScreen.classList.remove("active");
  menuScreen.classList.add("active");
}

function hideAllOverlays() {
  gameoverOverlay.classList.add("hidden");
  winOverlay.classList.add("hidden");
  congratsOverlay.classList.add("hidden");
}

function startLevel(index) {
  state.currentLevelIndex = index;
  const level = LEVELS[index];

  // Deep-clone obstacles and nodes for clean state per attempt
  state.obstacles = level.obstacles.map((obs) => ({
    x: obs.x,
    y: obs.y,
    w: obs.w,
    h: obs.h,
    motion: obs.motion ? { ...obs.motion } : null
  }));

  state.nodes = level.nodes.map((node) => ({
    id: node.id,
    x: node.x,
    y: node.y,
    type: node.type,
    radius: node.radius,
    pulseRadius: node.pulseRadius,
    motion: node.motion ? { ...node.motion } : null,
    activated: false,
    activatedAt: 0,
    triggeredHazard: false
  }));

  state.pulses = [];
  state.connections = [];
  state.sparks = [];
  state.score = 0;
  state.elapsedTime = 0;
  state.levelClock = 0;
  state.winDelayTimer = 0;
  state.hoverNodeIndex = -1;
  state.keyboardNodeIndex = -1;
  state.phase = "READY";

  hideAllOverlays();

  // Switch screens
  menuScreen.classList.remove("active");
  gameScreen.classList.add("active");
  state.screen = "game";

  // Update static HUD labels
  hudLevel.textContent = `${level.id} - ${level.name}`;
  hudDifficulty.textContent = level.difficulty;
  hudDifficulty.className =
    "badge " +
    (level.difficulty === "Easy"
      ? "badge-easy"
      : level.difficulty === "Medium"
      ? "badge-medium"
      : "badge-hard");

  instructionText.textContent = level.instruction;
  attemptStatus.textContent = "1 Click Available";
  attemptStatus.classList.remove("used");

  updateHUD();
  startLoop();
}

// -------------------- CORE CHAIN REACTION LOGIC --------------------
function getRemainingTargets() {
  let count = 0;
  for (let i = 0; i < state.nodes.length; i++) {
    if (state.nodes[i].type === "target" && !state.nodes[i].activated) {
      count++;
    }
  }
  return count;
}

/**
 * Triggers a node (either by the player's single starting click or by another pulse).
 */
function activateNode(node, sourcePulse = null) {
  if (node.activated) return;

  // Check if a pulse hit a Hazard Orb
  if (node.type === "hazard") {
    node.activated = true;
    node.triggeredHazard = true;
    state.pulses.push({
      x: node.x,
      y: node.y,
      radius: node.radius,
      maxRadius: 95,
      type: "hazard",
      done: false,
      linger: 0
    });
    if (sourcePulse) {
      state.connections.push({
        x1: sourcePulse.x,
        y1: sourcePulse.y,
        x2: node.x,
        y2: node.y,
        alpha: 1,
        isHazard: true
      });
    }
    triggerGameOver("A pulse hit a red Hazard Orb and disrupted the chain!");
    return;
  }

  node.activated = true;
  node.activatedAt = state.elapsedTime;

  // Award points
  if (node.type === "target") {
    state.score += 200;
  } else {
    state.score += 50;
  }

  // Record visual connecting beam
  if (sourcePulse) {
    state.connections.push({
      x1: sourcePulse.x,
      y1: sourcePulse.y,
      x2: node.x,
      y2: node.y,
      alpha: 1,
      isHazard: false
    });
  }

  // Spawn activation sparks
  spawnSparks(node.x, node.y, node.type === "target" ? COLORS.target : COLORS.boost);

  // Create expanding energy pulse
  state.pulses.push({
    x: node.x,
    y: node.y,
    radius: node.radius,
    maxRadius: node.pulseRadius,
    type: node.type,
    done: false,
    linger: 0
  });

  // Check if all targets have now been activated
  if (getRemainingTargets() === 0 && state.phase === "CHAINING") {
    state.phase = "WIN_DELAY";
    state.winDelayTimer = WIN_DELAY;
  }
}

function triggerStarterNode(nodeIndex) {
  if (state.phase !== "READY") return;
  const node = state.nodes[nodeIndex];
  if (!node || node.type === "hazard") return;

  state.phase = "CHAINING";
  state.hoverNodeIndex = -1;
  state.keyboardNodeIndex = -1;

  attemptStatus.textContent = "Chain Active (Click Used)";
  attemptStatus.classList.add("used");

  activateNode(node, null);
  updateHUD();
}

function spawnSparks(x, y, color) {
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
    const speed = 45 + Math.random() * 55;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35,
      maxLife: 0.35,
      color
    });
  }
}

function triggerWin() {
  state.phase = "WON";
  const level = LEVELS[state.currentLevelIndex];

  // Time efficiency bonus
  const timeBonus = level.timeLimit
    ? Math.max(0, Math.round((level.timeLimit - state.elapsedTime) * 15))
    : Math.max(0, Math.round((30 - state.elapsedTime) * 10));
  state.score += timeBonus;

  state.completedLevels.add(level.id);
  const prevBest = state.bestScores[level.id] || 0;
  if (state.score > prevBest) {
    state.bestScores[level.id] = state.score;
  }
  saveProgress();

  updateHUD();

  if (state.currentLevelIndex === LEVELS.length - 1) {
    // Final Level 3 congratulations screen
    const total = LEVELS.reduce((acc, lvl) => acc + (state.bestScores[lvl.id] || 0), 0);
    congratsScore.textContent = String(state.score);
    congratsTime.textContent = `${state.elapsedTime.toFixed(1)}s`;
    congratsTotal.textContent = String(total);
    congratsOverlay.classList.remove("hidden");
  } else {
    winScore.textContent = String(state.score);
    winTime.textContent = `${state.elapsedTime.toFixed(1)}s`;
    winOverlay.classList.remove("hidden");
  }
}

function triggerGameOver(reason) {
  if (state.phase === "LOST" || state.phase === "WON") return;
  state.phase = "LOST";

  const missed = getRemainingTargets();
  gameoverReason.textContent = reason;
  gameoverScore.textContent = String(state.score);
  gameoverMissed.textContent = String(missed);
  gameoverOverlay.classList.remove("hidden");
}

// -------------------- UPDATE LOOP --------------------
function update(dt) {
  const level = LEVELS[state.currentLevelIndex];

  if (state.phase === "READY" || state.phase === "CHAINING") {
    state.levelClock += dt;
    state.elapsedTime += dt;

    // Enforce level time limit if configured
    if (level.timeLimit && state.elapsedTime >= level.timeLimit) {
      state.elapsedTime = level.timeLimit;
      updateHUD();
      triggerGameOver("Time ran out before all targets were activated!");
      return;
    }

    // Update moving obstacles
    for (let i = 0; i < state.obstacles.length; i++) {
      const obs = state.obstacles[i];
      if (obs.motion) {
        const pos = evaluateLinearMotion(obs.motion, state.levelClock);
        obs.x = pos.x;
        obs.y = pos.y;
      }
    }

    // Update moving nodes (lock position once activated)
    for (let i = 0; i < state.nodes.length; i++) {
      const node = state.nodes[i];
      if (node.motion && !node.activated) {
        const pos = evaluateLinearMotion(node.motion, state.levelClock);
        node.x = pos.x;
        node.y = pos.y;
      }
    }
  }

  // Update expanding pulses and check collisions
  if (state.phase === "CHAINING" || state.phase === "WIN_DELAY") {
    let anyActivePulse = false;

    for (let i = 0; i < state.pulses.length; i++) {
      const pulse = state.pulses[i];
      if (pulse.done) continue;

      anyActivePulse = true;

      if (pulse.radius < pulse.maxRadius) {
        pulse.radius = Math.min(pulse.maxRadius, pulse.radius + PULSE_SPEED * dt);

        // Check collisions with unactivated nodes
        if (state.phase === "CHAINING" && pulse.type !== "hazard") {
          for (let j = 0; j < state.nodes.length; j++) {
            const targetNode = state.nodes[j];
            if (targetNode.activated) continue;

            const dist = distance(pulse.x, pulse.y, targetNode.x, targetNode.y);
            if (dist <= pulse.radius + targetNode.radius) {
              if (hasLineOfSight(pulse.x, pulse.y, targetNode.x, targetNode.y, state.obstacles)) {
                activateNode(targetNode, pulse);
                if (state.phase === "LOST") return;
              }
            }
          }
        }
      } else {
        pulse.linger += dt;
        if (pulse.linger >= PULSE_LINGER) {
          pulse.done = true;
        }
      }
    }

    // Check loss condition: all pulses finished and targets still remain
    if (state.phase === "CHAINING" && !anyActivePulse && getRemainingTargets() > 0) {
      triggerGameOver("The chain reaction stopped before reaching all targets.");
      return;
    }
  }

  // Handle brief win celebration delay
  if (state.phase === "WIN_DELAY") {
    state.winDelayTimer -= dt;
    if (state.winDelayTimer <= 0) {
      triggerWin();
    }
  }

  // Update connection beam fade & sparks
  for (let i = 0; i < state.connections.length; i++) {
    state.connections[i].alpha = Math.max(0.28, state.connections[i].alpha - dt * 0.45);
  }

  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const s = state.sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    if (s.life <= 0) {
      state.sparks.splice(i, 1);
    }
  }

  updateHUD();
}

function updateHUD() {
  const level = LEVELS[state.currentLevelIndex];
  hudScore.textContent = String(state.score);
  hudTargets.textContent = String(getRemainingTargets());

  if (level.timeLimit) {
    const remaining = Math.max(0, level.timeLimit - state.elapsedTime);
    hudTimer.textContent = `${remaining.toFixed(1)}s`;
    hudTimer.classList.toggle("timer-urgent", remaining <= 8);
  } else {
    hudTimer.textContent = `${state.elapsedTime.toFixed(1)}s`;
    hudTimer.classList.remove("timer-urgent");
  }
}

// -------------------- RENDERING --------------------
function drawGrid() {
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  const step = 40;

  ctx.beginPath();
  for (let x = step; x < CANVAS_WIDTH; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
  }
  for (let y = step; y < CANVAS_HEIGHT; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
  }
  ctx.stroke();
}

function drawMotionTrack(motion) {
  ctx.save();
  ctx.strokeStyle = COLORS.pathHint;
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(motion.ax, motion.ay);
  ctx.lineTo(motion.bx, motion.by);
  ctx.stroke();
  ctx.restore();
}

function drawObstacles() {
  for (let i = 0; i < state.obstacles.length; i++) {
    const obs = state.obstacles[i];

    // If moving gate, draw subtle track guide behind it
    if (obs.motion) {
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        obs.motion.ax,
        obs.motion.ay,
        obs.motion.bx - obs.motion.ax + obs.w,
        obs.motion.by - obs.motion.ay + obs.h
      );
      ctx.restore();
    }

    ctx.fillStyle = obs.motion ? COLORS.movingWall : COLORS.wall;
    ctx.strokeStyle = obs.motion ? COLORS.movingWallBorder : COLORS.wallBorder;
    ctx.lineWidth = 2;

    ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
    ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
  }
}

/**
 * Clips the canvas excluding shadows cast by obstacles from (px, py),
 * so expanding pulses visually stop at walls.
 */
function clipShadowsFromOrigin(px, py, maxExtent) {
  ctx.beginPath();
  ctx.rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (let i = 0; i < state.obstacles.length; i++) {
    const r = state.obstacles[i];
    const corners = [
      { x: r.x, y: r.y },
      { x: r.x + r.w, y: r.y },
      { x: r.x + r.w, y: r.y + r.h },
      { x: r.x, y: r.y + r.h }
    ];

    // Project each edge of the obstacle outward to form shadow quads
    for (let c = 0; c < 4; c++) {
      const a = corners[c];
      const b = corners[(c + 1) % 4];

      const daLen = distance(px, py, a.x, a.y) || 1;
      const dbLen = distance(px, py, b.x, b.y) || 1;

      const axOut = a.x + ((a.x - px) / daLen) * maxExtent;
      const ayOut = a.y + ((a.y - py) / daLen) * maxExtent;
      const bxOut = b.x + ((b.x - px) / dbLen) * maxExtent;
      const byOut = b.y + ((b.y - py) / dbLen) * maxExtent;

      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(bxOut, byOut);
      ctx.lineTo(axOut, ayOut);
      ctx.closePath();
    }
  }

  ctx.clip("evenodd");
}

function drawPulses() {
  for (let i = 0; i < state.pulses.length; i++) {
    const p = state.pulses[i];
    if (p.done) continue;

    const progress = p.radius / p.maxRadius;
    const fade = p.radius >= p.maxRadius ? Math.max(0, 1 - p.linger / PULSE_LINGER) : 1 - progress * 0.35;

    ctx.save();
    if (p.type !== "hazard") {
      clipShadowsFromOrigin(p.x, p.y, p.maxRadius + 40);
    }

    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);

    if (p.type === "hazard") {
      ctx.fillStyle = "rgba(239, 68, 68, 0.2)";
      ctx.strokeStyle = COLORS.pulseHazard;
    } else if (p.type === "target") {
      ctx.fillStyle = "rgba(249, 115, 22, 0.12)";
      ctx.strokeStyle = COLORS.pulseTarget;
    } else {
      ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
      ctx.strokeStyle = COLORS.pulseRelay;
    }

    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawConnections() {
  for (let i = 0; i < state.connections.length; i++) {
    const conn = state.connections[i];
    ctx.save();
    ctx.globalAlpha = conn.alpha;
    ctx.strokeStyle = conn.isHazard ? COLORS.hazard : COLORS.connectionLine;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(conn.x1, conn.y1);
    ctx.lineTo(conn.x2, conn.y2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawSparks() {
  for (let i = 0; i < state.sparks.length; i++) {
    const s = state.sparks[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPreviewRange(node, isKeyboard) {
  ctx.save();
  clipShadowsFromOrigin(node.x, node.y, node.pulseRadius + 40);
  ctx.strokeStyle = isKeyboard ? COLORS.selectedRing : COLORS.hoverRing;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(node.x, node.y, node.pulseRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawNodes() {
  // Draw motion tracks first so they sit beneath nodes
  for (let i = 0; i < state.nodes.length; i++) {
    if (state.nodes[i].motion) {
      drawMotionTrack(state.nodes[i].motion);
    }
  }

  // Draw hover / keyboard range ring before clicking
  if (state.phase === "READY") {
    const previewIdx =
      state.hoverNodeIndex !== -1 ? state.hoverNodeIndex : state.keyboardNodeIndex;
    if (previewIdx !== -1) {
      const previewNode = state.nodes[previewIdx];
      if (previewNode && previewNode.type !== "hazard") {
        drawPreviewRange(previewNode, state.hoverNodeIndex === -1);
      }
    }
  }

  // Draw each node circle
  for (let i = 0; i < state.nodes.length; i++) {
    const n = state.nodes[i];
    const isHovered = state.phase === "READY" && i === state.hoverNodeIndex;
    const isSelected = state.phase === "READY" && i === state.keyboardNodeIndex;

    let fill = COLORS.relay;
    let border = COLORS.relayBorder;

    if (n.type === "hazard") {
      fill = COLORS.hazard;
      border = COLORS.hazardBorder;
    } else if (n.activated) {
      fill = n.type === "target" ? COLORS.activated : "#0ea5e9";
      border = n.type === "target" ? COLORS.activatedBorder : "#e0f2fe";
    } else if (n.type === "target") {
      fill = COLORS.target;
      border = COLORS.targetBorder;
    } else if (n.type === "boost") {
      fill = COLORS.boost;
      border = COLORS.boostBorder;
    }

    ctx.save();

    // Subtle highlight ring on hover/focus
    if ((isHovered || isSelected) && n.type !== "hazard") {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? COLORS.selectedRing : "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Main circle
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    // Distinct inner visual cue per node role
    if (n.type === "boost") {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius - 6, 0, Math.PI * 2);
      ctx.strokeStyle = "#ecfeff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (n.type === "target") {
      ctx.beginPath();
      ctx.arc(n.x, n.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = n.activated ? "#ffffff" : "#fff7ed";
      ctx.fill();
    } else if (n.type === "hazard") {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(n.x - 5, n.y - 5);
      ctx.lineTo(n.x + 5, n.y + 5);
      ctx.moveTo(n.x + 5, n.y - 5);
      ctx.lineTo(n.x - 5, n.y + 5);
      ctx.stroke();
    }

    ctx.restore();
  }
}

function draw() {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawGrid();
  drawPulses();
  drawConnections();
  drawObstacles();
  drawNodes();
  drawSparks();
}

// -------------------- ANIMATION LOOP --------------------
function gameLoop(timestamp) {
  if (!state.lastTimestamp) state.lastTimestamp = timestamp;
  const rawDt = (timestamp - state.lastTimestamp) / 1000;
  state.lastTimestamp = timestamp;
  const dt = Math.min(rawDt, 0.05); // Cap dt for tab-switch stability

  update(dt);
  draw();

  if (state.screen === "game") {
    state.rafId = requestAnimationFrame(gameLoop);
  }
}

function startLoop() {
  stopLoop();
  state.lastTimestamp = 0;
  state.rafId = requestAnimationFrame(gameLoop);
}

function stopLoop() {
  if (state.rafId !== null) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

// -------------------- INPUT HANDLING (MOUSE, TOUCH, KEYBOARD) --------------------
function getCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CANVAS_WIDTH / rect.width;
  const scaleY = CANVAS_HEIGHT / rect.height;
  return {
    x: (clientX - rect.left) * scaleX,
    y: (clientY - rect.top) * scaleY
  };
}

function findNodeAt(x, y) {
  for (let i = state.nodes.length - 1; i >= 0; i--) {
    const n = state.nodes[i];
    if (distance(x, y, n.x, n.y) <= n.radius + 6) {
      return i;
    }
  }
  return -1;
}

canvas.addEventListener("mousemove", (e) => {
  if (state.phase !== "READY") {
    state.hoverNodeIndex = -1;
    canvas.style.cursor = "default";
    return;
  }
  const pos = getCanvasCoords(e.clientX, e.clientY);
  const idx = findNodeAt(pos.x, pos.y);
  state.hoverNodeIndex = idx;
  if (idx !== -1 && state.nodes[idx].type !== "hazard") {
    canvas.style.cursor = "pointer";
  } else {
    canvas.style.cursor = "default";
  }
});

canvas.addEventListener("mouseleave", () => {
  state.hoverNodeIndex = -1;
});

canvas.addEventListener("click", (e) => {
  if (state.phase !== "READY") return;
  const pos = getCanvasCoords(e.clientX, e.clientY);
  const idx = findNodeAt(pos.x, pos.y);
  if (idx !== -1 && state.nodes[idx].type !== "hazard") {
    triggerStarterNode(idx);
  }
});

function cycleSelectableNode(direction) {
  const clickableIndices = [];
  for (let i = 0; i < state.nodes.length; i++) {
    if (state.nodes[i].type !== "hazard") {
      clickableIndices.push(i);
    }
  }
  if (clickableIndices.length === 0) return;

  const currentPos = clickableIndices.indexOf(state.keyboardNodeIndex);
  if (currentPos === -1) {
    state.keyboardNodeIndex = clickableIndices[0];
  } else {
    const nextPos = (currentPos + direction + clickableIndices.length) % clickableIndices.length;
    state.keyboardNodeIndex = clickableIndices[nextPos];
  }
}

document.addEventListener("keydown", (e) => {
  // Close How to Play modal on Escape
  if (!howToModal.classList.contains("hidden")) {
    if (e.key === "Escape") {
      howToModal.classList.add("hidden");
    }
    return;
  }

  if (state.screen !== "game") return;

  if (e.key === "r" || e.key === "R") {
    e.preventDefault();
    startLevel(state.currentLevelIndex);
    return;
  }

  if (e.key === "Escape") {
    e.preventDefault();
    showMenu();
    return;
  }

  if (state.phase === "READY") {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "Tab") {
      e.preventDefault();
      cycleSelectableNode(1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      cycleSelectableNode(-1);
    } else if (e.key === "Enter" || e.key === " ") {
      if (state.keyboardNodeIndex !== -1) {
        e.preventDefault();
        triggerStarterNode(state.keyboardNodeIndex);
      }
    }
  }
});

// -------------------- UI BUTTON WIRING --------------------
document.getElementById("play-btn").addEventListener("click", () => {
  startLevel(0);
});

document.getElementById("how-to-play-btn").addEventListener("click", () => {
  howToModal.classList.remove("hidden");
});

document.getElementById("close-how-to-btn").addEventListener("click", () => {
  howToModal.classList.add("hidden");
});

document.getElementById("got-it-btn").addEventListener("click", () => {
  howToModal.classList.add("hidden");
});

howToModal.addEventListener("click", (e) => {
  if (e.target === howToModal) {
    howToModal.classList.add("hidden");
  }
});

document.getElementById("restart-btn").addEventListener("click", () => {
  startLevel(state.currentLevelIndex);
});

document.getElementById("home-btn").addEventListener("click", showMenu);
document.getElementById("retry-btn").addEventListener("click", () => {
  startLevel(state.currentLevelIndex);
});
document.getElementById("gameover-home-btn").addEventListener("click", showMenu);

document.getElementById("next-level-btn").addEventListener("click", () => {
  if (state.currentLevelIndex + 1 < LEVELS.length) {
    startLevel(state.currentLevelIndex + 1);
  }
});
document.getElementById("win-home-btn").addEventListener("click", showMenu);

document.getElementById("play-again-btn").addEventListener("click", () => {
  startLevel(0);
});
document.getElementById("congrats-home-btn").addEventListener("click", showMenu);

// -------------------- INITIALIZATION --------------------
loadProgress();
renderLevelMenu();
