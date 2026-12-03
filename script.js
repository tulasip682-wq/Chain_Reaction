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
    name: "First Spark",
    difficulty: "Easy",
    timeLimit: null,
    cardDesc: "Basic chain reaction with static nodes and 2 walls.",
    instruction: "Level 1: Click ONE starting node to start a pulse. Walls block pulses — reach all 3 orange targets!",
    howToPlay: {
      objective: "Trigger 1 starting node so the expanding chain reaction activates all 3 orange target nodes.",
      challenges: "Static slate walls block pulses, and wrong starting nodes stop short of the far targets. No time limit.",
      controls: "Hover or press Tab/Arrows to preview pulse range. Click/tap or press Enter/Space to trigger. Press R to restart."
    },
    obstacles: [
      { x: 255, y: 75, w: 26, h: 215 },
      { x: 505, y: 195, w: 26, h: 230 }
    ],
    nodes: [
      { id: "N0", x: 145, y: 365, type: "boost", radius: 20, pulseRadius: 165 },
      { id: "N1", x: 150, y: 215, type: "target", radius: 17, pulseRadius: 90 },
      { id: "N2", x: 305, y: 365, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "N3", x: 405, y: 285, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "N4", x: 445, y: 160, type: "target", radius: 17, pulseRadius: 90 },
      { id: "N5", x: 540, y: 145, type: "target", radius: 17, pulseRadius: 90 }
    ]
  },
  {
    id: 2,
    name: "Double Trouble",
    difficulty: "Medium",
    timeLimit: 35,
    cardDesc: "Two separate target groups divided by walls and decoy nodes.",
    instruction: "Level 2: Activate BOTH top and bottom target groups with one click before the 35s timer expires!",
    howToPlay: {
      objective: "Activate all 4 orange targets split across the upper and lower chambers in a single reaction.",
      challenges: "4 static walls separate the target groups, decoy nodes only reach one side, and you have a 35s time limit.",
      controls: "Hover nodes to inspect how pulses split around barriers. Click/tap or press Enter/Space to launch."
    },
    obstacles: [
      { x: 410, y: 235, w: 310, h: 28 },
      { x: 280, y: 130, w: 24, h: 95 },
      { x: 280, y: 275, w: 24, h: 95 },
      { x: 585, y: 35, w: 24, h: 105 }
    ],
    nodes: [
      { id: "L0", x: 175, y: 250, type: "boost", radius: 20, pulseRadius: 165 },
      { id: "R_top1", x: 225, y: 110, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R_top2", x: 345, y: 95, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T_A1", x: 465, y: 95, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T_A2", x: 545, y: 145, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R_bot1", x: 225, y: 390, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R_bot2", x: 345, y: 405, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T_B1", x: 465, y: 405, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T_B2", x: 545, y: 355, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R_decoy", x: 105, y: 115, type: "relay", radius: 15, pulseRadius: 125 }
    ]
  },
  {
    id: 3,
    name: "Moving Sparks",
    difficulty: "Medium-Hard",
    timeLimit: 35,
    cardDesc: "Moving bridge relays and a patrolling target requiring good timing.",
    instruction: "Level 3: Wait for the moving bridge relays and far target to align, then fire one pulse!",
    howToPlay: {
      objective: "Time your single trigger so the chain catches all moving nodes and activates all 6 orange targets.",
      challenges: "2 moving relay bridges and 1 moving target travel continuously along tracks inside a 35s countdown.",
      controls: "Watch the dashed motion tracks. Click/tap or press Enter/Space at the right moment; R restarts."
    },
    obstacles: [
      { x: 265, y: 40, w: 24, h: 170 },
      { x: 265, y: 290, w: 24, h: 170 },
      { x: 515, y: 175, w: 24, h: 150 }
    ],
    nodes: [
      { id: "S0", x: 155, y: 250, type: "boost", radius: 20, pulseRadius: 165 },
      { id: "T0", x: 100, y: 125, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R_mid", x: 305, y: 250, type: "relay", radius: 15, pulseRadius: 125 },
      {
        id: "M_up",
        x: 345,
        y: 125,
        type: "relay",
        radius: 15,
        pulseRadius: 125,
        motion: { type: "linear", ax: 335, ay: 125, bx: 455, by: 125, period: 4.0, phase: 0 }
      },
      { id: "T1", x: 455, y: 95, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T2", x: 545, y: 95, type: "target", radius: 17, pulseRadius: 90 },
      {
        id: "M_bot",
        x: 345,
        y: 375,
        type: "relay",
        radius: 15,
        pulseRadius: 125,
        motion: { type: "linear", ax: 335, ay: 375, bx: 455, by: 375, period: 4.0, phase: 0 }
      },
      { id: "T3", x: 455, y: 405, type: "target", radius: 17, pulseRadius: 90 },
      { id: "T4", x: 545, y: 405, type: "target", radius: 17, pulseRadius: 90 },
      {
        id: "T5",
        x: 595,
        y: 165,
        type: "target",
        radius: 17,
        pulseRadius: 90,
        motion: { type: "linear", ax: 595, ay: 150, bx: 595, by: 265, period: 4.0, phase: 0.65 }
      },
      { id: "R_decoy2", x: 105, y: 405, type: "relay", radius: 15, pulseRadius: 125 }
    ]
  },
  {
    id: 4,
    name: "Obstacle Maze",
    difficulty: "Hard",
    timeLimit: 40,
    cardDesc: "A dense 8-wall labyrinth with tight corridors and 5 targets.",
    instruction: "Level 4: Trace the maze carefully! Find the one starting node that snakes through every chamber.",
    howToPlay: {
      objective: "Snake a single chain reaction through the entire 8-wall obstacle maze to light up all 5 targets.",
      challenges: "Tight corridors, internal baffles block shortcuts, and dead-end relays will trap careless clicks within 40s.",
      controls: "Use hover range previews to check wall shadows before clicking. Press R to retry quickly."
    },
    obstacles: [
      { x: 205, y: 120, w: 22, h: 340 },
      { x: 325, y: 40, w: 22, h: 330 },
      { x: 455, y: 130, w: 22, h: 330 },
      { x: 585, y: 40, w: 22, h: 320 },
      { x: 75, y: 245, w: 95, h: 20 },
      { x: 227, y: 215, w: 53, h: 20 },
      { x: 347, y: 235, w: 68, h: 20 },
      { x: 477, y: 200, w: 58, h: 20 }
    ],
    nodes: [
      { id: "S0", x: 115, y: 390, type: "boost", radius: 20, pulseRadius: 165 },
      { id: "T1", x: 65, y: 290, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R1", x: 185, y: 255, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R2", x: 155, y: 135, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T2", x: 195, y: 75, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R3", x: 275, y: 95, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R4", x: 298, y: 185, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R5", x: 295, y: 295, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T3", x: 285, y: 415, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R6", x: 385, y: 415, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R7", x: 430, y: 295, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R8", x: 435, y: 175, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T4", x: 440, y: 75, type: "target", radius: 17, pulseRadius: 90 },
      { id: "R9", x: 525, y: 105, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R10", x: 555, y: 235, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "R11", x: 555, y: 365, type: "relay", radius: 15, pulseRadius: 125 },
      { id: "T5", x: 655, y: 395, type: "target", radius: 17, pulseRadius: 90 }
    ]
  },
  {
    id: 5,
    name: "Final Chain",
    difficulty: "Extreme",
    timeLimit: 40,
    cardDesc: "Moving objects, sliding gate, static walls, and dynamic red hazard orbs.",
    instruction: "Level 5: Avoid red Hazard Orbs, pass the sliding gate, and align every moving node!",
    howToPlay: {
      objective: "Execute a 3-branch chain reaction to activate all 5 targets without touching any red Hazard Orb.",
      challenges: "Combines static walls, a sliding gate, 3 continuously moving nodes, 2 patrolling hazards, and a 40s clock.",
      controls: "Observe the full 4.6s cycle, then click/tap or press Enter/Space in the safe window. Esc returns to Menu."
    },
    obstacles: [
      { x: 255, y: 145, w: 24, h: 65 },
      { x: 255, y: 295, w: 24, h: 65 },
      { x: 510, y: 280, w: 22, h: 90 },
      {
        x: 370,
        y: 165,
        w: 22,
        h: 95,
        motion: { type: "linear", ax: 370, ay: 165, bx: 370, by: 268, period: 4.6, phase: 0.55 }
      }
    ],
    nodes: [
      { id: "S0", x: 150, y: 250, type: "boost", radius: 20, pulseRadius: 165 },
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
      { id: "R_decoy", x: 115, y: 415, type: "relay", radius: 15, pulseRadius: 125 },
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
  phase: "BRIEFING", // 'BRIEFING' | 'READY' | 'CHAINING' | 'WIN_DELAY' | 'WON' | 'LOST'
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
  lifelinesUsed: [false, false, false],
  activeHintLevel: 0, // 0=none, 1=region, 2=direction, 3=reveal
  hintSolution: null,
  hintPopupOpen: false,
  hintPulseClock: 0,
  lastTimestamp: 0,
  rafId: null
};

// -------------------- DOM REFERENCES --------------------
const menuScreen = document.getElementById("menu-screen");
const gameScreen = document.getElementById("game-screen");
const levelCardsContainer = document.getElementById("level-cards");
const campaignProgress = document.getElementById("campaign-progress");
const lockFeedback = document.getElementById("lock-feedback");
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

const levelHowToOverlay = document.getElementById("level-howto-overlay");
const briefingLevelTag = document.getElementById("briefing-level-tag");
const briefingDifficulty = document.getElementById("briefing-difficulty");
const briefingTitle = document.getElementById("briefing-title");
const briefingDesc = document.getElementById("briefing-desc");
const briefingObjective = document.getElementById("briefing-objective");
const briefingChallenges = document.getElementById("briefing-challenges");
const briefingControls = document.getElementById("briefing-controls");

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

const lifelinesRemaining = document.getElementById("lifelines-remaining");
const hintButtons = [
  document.getElementById("hint-1-btn"),
  document.getElementById("hint-2-btn"),
  document.getElementById("hint-3-btn")
];
const hintPopupOverlay = document.getElementById("hint-popup-overlay");
const hintPopupCard = document.getElementById("hint-popup-card");
const hintPopupNum = document.getElementById("hint-popup-num");
const hintPopupIcon = document.getElementById("hint-popup-icon");
const hintPopupTitle = document.getElementById("hint-popup-title");
const hintPopupHeadline = document.getElementById("hint-popup-headline");
const hintPopupText = document.getElementById("hint-popup-text");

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
const PROGRESS_STORAGE_KEY = "chain_reaction_5level_progress";

function getDifficultyBadgeClass(difficulty) {
  switch (difficulty) {
    case "Easy":
      return "badge-easy";
    case "Medium":
      return "badge-medium";
    case "Medium-Hard":
      return "badge-medium-hard";
    case "Hard":
      return "badge-hard";
    case "Extreme":
      return "badge-extreme";
    default:
      return "badge-easy";
  }
}

function isLevelUnlocked(levelId) {
  if (levelId <= 1) return true;
  for (let id = 1; id < levelId; id++) {
    if (!state.completedLevels.has(id)) {
      return false;
    }
  }
  return true;
}

function getNextPlayableLevelIndex() {
  for (let i = 0; i < LEVELS.length; i++) {
    if (isLevelUnlocked(LEVELS[i].id) && !state.completedLevels.has(LEVELS[i].id)) {
      return i;
    }
  }
  return 0;
}

function loadProgress() {
  try {
    const saved = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed.completed)) {
        const validIds = parsed.completed.filter((id) => id >= 1 && id <= LEVELS.length);
        state.completedLevels = new Set(validIds);
      }
      if (parsed.bestScores && typeof parsed.bestScores === "object") {
        const cleanScores = {};
        LEVELS.forEach((lvl) => {
          if (typeof parsed.bestScores[lvl.id] === "number") {
            cleanScores[lvl.id] = parsed.bestScores[lvl.id];
          }
        });
        state.bestScores = cleanScores;
      }
    }
  } catch (_) {
    // Ignore storage errors on restricted local file origins
  }
}

function saveProgress() {
  try {
    localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({
        completed: Array.from(state.completedLevels).filter((id) => id >= 1 && id <= LEVELS.length),
        bestScores: state.bestScores
      })
    );
  } catch (_) {
    // Ignore storage errors
  }
}

function showLockFeedback(message) {
  lockFeedback.textContent = message;
  lockFeedback.classList.remove("hidden");
}

function hideLockFeedback() {
  lockFeedback.textContent = "";
  lockFeedback.classList.add("hidden");
}

function resetProgress() {
  state.completedLevels = new Set();
  state.bestScores = {};
  try {
    localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch (_) {
    // Ignore storage errors
  }
  renderLevelMenu();
  showLockFeedback("Progress reset. Complete Level 1 to unlock the next levels.");
}

function renderLevelMenu() {
  levelCardsContainer.innerHTML = "";
  campaignProgress.textContent = `${state.completedLevels.size} / ${LEVELS.length} Cleared`;

  LEVELS.forEach((lvl, idx) => {
    const card = document.createElement("button");
    card.type = "button";

    const unlocked = isLevelUnlocked(lvl.id);
    const isCompleted = state.completedLevels.has(lvl.id);
    const best = state.bestScores[lvl.id];
    const diffClass = getDifficultyBadgeClass(lvl.difficulty);

    const cardClasses = ["level-card"];
    if (!unlocked) cardClasses.push("locked");
    if (isCompleted) cardClasses.push("completed");
    card.className = cardClasses.join(" ");
    card.setAttribute("aria-disabled", unlocked ? "false" : "true");

    let statusLabel = "&#128274; Locked";
    let statusClass = "status-locked";
    if (isCompleted) {
      statusLabel = "&#10003; Completed · Replay";
      statusClass = "status-done";
    } else if (unlocked) {
      statusLabel = "Play &rarr;";
      statusClass = "";
    }

    card.innerHTML = `
      <div>
        <div class="level-card-top">
          <span class="level-number">LEVEL ${lvl.id}</span>
          <span class="badge ${diffClass}">${lvl.difficulty}</span>
        </div>
        <h3 class="level-card-title">${isCompleted ? "&#9733; " : !unlocked ? "&#128274; " : ""}${lvl.name}</h3>
        <p class="level-card-desc">${unlocked ? lvl.cardDesc : `Complete Level ${lvl.id - 1} to unlock.`}</p>
      </div>
      <div class="level-card-footer">
        <span>${best ? "Best: " + best : unlocked ? "Not played" : "Locked"}</span>
        <span class="${statusClass}">${statusLabel}</span>
      </div>
    `;

    card.addEventListener("click", () => {
      if (!isLevelUnlocked(lvl.id)) {
        showLockFeedback(`Complete Level ${lvl.id - 1} to unlock Level ${lvl.id}!`);
        return;
      }
      hideLockFeedback();
      startLevel(idx, true);
    });
    levelCardsContainer.appendChild(card);
  });
}

function showMenu() {
  state.screen = "menu";
  stopLoop();
  hideAllOverlays();
  hideLockFeedback();
  renderLevelMenu();
  gameScreen.classList.remove("active");
  menuScreen.classList.add("active");
}

function hideAllOverlays() {
  levelHowToOverlay.classList.add("hidden");
  hintPopupOverlay.classList.add("hidden");
  gameoverOverlay.classList.add("hidden");
  winOverlay.classList.add("hidden");
  congratsOverlay.classList.add("hidden");
}

// -------------------- SIMULATION-DRIVEN HINT SYSTEM --------------------
/**
 * Runs a headless chain-reaction simulation for one starting node at startClock.
 * Returns true if all targets activate without hitting any hazard orb.
 */
function simulateLevelCandidate(level, startIndex, startClock) {
  const obstacles = level.obstacles.map((o) => ({
    x: o.x,
    y: o.y,
    w: o.w,
    h: o.h,
    motion: o.motion ? { ...o.motion } : null
  }));
  const nodes = level.nodes.map((n) => ({
    id: n.id,
    x: n.x,
    y: n.y,
    type: n.type,
    radius: n.radius,
    pulseRadius: n.pulseRadius,
    motion: n.motion ? { ...n.motion } : null,
    activated: false
  }));

  const startNode = nodes[startIndex];
  if (!startNode || startNode.type === "hazard") return false;

  let clock = startClock;
  const dt = 0.02;

  const stepMotion = (t) => {
    for (let i = 0; i < obstacles.length; i++) {
      if (obstacles[i].motion) {
        const p = evaluateLinearMotion(obstacles[i].motion, t);
        obstacles[i].x = p.x;
        obstacles[i].y = p.y;
      }
    }
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].motion && !nodes[i].activated) {
        const p = evaluateLinearMotion(nodes[i].motion, t);
        nodes[i].x = p.x;
        nodes[i].y = p.y;
      }
    }
  };

  stepMotion(clock);

  const pulses = [];
  let hitHazard = false;

  const trigger = (node) => {
    if (node.activated) return;
    if (node.type === "hazard") {
      node.activated = true;
      hitHazard = true;
      return;
    }
    node.activated = true;
    pulses.push({
      x: node.x,
      y: node.y,
      radius: node.radius,
      maxRadius: node.pulseRadius,
      done: false,
      linger: 0
    });
  };

  trigger(startNode);

  for (let step = 0; step < 800; step++) {
    clock += dt;
    stepMotion(clock);

    let anyActive = false;
    for (let i = 0; i < pulses.length; i++) {
      const p = pulses[i];
      if (p.done) continue;
      anyActive = true;

      if (p.radius < p.maxRadius) {
        p.radius = Math.min(p.maxRadius, p.radius + PULSE_SPEED * dt);
        for (let j = 0; j < nodes.length; j++) {
          const n = nodes[j];
          if (n.activated) continue;
          if (distance(p.x, p.y, n.x, n.y) <= p.radius + n.radius) {
            if (hasLineOfSight(p.x, p.y, n.x, n.y, obstacles)) {
              trigger(n);
              if (hitHazard) return false;
            }
          }
        }
      } else {
        p.linger += dt;
        if (p.linger >= PULSE_LINGER) p.done = true;
      }
    }

    let targetsLeft = 0;
    for (let j = 0; j < nodes.length; j++) {
      if (nodes[j].type === "target" && !nodes[j].activated) targetsLeft++;
    }
    if (targetsLeft === 0) return true;
    if (!anyActive) return false;
  }
  return false;
}

/**
 * Finds a valid starting ball for the given level by running the real physics solver.
 */
function solveLevelForHint(level) {
  let maxPeriod = 0;
  for (let i = 0; i < level.nodes.length; i++) {
    if (level.nodes[i].motion && level.nodes[i].motion.period > maxPeriod) {
      maxPeriod = level.nodes[i].motion.period;
    }
  }
  for (let i = 0; i < level.obstacles.length; i++) {
    if (level.obstacles[i].motion && level.obstacles[i].motion.period > maxPeriod) {
      maxPeriod = level.obstacles[i].motion.period;
    }
  }

  const isTimed = maxPeriod > 0;
  const sampleTimes = [];
  if (isTimed) {
    for (let t = 0; t <= maxPeriod + 0.01; t += 0.1) {
      sampleTimes.push(Number(t.toFixed(2)));
    }
  } else {
    sampleTimes.push(0);
  }

  let bestSolution = null;

  for (let i = 0; i < level.nodes.length; i++) {
    const node = level.nodes[i];
    if (node.type === "hazard") continue;

    const winTimes = [];
    for (let s = 0; s < sampleTimes.length; s++) {
      if (simulateLevelCandidate(level, i, sampleTimes[s])) {
        winTimes.push(sampleTimes[s]);
      }
    }

    if (winTimes.length > 0) {
      if (!bestSolution || winTimes.length > bestSolution.winTimes.length) {
        bestSolution = {
          nodeIndex: i,
          nodeId: node.id,
          x: node.x,
          y: node.y,
          type: node.type,
          pulseRadius: node.pulseRadius,
          isTimed,
          cyclePeriod: maxPeriod,
          winTimes
        };
      }
    }
  }

  return bestSolution;
}

function getBoardRegionLabel(x, y) {
  const vertical = y < 175 ? "upper" : y > 325 ? "lower" : "middle";
  const horizontal = x < 280 ? "left" : x > 520 ? "right" : "center";
  return `${vertical}-${horizontal}`;
}

function buildHintContent(hintNumber) {
  const level = LEVELS[state.currentLevelIndex];
  const sol = state.hintSolution;

  if (!sol) {
    return {
      numText: `LIFELINE ${hintNumber} OF 3`,
      title: "Clue",
      icon: "💡",
      headline: null,
      text: "Check the node range previews around the walls and trigger the widest-reaching relay."
    };
  }

  const targetCount = level.nodes.filter((n) => n.type === "target").length;
  const hasHazards = level.nodes.some((n) => n.type === "hazard");
  const region = getBoardRegionLabel(sol.x, sol.y);

  if (hintNumber === 1) {
    const reachCue =
      sol.type === "boost"
        ? "Look for a larger cyan Boost node whose wider pulse can start multiple branches or jump a wider gap."
        : "Focus on a node with clear line-of-sight around the walls so the pulse doesn't stop early.";
    const timingCue = sol.isTimed
      ? " Because objects move continuously, watch the dashed tracks until the moving bridges line up."
      : ` One good chain can reach all ${targetCount} orange targets without touching any wrong dead-end.`;
    return {
      numText: "LIFELINE 1 OF 3",
      title: "Small Clue",
      icon: "💡",
      headline: null,
      text: `${reachCue}${timingCue} A broad region is softly highlighted on the board.`
    };
  }

  if (hintNumber === 2) {
    const roleLabel = sol.type === "boost" ? "wider cyan Boost node" : "starting relay";
    const hazardCue = hasHazards
      ? " Also watch the red Hazard Orbs—fire only when pulses won't clip them."
      : "";
    return {
      numText: "LIFELINE 2 OF 3",
      title: "Direction Hint",
      icon: "❓",
      headline: null,
      text: `The correct starting ball is in the ${region} section of the board (look near the ${roleLabel}).${hazardCue} A search zone is now marked on the board.`
    };
  }

  const timingNote = sol.isTimed
    ? " Watch the moving objects along the dashed tracks and click it when the path aligns!"
    : " Click this highlighted ball to trigger the complete chain reaction!";
  return {
    numText: "LIFELINE 3 OF 3",
    title: "Reveal the Ball",
    icon: "✨",
    headline: "THIS IS YOUR STARTING BALL!",
    text: `Your valid starting ball is highlighted with a pulsing ring in the ${region} section.${timingNote}`
  };
}

function updateLifelinesUI() {
  let remaining = 0;
  for (let i = 0; i < 3; i++) {
    if (!state.lifelinesUsed[i]) remaining++;
  }
  lifelinesRemaining.textContent = `${remaining} / 3 Left`;

  const canUseLifelines =
    state.screen === "game" && state.phase === "READY" && !state.hintPopupOpen;

  for (let i = 0; i < 3; i++) {
    const btn = hintButtons[i];
    const used = state.lifelinesUsed[i];
    btn.classList.toggle("used", used);
    btn.disabled = used || !canUseLifelines;
  }
}

function useLifeline(hintNumber) {
  const idx = hintNumber - 1;
  if (state.screen !== "game" || state.phase !== "READY" || state.hintPopupOpen) return;
  if (state.lifelinesUsed[idx]) return;

  state.lifelinesUsed[idx] = true;
  state.activeHintLevel = Math.max(state.activeHintLevel, hintNumber);

  const data = buildHintContent(hintNumber);
  hintPopupNum.textContent = data.numText;
  hintPopupIcon.textContent = data.icon;
  hintPopupTitle.textContent = data.title;
  hintPopupText.textContent = data.text;

  if (data.headline) {
    hintPopupHeadline.textContent = data.headline;
    hintPopupHeadline.classList.remove("hidden");
  } else {
    hintPopupHeadline.classList.add("hidden");
  }

  hintPopupCard.className = `overlay-card hint-card hint-theme-${hintNumber}`;
  state.hintPopupOpen = true;
  hintPopupOverlay.classList.remove("hidden");
  updateLifelinesUI();
}

function closeHintPopup() {
  if (!state.hintPopupOpen) return;
  state.hintPopupOpen = false;
  hintPopupOverlay.classList.add("hidden");
  updateLifelinesUI();
}

function showLevelBriefing(level) {
  state.phase = "BRIEFING";
  briefingLevelTag.textContent = `LEVEL ${level.id} OF ${LEVELS.length}`;
  briefingDifficulty.textContent = level.difficulty;
  briefingDifficulty.className = `badge ${getDifficultyBadgeClass(level.difficulty)}`;
  briefingTitle.textContent = `Level ${level.id}: ${level.name}`;
  briefingDesc.textContent = level.cardDesc;
  briefingObjective.textContent = level.howToPlay.objective;
  briefingChallenges.textContent = level.howToPlay.challenges;
  briefingControls.textContent = level.howToPlay.controls;
  levelHowToOverlay.classList.remove("hidden");
  updateLifelinesUI();
}

function dismissLevelBriefing() {
  if (state.phase !== "BRIEFING") return;
  levelHowToOverlay.classList.add("hidden");
  state.phase = "READY";
  updateLifelinesUI();
}

function startLevel(index, showBriefing = true) {
  const level = LEVELS[index];
  if (!level || !isLevelUnlocked(level.id)) return;

  state.currentLevelIndex = index;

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

  // Reset lifelines and compute real simulation solution for this level
  state.lifelinesUsed = [false, false, false];
  state.activeHintLevel = 0;
  state.hintPopupOpen = false;
  state.hintPulseClock = 0;
  state.hintSolution = solveLevelForHint(level);

  hideAllOverlays();

  // Switch screens
  menuScreen.classList.remove("active");
  gameScreen.classList.add("active");
  state.screen = "game";

  // Update static HUD labels
  hudLevel.textContent = `${level.id} - ${level.name}`;
  hudDifficulty.textContent = level.difficulty;
  hudDifficulty.className = `badge ${getDifficultyBadgeClass(level.difficulty)}`;

  instructionText.textContent = level.instruction;
  attemptStatus.textContent = "1 Click Available";
  attemptStatus.classList.remove("used");

  if (showBriefing) {
    showLevelBriefing(level);
  } else {
    state.phase = "READY";
  }

  updateLifelinesUI();
  updateHUD();
  draw();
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
  if (state.phase !== "READY" || state.hintPopupOpen) return;
  const node = state.nodes[nodeIndex];
  if (!node || node.type === "hazard") return;

  state.phase = "CHAINING";
  state.hoverNodeIndex = -1;
  state.keyboardNodeIndex = -1;
  updateLifelinesUI();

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
  state.activeHintLevel = 0;
  state.hintPopupOpen = false;
  updateLifelinesUI();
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
  state.activeHintLevel = 0;
  state.hintPopupOpen = false;
  updateLifelinesUI();

  const missed = getRemainingTargets();
  gameoverReason.textContent = reason;
  gameoverScore.textContent = String(state.score);
  gameoverMissed.textContent = String(missed);
  gameoverOverlay.classList.remove("hidden");
}

// -------------------- UPDATE LOOP --------------------
function update(dt) {
  const level = LEVELS[state.currentLevelIndex];
  state.hintPulseClock += dt;

  if ((state.phase === "READY" || state.phase === "CHAINING") && !state.hintPopupOpen) {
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

function drawHintEffect() {
  if (state.phase !== "READY" || !state.activeHintLevel || !state.hintSolution) return;
  const sol = state.hintSolution;
  const targetNode = state.nodes[sol.nodeIndex];
  if (!targetNode) return;

  ctx.save();

  if (state.activeHintLevel === 1) {
    // Hint 1: Soft broad board region highlight
    const regionX = sol.x < 400 ? 220 : 580;
    const regionY = sol.y < 180 ? 150 : sol.y > 320 ? 350 : 250;
    ctx.fillStyle = "rgba(6, 182, 212, 0.08)";
    ctx.strokeStyle = "rgba(6, 182, 212, 0.45)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(regionX, regionY, 165, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (state.activeHintLevel === 2) {
    // Hint 2: Narrowed directional search zone around the candidate area
    const zoneX = Math.min(715, Math.max(85, sol.x + 20));
    const zoneY = Math.min(420, Math.max(80, sol.y - 16));
    ctx.fillStyle = "rgba(249, 115, 22, 0.1)";
    ctx.strokeStyle = "rgba(249, 115, 22, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(zoneX, zoneY, 76, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (state.activeHintLevel === 3) {
    // Hint 3: Exact pulsing highlight on the valid starting ball
    const pulse = 0.5 + 0.5 * Math.sin(state.hintPulseClock * 6);
    const ringRadius = targetNode.radius + 9 + pulse * 7;

    ctx.beginPath();
    ctx.arc(targetNode.x, targetNode.y, ringRadius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(250, 204, 21, 0.14)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fde047";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(targetNode.x, targetNode.y, targetNode.radius + 4, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#c084fc";
    ctx.stroke();

    // Label above or below the revealed starting ball
    const labelY = targetNode.y > 55 ? targetNode.y - targetNode.radius - 16 : targetNode.y + targetNode.radius + 22;
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.fillText("START HERE", targetNode.x, labelY);
  }

  ctx.restore();
}

function draw() {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawGrid();
  drawHintEffect();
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

  if (state.hintPopupOpen) {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      closeHintPopup();
    }
    return;
  }

  if (e.key === "r" || e.key === "R") {
    e.preventDefault();
    startLevel(state.currentLevelIndex, false);
    return;
  }

  if (e.key === "Escape") {
    e.preventDefault();
    showMenu();
    return;
  }

  if (state.phase === "BRIEFING") {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      dismissLevelBriefing();
    }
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
  startLevel(getNextPlayableLevelIndex(), true);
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

document.getElementById("start-level-btn").addEventListener("click", dismissLevelBriefing);
document.getElementById("briefing-home-btn").addEventListener("click", showMenu);

document.getElementById("hint-1-btn").addEventListener("click", () => useLifeline(1));
document.getElementById("hint-2-btn").addEventListener("click", () => useLifeline(2));
document.getElementById("hint-3-btn").addEventListener("click", () => useLifeline(3));
document.getElementById("close-hint-btn").addEventListener("click", closeHintPopup);
hintPopupOverlay.addEventListener("click", (e) => {
  if (e.target === hintPopupOverlay) {
    closeHintPopup();
  }
});

document.getElementById("level-guide-btn").addEventListener("click", () => {
  if (state.phase === "READY") {
    showLevelBriefing(LEVELS[state.currentLevelIndex]);
  }
});

document.getElementById("restart-btn").addEventListener("click", () => {
  startLevel(state.currentLevelIndex, false);
});

document.getElementById("home-btn").addEventListener("click", showMenu);
document.getElementById("retry-btn").addEventListener("click", () => {
  startLevel(state.currentLevelIndex, false);
});
document.getElementById("gameover-home-btn").addEventListener("click", showMenu);

document.getElementById("reset-progress-btn").addEventListener("click", resetProgress);

document.getElementById("next-level-btn").addEventListener("click", () => {
  if (state.currentLevelIndex + 1 < LEVELS.length) {
    startLevel(state.currentLevelIndex + 1, true);
  }
});
document.getElementById("win-replay-btn").addEventListener("click", () => {
  startLevel(state.currentLevelIndex, true);
});
document.getElementById("win-home-btn").addEventListener("click", showMenu);

document.getElementById("play-again-btn").addEventListener("click", () => {
  startLevel(0, true);
});
document.getElementById("congrats-home-btn").addEventListener("click", showMenu);

// -------------------- INITIALIZATION --------------------
loadProgress();
renderLevelMenu();
