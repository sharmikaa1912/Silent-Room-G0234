(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const startScreen = document.getElementById("startScreen");
  const menuPanels = Array.from(document.querySelectorAll(".menu-panel"));
  const levelButtons = Array.from(document.querySelectorAll(".level-button"));
  const playLevelLabel = document.getElementById("playLevelLabel");
  const levelProgress = document.getElementById("levelProgress");
  const progressStorageNotice = document.getElementById("progressStorageNotice");
  const resultScreen = document.getElementById("resultScreen");
  const pauseScreen = document.getElementById("pauseScreen");
  const hud = document.getElementById("hud");
  const startButton = document.getElementById("startButton");
  const instructionsButton = document.getElementById("instructionsButton");
  const settingsButton = document.getElementById("settingsButton");
  const exitButton = document.getElementById("exitButton");
  const instructionsBackButton = document.getElementById("instructionsBackButton");
  const settingsBackButton = document.getElementById("settingsBackButton");
  const exitBackButton = document.getElementById("exitBackButton");
  const settingsSoundButton = document.getElementById("settingsSoundButton");
  const settingsVolumeSlider = document.getElementById("settingsVolumeSlider");
  const settingsFlashlightButton = document.getElementById("settingsFlashlightButton");
  const restartButton = document.getElementById("restartButton");
  const mainMenuButton = document.getElementById("mainMenuButton");
  const pauseButton = document.getElementById("pauseButton");
  const resumeButton = document.getElementById("resumeButton");
  const pauseRestartButton = document.getElementById("pauseRestartButton");
  const pauseMenuButton = document.getElementById("pauseMenuButton");
  const flashlightButton = document.getElementById("flashlightButton");
  const soundButton = document.getElementById("soundButton");
  const volumeSlider = document.getElementById("volumeSlider");
  const statusText = document.getElementById("statusText");
  const scoreValue = document.getElementById("scoreValue");
  const timerValue = document.getElementById("timerValue");
  const healthStatus = document.getElementById("healthStatus");
  const healthValue = document.getElementById("healthValue");
  const healthMeter = document.getElementById("healthMeter");
  const healthMeterFill = document.getElementById("healthMeterFill");
  const noiseMeter = document.getElementById("noiseMeter");
  const noiseMeterFill = document.getElementById("noiseMeterFill");
  const noiseLabel = document.getElementById("noiseLabel");
  const objectiveText = document.getElementById("objectiveText");
  const stealthStatus = document.getElementById("stealthStatus");
  const levelLabel = document.getElementById("levelLabel");
  const timerLabel = document.getElementById("timerLabel");
  const footerLevel = document.getElementById("footerLevel");
  const resultTitle = document.getElementById("resultTitle");
  const resultMessage = document.getElementById("resultMessage");
  const resultEyebrow = document.getElementById("resultEyebrow");
  const resultEmblem = document.getElementById("resultEmblem");
  const resultScore = document.getElementById("resultScore");
  const resultScoreCaption = document.getElementById("resultScoreCaption");
  const nextLevelButton = document.getElementById("nextLevelButton");

  const TILE = 40;
  const WALK_SPEED = 82;
  const RUN_SPEED = 175;
  const LOUD_NOISE_THRESHOLD = .65;
  const QUIET_HEARING_DISTANCE = 90;
  const LOUD_HEARING_DISTANCE = 300;
  const HEALTH_DRAIN_DISTANCE = 150;
  const HEALTH_DRAIN_RATE = 18;
  const HEALTH_RECOVERY_RATE = 8;
  const LEVEL_TWO_TIME_LIMIT = 60;
  const LEVEL_FIVE_TIME_LIMIT = 65;
  const LEVEL_TWO_SHIFT_INTERVAL = 8;
  const LEVEL_FIVE_SHIFT_INTERVAL = 7;
  const LEVEL_FOUR_SHIFT_INTERVAL = 10;
  const LEVEL_COUNT = 5;
  const PROGRESS_STORAGE_KEY = "silentRoomProgress";
  const COLS = 24;
  const ROWS = 16;
  const WIDTH = COLS * TILE;
  const HEIGHT = ROWS * TILE;
  const map = Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: COLS }, (_, x) => x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1 ? 1 : 0)
  );
  const dustParticles = Array.from({ length: 24 }, (_, index) => ({
    x: (index * 173 + 29) % WIDTH,
    y: (index * 97 + 53) % HEIGHT,
    speed: .7 + (index % 5) * .23,
    phase: index * 1.37,
    size: index % 6 === 0 ? 2 : 1
  }));

  const levelOneFurniture = [
    { type: "sofa", x: 5, y: 7, w: 2, h: 1 },
    { type: "table", x: 16, y: 9, w: 2, h: 1 }
  ];
  const levelTwoPatterns = [
    {
      walls: [
        { axis: "vertical", line: 7, from: 2, to: 13, openings: [7] },
        { axis: "vertical", line: 15, from: 2, to: 13, openings: [10] },
        { axis: "horizontal", line: 9, from: 8, to: 21, openings: [14] }
      ],
      furniture: [
        { type: "sofa", x: 4, y: 7, w: 2, h: 1 },
        { type: "table", x: 18, y: 11, w: 2, h: 1 }
      ]
    },
    {
      walls: [
        { axis: "vertical", line: 10, from: 2, to: 13, openings: [4, 10] },
        { axis: "horizontal", line: 6, from: 3, to: 9, openings: [6] },
        { axis: "horizontal", line: 11, from: 11, to: 21, openings: [17] }
      ],
      furniture: [
        { type: "table", x: 14, y: 3, w: 2, h: 1 },
        { type: "sofa", x: 5, y: 10, w: 2, h: 1 }
      ]
    },
    {
      walls: [
        { axis: "vertical", line: 16, from: 2, to: 13, openings: [5, 11] },
        { axis: "horizontal", line: 5, from: 3, to: 15, openings: [8] },
        { axis: "horizontal", line: 10, from: 3, to: 15, openings: [12] }
      ],
      furniture: [
        { type: "chair", x: 6, y: 4, w: 1, h: 1 },
        { type: "cabinet", x: 18, y: 8, w: 1, h: 1 }
      ]
    }
  ];
  const levelThreeWalls = makeWallTiles([
    { axis: "horizontal", line: 5, from: 1, to: 22, openings: [] },
    { axis: "horizontal", line: 10, from: 1, to: 22, openings: [] }
  ]);
  const levelFourPatterns = [
    {
      walls: [
        { axis: "vertical", line: 8, from: 3, to: 12, openings: [7] },
        { axis: "horizontal", line: 9, from: 9, to: 21, openings: [15] }
      ],
      furniture: [
        { type: "table", x: 13, y: 4, w: 2, h: 1 },
        { type: "sofa", x: 5, y: 11, w: 2, h: 1 }
      ],
      hazards: [
        { type: "glass", x: 5, y: 12 }, { type: "glass", x: 6, y: 12 },
        { type: "cans", x: 11, y: 8 }, { type: "wood", x: 14, y: 8 },
        { type: "trap", x: 18, y: 8 }, { type: "wood", x: 19, y: 5 },
        { type: "glass", x: 3, y: 9 }, { type: "cans", x: 20, y: 12 }
      ]
    },
    {
      walls: [
        { axis: "vertical", line: 13, from: 2, to: 13, openings: [8] },
        { axis: "horizontal", line: 6, from: 3, to: 12, openings: [5] },
        { axis: "horizontal", line: 11, from: 14, to: 21, openings: [18] }
      ],
      furniture: [
        { type: "sofa", x: 4, y: 4, w: 2, h: 1 },
        { type: "table", x: 17, y: 6, w: 2, h: 1 }
      ],
      hazards: [
        { type: "glass", x: 9, y: 10 }, { type: "wood", x: 10, y: 10 },
        { type: "cans", x: 15, y: 8 }, { type: "trap", x: 7, y: 4 },
        { type: "wood", x: 19, y: 12 }, { type: "cans", x: 4, y: 9 },
        { type: "glass", x: 19, y: 3 }
      ]
    },
    {
      walls: [
        { axis: "vertical", line: 17, from: 3, to: 12, openings: [7] },
        { axis: "horizontal", line: 5, from: 4, to: 16, openings: [12] },
        { axis: "horizontal", line: 10, from: 3, to: 16, openings: [7] }
      ],
      furniture: [
        { type: "cabinet", x: 9, y: 3, w: 1, h: 1 },
        { type: "chair", x: 15, y: 12, w: 1, h: 1 }
      ],
      hazards: [
        { type: "glass", x: 6, y: 8 }, { type: "cans", x: 11, y: 7 },
        { type: "wood", x: 12, y: 9 }, { type: "trap", x: 19, y: 5 },
        { type: "wood", x: 4, y: 12 }, { type: "glass", x: 4, y: 7 },
        { type: "cans", x: 19, y: 9 }
      ]
    }
  ];
  const levelFivePatterns = [
    {
      walls: [
        { axis: "vertical", line: 7, from: 1, to: 14, openings: [5, 11] },
        { axis: "vertical", line: 15, from: 1, to: 14, openings: [7, 10] },
        { axis: "horizontal", line: 9, from: 1, to: 22, openings: [12, 18] }
      ],
      furniture: [],
      hazards: [
        { type: "glass", x: 4, y: 12 }, { type: "wood", x: 9, y: 8 },
        { type: "cans", x: 19, y: 5 }, { type: "trap", x: 12, y: 12 }
      ]
    },
    {
      walls: [
        { axis: "vertical", line: 10, from: 1, to: 14, openings: [4, 8, 12] },
        { axis: "horizontal", line: 5, from: 1, to: 22, openings: [6, 15] },
        { axis: "horizontal", line: 11, from: 1, to: 22, openings: [8, 17] }
      ],
      furniture: [],
      hazards: [
        { type: "glass", x: 5, y: 8 }, { type: "trap", x: 18, y: 9 },
        { type: "cans", x: 11, y: 3 }, { type: "wood", x: 19, y: 12 }
      ]
    },
    {
      walls: [
        { axis: "vertical", line: 7, from: 1, to: 14, openings: [10] },
        { axis: "vertical", line: 14, from: 1, to: 14, openings: [5, 9, 11] },
        { axis: "horizontal", line: 5, from: 1, to: 13, openings: [8] },
        { axis: "horizontal", line: 10, from: 1, to: 22, openings: [7, 15] }
      ],
      furniture: [],
      hazards: [
        { type: "cans", x: 4, y: 9 }, { type: "glass", x: 12, y: 12 },
        { type: "trap", x: 20, y: 4 }, { type: "wood", x: 8, y: 6 }
      ]
    }
  ];

  function makeFurnitureTiles(items) {
    const tiles = new Set();
    items.forEach((item) => {
      for (let y = item.y; y < item.y + item.h; y++) {
        for (let x = item.x; x < item.x + item.w; x++) tiles.add(`${x},${y}`);
      }
    });
    return tiles;
  }

  function makeWallTiles(segments) {
    const tiles = new Set();
    segments.forEach((segment) => {
      for (let position = segment.from; position <= segment.to; position++) {
        if (segment.openings.includes(position)) continue;
        const x = segment.axis === "vertical" ? segment.line : position;
        const y = segment.axis === "vertical" ? position : segment.line;
        tiles.add(`${x},${y}`);
      }
    });
    return tiles;
  }

  function makeHazardMap(hazards) {
    return new Map(hazards.map((hazard) => [`${hazard.x},${hazard.y}`, hazard]));
  }

  const preparedLevelTwoPatterns = levelTwoPatterns.map((pattern) => ({
    wallTiles: makeWallTiles(pattern.walls),
    furniture: pattern.furniture,
    furnitureTiles: makeFurnitureTiles(pattern.furniture)
  }));
  const preparedLevelFourPatterns = levelFourPatterns.map((pattern) => ({
    wallTiles: makeWallTiles(pattern.walls),
    furniture: pattern.furniture,
    furnitureTiles: makeFurnitureTiles(pattern.furniture),
    hazards: pattern.hazards,
    hazardMap: makeHazardMap(pattern.hazards)
  }));
  const preparedLevelFivePatterns = levelFivePatterns.map((pattern) => ({
    wallTiles: makeWallTiles(pattern.walls),
    furniture: pattern.furniture,
    furnitureTiles: makeFurnitureTiles(pattern.furniture),
    hazards: pattern.hazards,
    hazardMap: makeHazardMap(pattern.hazards)
  }));
  const LEVEL_NAMES = {
    1: "The First Silence",
    2: "Shifting Shadows",
    3: "Haunted Corridor",
    4: "The Sound Trap",
    5: "The Final Silence"
  };
  let progressStorageAvailable = true;
  const completedLevels = loadCompletedLevels();
  let unlockedLevel = calculateUnlockedLevel();

  function loadCompletedLevels() {
    try {
      const savedProgress = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!savedProgress) return new Set();
      let progress;
      try {
        progress = JSON.parse(savedProgress);
      } catch (error) {
        return new Set();
      }
      if (!progress || !Array.isArray(progress.completedLevels)) return new Set();
      const savedLevels = new Set(progress.completedLevels.filter((level) =>
        Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT
      ));
      const validCompletions = new Set();
      for (let level = 1; level <= LEVEL_COUNT && savedLevels.has(level); level++) {
        validCompletions.add(level);
      }
      return validCompletions;
    } catch (error) {
      progressStorageAvailable = false;
      return new Set();
    }
  }

  function calculateUnlockedLevel() {
    let level = 1;
    while (level < LEVEL_COUNT && completedLevels.has(level)) level++;
    return level;
  }

  function saveProgress() {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({
        completedLevels: Array.from(completedLevels).sort((a, b) => a - b)
      }));
      progressStorageAvailable = true;
    } catch (error) {
      progressStorageAvailable = false;
    }
    updateProgressMenu();
  }

  function updateProgressMenu() {
    unlockedLevel = calculateUnlockedLevel();
    const clearedCount = completedLevels.size;
    levelProgress.textContent = `COMPLETED: ${clearedCount} / ${LEVEL_COUNT}`;
    progressStorageNotice.hidden = progressStorageAvailable;
    levelButtons.forEach((button) => {
      const level = Number(button.dataset.level);
      const unlocked = level <= unlockedLevel;
      button.disabled = !unlocked;
      button.textContent = `LEVEL ${level}${unlocked ? completedLevels.has(level) ? " · CLEARED" : " · UNLOCKED" : " · LOCKED"}`;
      button.setAttribute("aria-label", `Level ${level}${unlocked ? completedLevels.has(level) ? ", completed" : ", unlocked" : ", locked"}`);
    });
    const nextLevel = Array.from({ length: unlockedLevel }, (_, index) => index + 1)
      .find((level) => !completedLevels.has(level)) || unlockedLevel;
    playLevelLabel.textContent = `Play Level ${nextLevel}`;
  }
  let furniture = levelOneFurniture;
  let furnitureTiles = makeFurnitureTiles(furniture);
  let dynamicWallTiles = new Set();
  let staticWallTiles = new Set();
  let activeHazards = [];
  let activeHazardMap = new Map();
  let exitSpot = { x: 21, y: 2 };
  const patrolSpots = [{ x: 20, y: 4 }];
  const heldKeys = new Set();
  let player;
  let ghost;
  let extraEnemies = [];
  let running = false;
  let paused = false;
  let ended = false;
  let lastTime = 0;
  let loopGeneration = 0;
  let pathTimer = 0;
  let audioContext = null;
  let masterGain = null;
  let ambientStarted = false;
  let noiseBuffer = null;
  let flashlightOn = true;
  let soundOn = true;
  let volumeLevel = .5;
  let footstepTimer = 0;
  let lastMonsterSound = 0;
  let score = 0;
  let elapsedTime = 0;
  let displayedSeconds = -1;
  let currentLevel = 1;
  let replayTargetLevel = 1;
  let remainingTime = LEVEL_TWO_TIME_LIMIT;
  let shiftingTime = 0;
  let levelFourShiftingTime = 0;
  let levelFiveShiftingTime = 0;
  let layoutIndex = 0;

  function centerOf(tile) {
    return { x: (tile.x + .5) * TILE, y: (tile.y + .5) * TILE };
  }

  function makePatrolEnemy(tile, speed, direction) {
    return {
      ...centerOf(tile),
      radius: 12,
      speed,
      direction,
      minX: centerOf({ x: 3, y: 0 }).x,
      maxX: centerOf({ x: 20, y: 0 }).x,
      mode: "patrol",
      path: [],
      heardPosition: null
    };
  }

  function startLevel(level, preserveScore = false) {
    if (!Number.isInteger(level) || level < 1 || level > unlockedLevel) {
      statusText.textContent = "COMPLETE THE PREVIOUS LEVEL TO UNLOCK THIS ROOM";
      return;
    }
    heldKeys.clear();
    paused = false;
    pauseScreen.hidden = true;
    currentLevel = level;
    if (!preserveScore) score = (level - 1) * 1000;
    player = {
      x: 2.5 * TILE,
      y: (currentLevel === 3 ? 8.5 : 13.5) * TILE,
      radius: 10,
      facing: { x: 1, y: 0 },
      speed: WALK_SPEED,
      noiseLevel: 0,
      noiseTimer: 0,
      lastHazardTile: null,
      health: 100
    };
    ghost = {
      ...centerOf(patrolSpots[0]),
      radius: 12,
      speed: 105,
      path: [],
      mode: "patrol",
      patrolIndex: 0,
      heardPosition: null
    };
    extraEnemies = [];
    elapsedTime = 0;
    remainingTime = currentLevel === 5 ? LEVEL_FIVE_TIME_LIMIT : LEVEL_TWO_TIME_LIMIT;
    displayedSeconds = -1;
    shiftingTime = 0;
    levelFourShiftingTime = 0;
    levelFiveShiftingTime = 0;
    layoutIndex = 0;
    exitSpot = currentLevel === 3 ? { x: 21, y: 8 } : { x: 21, y: 2 };
    staticWallTiles = new Set();
    activeHazards = [];
    activeHazardMap = new Map();
    if (currentLevel === 2) {
      applyLevelTwoPattern(0);
    } else if (currentLevel === 3) {
      staticWallTiles = levelThreeWalls;
      furniture = [];
      furnitureTiles = new Set();
      dynamicWallTiles = new Set();
      ghost = makePatrolEnemy({ x: 18, y: 6 }, 58, -1);
      extraEnemies = [
        makePatrolEnemy({ x: 5, y: 8 }, 72, 1),
        makePatrolEnemy({ x: 13, y: 7 }, 44, -1)
      ];
    } else if (currentLevel === 4) {
      applyLevelFourPattern(0);
    } else if (currentLevel === 5) {
      applyLevelFivePattern(0);
      ghost = makePatrolEnemy({ x: 18, y: 3 }, 84, -1);
      extraEnemies = [
        makePatrolEnemy({ x: 4, y: 8 }, 76, 1),
        makePatrolEnemy({ x: 19, y: 12 }, 96, -1)
      ];
    } else {
      furniture = levelOneFurniture;
      furnitureTiles = makeFurnitureTiles(furniture);
      dynamicWallTiles = new Set();
    }
    scoreValue.textContent = String(score).padStart(4, "0");
    timerLabel.textContent = currentLevel === 2 || currentLevel === 5 ? "TIME LEFT" : "TIME";
    levelLabel.textContent = `LEVEL ${currentLevel} · ${LEVEL_NAMES[currentLevel].toUpperCase()}`;
    footerLevel.textContent = String(currentLevel).padStart(2, "0");
    updateTimer();
    updateHealthHud();
    noiseMeterFill.style.width = "0%";
    noiseMeter.setAttribute("aria-valuenow", "0");
    noiseMeter.dataset.level = "still";
    noiseLabel.textContent = "STILL";
    objectiveText.textContent = ({
      1: "Reach the exit without being heard",
      2: "Avoid noise and reach the exit before time runs out",
      3: "Watch the patrols and reach the far door quietly",
      4: "Cross the shifting floor. Glass, cans, and traps will give you away.",
      5: "Reach the final escape door before time runs out. Stay quiet and evade the patrols."
    })[currentLevel];
    canvas.setAttribute("aria-label", `Level ${currentLevel}, ${LEVEL_NAMES[currentLevel]}. Use W, A, S, D or arrow keys to move.`);
    stealthStatus.textContent = "UNDETECTED";
    statusText.textContent = currentLevel === 2
      ? "THE WALLS ARE SHIFTING"
      : currentLevel === 4
        ? "THE FLOOR IS SHIFTING"
        : currentLevel === 5
          ? "THE FINAL ROOM IS LISTENING"
          : "THE ROOM IS LISTENING";
    resultScreen.hidden = true;
    startScreen.hidden = true;
    hud.hidden = false;
    ended = false;
    pathTimer = 0;
    footstepTimer = 0;
    lastMonsterSound = 0;
    if (soundOn) ensureAudio();
    startGameLoop();
    pauseButton.focus();
  }

  function showMenuPanel(panelId) {
    menuPanels.forEach((panel) => {
      panel.hidden = panel.id !== panelId;
    });
    const activePanel = menuPanels.find((panel) => panel.id === panelId);
    if (activePanel) activePanel.querySelector("button").focus();
  }

  function returnToMainMenu() {
    running = false;
    paused = false;
    ended = false;
    loopGeneration++;
    heldKeys.clear();
    hud.hidden = true;
    pauseScreen.hidden = true;
    resultScreen.hidden = true;
    startScreen.hidden = false;
    statusText.textContent = "THE ROOM IS LISTENING";
    showMenuPanel("menuHome");
    render();
  }

  function startGameLoop() {
    running = true;
    lastTime = performance.now();
    const generation = ++loopGeneration;
    requestAnimationFrame((now) => loop(now, generation));
  }

  function pauseGame() {
    if (!running || ended) return;
    running = false;
    paused = true;
    heldKeys.clear();
    loopGeneration++;
    pauseScreen.hidden = false;
    statusText.textContent = "GAME PAUSED";
    resumeButton.focus();
  }

  function resumeGame() {
    if (!paused || ended) return;
    paused = false;
    pauseScreen.hidden = true;
    startGameLoop();
    pauseButton.focus();
  }

  function updateTimer() {
    const timedLevel = currentLevel === 2 || currentLevel === 5;
    const seconds = timedLevel ? Math.ceil(remainingTime) : Math.floor(elapsedTime);
    if (seconds === displayedSeconds) return;
    displayedSeconds = seconds;
    const minutes = Math.floor(seconds / 60);
    timerValue.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    timerValue.dataset.urgent = String(timedLevel && remainingTime <= 15);
  }

  function applyLevelTwoPattern(index) {
    const pattern = preparedLevelTwoPatterns[index];
    dynamicWallTiles = pattern.wallTiles;
    furniture = pattern.furniture;
    furnitureTiles = pattern.furnitureTiles;
  }

  function applyLevelFourPattern(index) {
    const pattern = preparedLevelFourPatterns[index];
    dynamicWallTiles = pattern.wallTiles;
    furniture = pattern.furniture;
    furnitureTiles = pattern.furnitureTiles;
    activeHazards = pattern.hazards;
    activeHazardMap = pattern.hazardMap;
  }

  function applyLevelFivePattern(index) {
    const pattern = preparedLevelFivePatterns[index];
    dynamicWallTiles = pattern.wallTiles;
    furniture = pattern.furniture;
    furnitureTiles = pattern.furnitureTiles;
    activeHazards = pattern.hazards;
    activeHazardMap = pattern.hazardMap;
  }

  function tileTouchesEntity(entity, key) {
    const [tx, ty] = key.split(",").map(Number);
    const nearestX = Math.max(tx * TILE, Math.min(entity.x, (tx + 1) * TILE));
    const nearestY = Math.max(ty * TILE, Math.min(entity.y, (ty + 1) * TILE));
    const dx = entity.x - nearestX;
    const dy = entity.y - nearestY;
    return dx * dx + dy * dy < entity.radius * entity.radius;
  }

  function updateLevelTwoLayout(dt) {
    if (currentLevel !== 2) return;
    shiftingTime += dt;
    if (shiftingTime < LEVEL_TWO_SHIFT_INTERVAL) return;

    const nextIndex = (layoutIndex + 1) % preparedLevelTwoPatterns.length;
    const nextPattern = preparedLevelTwoPatterns[nextIndex];
    const nextObstacleTiles = [...nextPattern.wallTiles, ...nextPattern.furnitureTiles];
    if ([player, ghost].some((entity) =>
      nextObstacleTiles.some((tile) => tileTouchesEntity(entity, tile)))) return;
    layoutIndex = nextIndex;
    applyLevelTwoPattern(layoutIndex);
    shiftingTime = 0;
  }

  function updateLevelFourLayout(dt) {
    if (currentLevel !== 4) return;
    levelFourShiftingTime += dt;
    if (levelFourShiftingTime < LEVEL_FOUR_SHIFT_INTERVAL) return;

    const nextIndex = (layoutIndex + 1) % preparedLevelFourPatterns.length;
    const nextPattern = preparedLevelFourPatterns[nextIndex];
    const nextObstacleTiles = [
      ...nextPattern.wallTiles,
      ...nextPattern.furnitureTiles,
      ...nextPattern.hazardMap.keys()
    ];
    if ([player, ghost].some((entity) =>
      nextObstacleTiles.some((tile) => tileTouchesEntity(entity, tile)))) return;
    layoutIndex = nextIndex;
    applyLevelFourPattern(layoutIndex);
    levelFourShiftingTime = 0;
  }

  function updateLevelFiveLayout(dt) {
    if (currentLevel !== 5) return;
    levelFiveShiftingTime += dt;
    if (levelFiveShiftingTime < LEVEL_FIVE_SHIFT_INTERVAL) return;

    const nextIndex = (layoutIndex + 1) % preparedLevelFivePatterns.length;
    const nextPattern = preparedLevelFivePatterns[nextIndex];
    const nextObstacleTiles = [
      ...nextPattern.wallTiles,
      ...nextPattern.furnitureTiles,
      ...nextPattern.hazardMap.keys()
    ];
    const patrols = [ghost, ...extraEnemies];
    if ([player, ...patrols].some((entity) =>
      nextObstacleTiles.some((tile) => tileTouchesEntity(entity, tile)))) return;
    layoutIndex = nextIndex;
    applyLevelFivePattern(layoutIndex);
    levelFiveShiftingTime = 0;
  }

  function updateLevelFourHazards(dt) {
    player.noiseTimer = Math.max(0, player.noiseTimer - dt);
    if (currentLevel !== 4 && currentLevel !== 5) {
      player.lastHazardTile = null;
      return;
    }

    const hazard = activeHazards.find((item) => tileTouchesEntity(player, `${item.x},${item.y}`));
    if (!hazard) {
      player.lastHazardTile = null;
      return;
    }
    const key = `${hazard.x},${hazard.y}`;
    if (player.lastHazardTile === key) return;

    player.lastHazardTile = key;
    player.noiseTimer = 2.2;
    if (currentLevel === 4) {
      ghost.mode = "chase";
      ghost.heardPosition = { x: player.x, y: player.y };
    }
    statusText.textContent = hazard.type === "trap" ? "THE TRAP SNAPS LOUD" : "SOMETHING RATTLES";
    if (hazard.type === "trap") {
      player.health = Math.max(0, player.health - 35);
      updateHealthHud();
    }
    playTone(hazard.type === "glass" ? 880 : 180, .2, .12);
  }

  function updatePatrolEnemies(dt, avoidWalls = false) {
    [ghost, ...extraEnemies].forEach((enemy) => {
      const nextX = enemy.x + enemy.speed * enemy.direction * dt;
      if (avoidWalls && collidesCircle(nextX, enemy.y, enemy.radius)) {
        enemy.direction *= -1;
      } else {
        enemy.x = nextX;
      }
      if (enemy.x <= enemy.minX || enemy.x >= enemy.maxX) {
        enemy.x = Math.max(enemy.minX, Math.min(enemy.x, enemy.maxX));
        enemy.direction *= -1;
      }
    });
  }

  function updateHealthHud() {
    const health = Math.ceil(player.health);
    healthValue.textContent = `${health}%`;
    healthMeterFill.style.width = `${health}%`;
    healthMeter.setAttribute("aria-valuenow", String(health));
    healthStatus.dataset.level = health <= 30 ? "critical" : health <= 60 ? "warning" : "healthy";
  }

  function isWallAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    const tile = `${tx},${ty}`;
    return tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS
      || map[ty][tx] === 1 || furnitureTiles.has(tile)
      || dynamicWallTiles.has(tile) || staticWallTiles.has(tile);
  }

  function collidesCircle(x, y, radius) {
    const minX = Math.floor((x - radius) / TILE);
    const maxX = Math.floor((x + radius) / TILE);
    const minY = Math.floor((y - radius) / TILE);
    const maxY = Math.floor((y + radius) / TILE);

    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (!isWallAt((tx + .5) * TILE, (ty + .5) * TILE)) continue;
        const nearestX = Math.max(tx * TILE, Math.min(x, (tx + 1) * TILE));
        const nearestY = Math.max(ty * TILE, Math.min(y, (ty + 1) * TILE));
        const distanceX = x - nearestX;
        const distanceY = y - nearestY;
        if (distanceX * distanceX + distanceY * distanceY < radius * radius) return true;
      }
    }

    return false;
  }

  function circlesOverlap(first, second) {
    const radius = first.radius + second.radius;
    const dx = first.x - second.x;
    const dy = first.y - second.y;
    return dx * dx + dy * dy <= radius * radius;
  }

  function moveEntity(entity, dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / Math.max(1, entity.radius / 2)));
    const stepX = dx / steps;
    const stepY = dy / steps;
    for (let i = 0; i < steps; i++) {
      const nextX = entity.x + stepX;
      if (!collidesCircle(nextX, entity.y, entity.radius)) entity.x = nextX;
      const nextY = entity.y + stepY;
      if (!collidesCircle(entity.x, nextY, entity.radius)) entity.y = nextY;
    }
  }

  function findPath(from, to) {
    const start = { x: Math.floor(from.x / TILE), y: Math.floor(from.y / TILE) };
    const target = { x: Math.floor(to.x / TILE), y: Math.floor(to.y / TILE) };
    const queue = [start];
    const visited = new Map([[`${start.x},${start.y}`, null]]);
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let found = false;

    for (let i = 0; i < queue.length; i++) {
      const current = queue[i];
      if (current.x === target.x && current.y === target.y) {
        found = true;
        break;
      }
      for (const [dx, dy] of directions) {
        const x = current.x + dx;
        const y = current.y + dy;
        const key = `${x},${y}`;
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || map[y][x]
          || furnitureTiles.has(key) || dynamicWallTiles.has(key)
          || staticWallTiles.has(key) || visited.has(key)) continue;
        visited.set(key, current);
        queue.push({ x, y });
      }
    }

    if (!found) return [];
    const path = [];
    let current = target;
    while (current && !(current.x === start.x && current.y === start.y)) {
      path.unshift(centerOf(current));
      current = visited.get(`${current.x},${current.y}`);
    }
    return path;
  }

  function update(dt, now) {
    if (currentLevel === 2 || currentLevel === 5) {
      remainingTime = Math.max(0, remainingTime - dt);
      if (remainingTime === 0) {
        updateTimer();
        finish(false, false, true);
        return;
      }
    } else {
      elapsedTime += dt;
    }
    updateTimer();
    updateLevelTwoLayout(dt);
    updateLevelFourLayout(dt);
    updateLevelFiveLayout(dt);
    if (currentLevel === 3 || currentLevel === 5) updatePatrolEnemies(dt, currentLevel === 5);

    const previousX = player.x;
    const previousY = player.y;
    player.speed = heldKeys.has("Shift") ? RUN_SPEED : WALK_SPEED;
    let dx = 0;
    let dy = 0;
    if (heldKeys.has("ArrowLeft") || heldKeys.has("a")) dx--;
    if (heldKeys.has("ArrowRight") || heldKeys.has("d")) dx++;
    if (heldKeys.has("ArrowUp") || heldKeys.has("w")) dy--;
    if (heldKeys.has("ArrowDown") || heldKeys.has("s")) dy++;
    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
      player.facing = { x: dx, y: dy };
      moveEntity(player, dx * player.speed * dt, dy * player.speed * dt);
    }

    updateLevelFourHazards(dt);
    if (player.health === 0) {
      finish(false);
      return;
    }

    const movementSpeed = dt > 0 ? Math.hypot(player.x - previousX, player.y - previousY) / dt : 0;
    player.moving = movementSpeed > 12;
    const wasLoud = player.noiseLevel >= LOUD_NOISE_THRESHOLD;
    player.noiseLevel = Math.max(Math.min(movementSpeed / RUN_SPEED, 1), player.noiseTimer > 0 ? 1 : 0);
    if (movementSpeed > 12) {
      footstepTimer -= dt;
      if (footstepTimer <= 0) {
        playFootstep(player.noiseLevel);
        footstepTimer = heldKeys.has("Shift") ? .3 : .46;
      }
    } else {
      footstepTimer = 0;
    }
    if (!wasLoud && player.noiseLevel >= LOUD_NOISE_THRESHOLD) playWarningSound();
    const enemies = [ghost, ...extraEnemies];
    const hearingDistance = QUIET_HEARING_DISTANCE
      + (LOUD_HEARING_DISTANCE - QUIET_HEARING_DISTANCE) * player.noiseLevel * player.noiseLevel;
    const playerHeard = player.noiseLevel >= LOUD_NOISE_THRESHOLD
      && enemies.some((enemy) => Math.hypot(player.x - enemy.x, player.y - enemy.y) <= hearingDistance);
    if (playerHeard) {
      enemies.forEach((enemy) => {
        if (Math.hypot(player.x - enemy.x, player.y - enemy.y) <= hearingDistance) {
          enemy.mode = "chase";
          enemy.heardPosition = { x: player.x, y: player.y };
        }
      });
    }

    const noisePercent = Math.round(player.noiseLevel * 100);
    const noiseLevel = player.noiseLevel >= LOUD_NOISE_THRESHOLD ? "loud" : noisePercent > 0 ? "quiet" : "still";
    noiseMeterFill.style.width = `${noisePercent}%`;
    noiseMeter.setAttribute("aria-valuenow", String(noisePercent));
    noiseMeter.dataset.level = noiseLevel;
    noiseLabel.textContent = noiseLevel === "loud" ? "LOUD" : noiseLevel === "quiet" ? "QUIET" : "STILL";

    if (playerHeard && currentLevel !== 4) {
      statusText.textContent = "IT HEARD YOU";
      finish(false, true);
      return;
    }

    if (currentLevel !== 3 && currentLevel !== 5) {
      if (ghost.mode === "chase" && !playerHeard && ghost.heardPosition
        && Math.hypot(ghost.x - ghost.heardPosition.x, ghost.y - ghost.heardPosition.y) < 16) {
        ghost.mode = "patrol";
        ghost.heardPosition = null;
        ghost.path = [];
      }
      pathTimer -= dt;
      if (pathTimer <= 0) {
        if (ghost.mode === "chase") {
          ghost.path = findPath(ghost, ghost.heardPosition);
        } else {
          if (ghost.path.length === 0) ghost.patrolIndex = (ghost.patrolIndex + 1) % patrolSpots.length;
          ghost.path = findPath(ghost, centerOf(patrolSpots[ghost.patrolIndex]));
        }
        pathTimer = .32;
      }
      if (ghost.mode === "chase" && ghost.heardPosition
        && Math.floor(ghost.x / TILE) === Math.floor(ghost.heardPosition.x / TILE)
        && Math.floor(ghost.y / TILE) === Math.floor(ghost.heardPosition.y / TILE)) {
        const vx = ghost.heardPosition.x - ghost.x;
        const vy = ghost.heardPosition.y - ghost.y;
        const distance = Math.hypot(vx, vy);
        if (distance > 5) moveEntity(ghost, vx / distance * ghost.speed * dt, vy / distance * ghost.speed * dt);
      } else if (ghost.path.length) {
        const destination = ghost.path[0];
        const vx = destination.x - ghost.x;
        const vy = destination.y - ghost.y;
        const distance = Math.hypot(vx, vy);
        if (distance < 5) ghost.path.shift();
        else moveEntity(ghost, vx / distance * ghost.speed * dt, vy / distance * ghost.speed * dt);
      }
    }

    if (enemies.some((enemy) => circlesOverlap(player, enemy))) {
      finish(false);
      return;
    }

    const threatDistance = Math.min(...enemies.map((enemy) => Math.hypot(player.x - enemy.x, player.y - enemy.y)));
    const threatened = enemies.some((enemy) => enemy.mode === "chase"
      && Math.hypot(player.x - enemy.x, player.y - enemy.y) < HEALTH_DRAIN_DISTANCE);
    player.health = Math.max(0, Math.min(100, player.health + (threatened ? -HEALTH_DRAIN_RATE : HEALTH_RECOVERY_RATE) * dt));
    updateHealthHud();
    if (player.health === 0) {
      finish(false);
      return;
    }

    if (currentLevel === 4 && ghost.mode === "chase") {
      statusText.textContent = "IT HEARD YOU";
      stealthStatus.textContent = "HUNTED";
    } else if (threatDistance < 150) statusText.textContent = "IT IS NEAR";
    else if (player.noiseLevel >= LOUD_NOISE_THRESHOLD) statusText.textContent = "YOUR FOOTSTEPS CARRY";
    else if (player.noiseLevel > 0) statusText.textContent = "MOVING QUIETLY";
    else statusText.textContent = currentLevel === 5 ? "THE PATROLS ARE LISTENING" : "THE ROOM IS LISTENING";
    const exit = centerOf(exitSpot);
    if (Math.hypot(player.x - exit.x, player.y - exit.y) < 26) {
      score += 1000;
      scoreValue.textContent = String(score).padStart(4, "0");
      finish(true);
      return;
    }
    if (soundOn && threatDistance < 250 && now - lastMonsterSound > 4200) {
      playMonsterSound();
      lastMonsterSound = now;
    }
  }

  function drawFloor() {
    ctx.fillStyle = "#15191a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = x * TILE;
        const py = y * TILE;
        if (map[y][x]) {
          ctx.fillStyle = "#292a29";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "#343431";
          ctx.fillRect(px + 2, py + 2, TILE - 4, 3);
          ctx.fillStyle = "#222322";
          ctx.fillRect(px + 2, py + 6, TILE - 4, TILE - 9);
          ctx.fillStyle = "#1a1b1a";
          ctx.fillRect(px, py + TILE - 3, TILE, 3);
          ctx.fillStyle = "#242523";
          ctx.fillRect(px + ((y % 2) * 19) + 2, py + 19, 1, 16);
          ctx.fillRect(px + ((y % 2) * 19) + 20, py + 7, 1, 12);
        } else if (currentLevel === 4) {
          const shade = (x * 7 + y * 11) % 4;
          ctx.fillStyle = ["#30251e", "#342820", "#2d241e", "#372a21"][shade];
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "rgba(12,8,6,.5)";
          ctx.fillRect(px + 1, py + 1, TILE - 2, 2);
          ctx.fillRect(px + 1, py + TILE - 3, TILE - 2, 2);
          ctx.fillStyle = "rgba(138,99,65,.24)";
          ctx.fillRect(px + 4, py + 10 + (x % 3) * 5, TILE - 9, 1);
          ctx.fillRect(px + 7, py + 28 - (y % 3) * 4, TILE - 14, 1);
          ctx.fillStyle = "rgba(15,10,7,.38)";
          ctx.fillRect(px + ((y % 2) * 19) + 2, py + 2, 2, TILE - 4);
          ctx.fillRect(px + ((y % 2) * 19) + 20, py + 2, 2, TILE - 4);
        } else {
          const shade = (x * 7 + y * 11) % 5;
          ctx.fillStyle = ["#20201e", "#22211e", "#1e201f", "#22201e", "#1c1e1d"][shade];
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "rgba(8,9,9,.25)";
          ctx.fillRect(px + 1, py + 1, TILE - 2, 1);
          ctx.fillStyle = "rgba(0,0,0,.22)";
          ctx.fillRect(px + 1, py + TILE - 2, TILE - 2, 1);
          const plank = (x + y * 3) % 3;
          ctx.fillStyle = "rgba(119,91,67,.12)";
          ctx.fillRect(px + 5, py + 10 + plank * 7, 8 + ((x * 3 + y) % 8), 1);
          ctx.fillRect(px + 24, py + 29 - plank * 4, 7, 1);
          if ((x * 17 + y * 13) % 13 === 0) {
            ctx.fillStyle = "rgba(111,38,35,.28)";
            ctx.fillRect(px + 9, py + 23, 4, 2);
            ctx.fillRect(px + 12, py + 25, 2, 2);
          }
        }
      }
    }

    furniture.forEach(drawFurniture);
    staticWallTiles.forEach(drawStaticWall);
    dynamicWallTiles.forEach(drawMovingWall);
    activeHazards.forEach(drawHazard);

    const exit = centerOf(exitSpot);
    const finalExit = currentLevel === 5;
    if (finalExit) {
      ctx.fillStyle = "rgba(224,190,115,.16)";
      ctx.fillRect(exit.x - 19, exit.y - 24, 38, 48);
    }
    ctx.fillStyle = "#171817";
    ctx.fillRect(exit.x - 13, exit.y - 18, 26, 36);
    ctx.fillStyle = finalExit ? "#c4a365" : "#565047";
    ctx.fillRect(exit.x - 11, exit.y - 17, 22, 3);
    ctx.fillRect(exit.x - 11, exit.y + 14, 22, 3);
    ctx.fillRect(exit.x - 11, exit.y - 14, 3, 28);
    ctx.fillRect(exit.x + 8, exit.y - 14, 3, 28);
    ctx.fillStyle = finalExit ? "#6e6441" : "#74463c";
    ctx.fillRect(exit.x - 7, exit.y - 12, 15, 25);
    ctx.fillStyle = finalExit ? "#f0d48a" : "#d19b63";
    ctx.fillRect(exit.x + 3, exit.y, 2, 3);
    ctx.fillStyle = finalExit ? "rgba(241,207,126,.25)" : "rgba(164,76,51,.18)";
    ctx.fillRect(exit.x - 5, exit.y - 9, 11, 18);
  }

  function drawStaticWall(tile) {
    const [x, y] = tile.split(",").map(Number);
    const px = x * TILE;
    const py = y * TILE;
    ctx.fillStyle = "#292a29";
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = "#343431";
    ctx.fillRect(px + 2, py + 2, TILE - 4, 3);
    ctx.fillStyle = "#222322";
    ctx.fillRect(px + 2, py + 6, TILE - 4, TILE - 9);
    ctx.fillStyle = "#1a1b1a";
    ctx.fillRect(px, py + TILE - 3, TILE, 3);
  }

  function drawMovingWall(tile) {
    const [x, y] = tile.split(",").map(Number);
    const px = x * TILE;
    const py = y * TILE;
    ctx.fillStyle = "#302a30";
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = "#69535a";
    ctx.fillRect(px + 2, py + 4, TILE - 4, 4);
    ctx.fillStyle = "#40373b";
    ctx.fillRect(px + 3, py + 10, TILE - 6, TILE - 13);
    ctx.fillStyle = "#a36e70";
    ctx.fillRect(px + 5, py + 19, TILE - 10, 2);
    ctx.fillStyle = "#211e21";
    ctx.fillRect(px, py + TILE - 3, TILE, 3);
  }

  function drawHazard(hazard) {
    const px = hazard.x * TILE;
    const py = hazard.y * TILE;
    if (hazard.type === "wood") {
      ctx.fillStyle = "#43352b";
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = "#765a42";
      ctx.fillRect(px + 4, py + 9, TILE - 8, 2);
      ctx.fillRect(px + 4, py + 21, TILE - 8, 2);
      ctx.fillStyle = "#241f1b";
      ctx.fillRect(px + 7, py + 4, 1, TILE - 8);
      ctx.fillRect(px + 25, py + 4, 1, TILE - 8);
    } else if (hazard.type === "glass") {
      ctx.fillStyle = "rgba(102, 139, 151, .22)";
      ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.fillStyle = "#a9c5c6";
      ctx.beginPath();
      ctx.moveTo(px + 7, py + 29);
      ctx.lineTo(px + 14, py + 8);
      ctx.lineTo(px + 18, py + 28);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + 21, py + 31);
      ctx.lineTo(px + 30, py + 12);
      ctx.lineTo(px + 28, py + 32);
      ctx.fill();
      ctx.fillStyle = "#d1ded8";
      ctx.fillRect(px + 9, py + 20, 2, 8);
      ctx.fillRect(px + 24, py + 8, 2, 7);
    } else if (hazard.type === "cans") {
      ctx.fillStyle = "rgba(0,0,0,.42)";
      ctx.fillRect(px + 7, py + 28, 27, 4);
      ctx.fillStyle = "#8b4937";
      ctx.fillRect(px + 9, py + 12, 12, 16);
      ctx.fillRect(px + 23, py + 17, 9, 11);
      ctx.fillStyle = "#c18a57";
      ctx.fillRect(px + 10, py + 13, 10, 2);
      ctx.fillRect(px + 24, py + 18, 7, 2);
      ctx.fillStyle = "#282222";
      ctx.fillRect(px + 12, py + 17, 2, 6);
    } else if (hazard.type === "trap") {
      ctx.fillStyle = "#342c2b";
      ctx.fillRect(px + 5, py + 8, TILE - 10, TILE - 16);
      ctx.strokeStyle = "#b34e42";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px + 20, py + 20, 11, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#bd6552";
      ctx.fillRect(px + 9, py + 7, 3, 5);
      ctx.fillRect(px + 28, py + 7, 3, 5);
      ctx.fillRect(px + 9, py + 28, 3, 5);
      ctx.fillRect(px + 28, py + 28, 3, 5);
    }
  }

  function drawFurniture(item) {
    const x = item.x * TILE;
    const y = item.y * TILE;
    const w = item.w * TILE;
    const h = item.h * TILE;
    ctx.fillStyle = "rgba(0,0,0,.48)";
    ctx.fillRect(x + 5, y + 7, w - 1, h - 1);

    if (item.type === "bed") {
      ctx.fillStyle = "#332923";
      ctx.fillRect(x + 3, y + 4, w - 7, h - 8);
      ctx.fillStyle = "#635047";
      ctx.fillRect(x + 5, y + 5, w - 11, h - 12);
      ctx.fillStyle = "#76695a";
      ctx.fillRect(x + 7, y + 7, 18, 11);
      ctx.fillRect(x + 28, y + 7, 18, 11);
      ctx.fillStyle = "#4b3130";
      ctx.fillRect(x + 5, y + 20, w - 11, h - 28);
      ctx.fillStyle = "#765047";
      ctx.fillRect(x + 9, y + 22, w - 19, 2);
      ctx.fillStyle = "#271f1c";
      ctx.fillRect(x + 5, y + h - 7, w - 11, 3);
    } else if (item.type === "sofa") {
      ctx.fillStyle = "#302725";
      ctx.fillRect(x + 3, y + 8, w - 7, h - 13);
      ctx.fillStyle = "#5b3b38";
      ctx.fillRect(x + 6, y + 5, w - 13, 9);
      ctx.fillRect(x + 6, y + 15, 22, h - 22);
      ctx.fillRect(x + 31, y + 15, w - 39, h - 22);
      ctx.fillStyle = "#79554a";
      ctx.fillRect(x + 9, y + 7, w - 19, 2);
      ctx.fillStyle = "#211d1a";
      ctx.fillRect(x + 8, y + h - 5, 4, 5);
      ctx.fillRect(x + w - 13, y + h - 5, 4, 5);
    } else if (item.type === "dresser" || item.type === "cabinet") {
      ctx.fillStyle = "#292420";
      ctx.fillRect(x + 4, y + 3, w - 8, h - 6);
      ctx.fillStyle = "#574536";
      ctx.fillRect(x + 6, y + 5, w - 12, h - 10);
      ctx.fillStyle = "#756047";
      ctx.fillRect(x + 8, y + 8, w - 16, 2);
      ctx.fillRect(x + 8, y + 17, w - 16, 2);
      ctx.fillStyle = "#b08a5a";
      ctx.fillRect(x + w / 2 - 1, y + 12, 2, 2);
      ctx.fillRect(x + w / 2 - 1, y + 21, 2, 2);
      ctx.fillStyle = "#211d19";
      ctx.fillRect(x + 5, y + h - 4, w - 10, 3);
    } else if (item.type === "desk") {
      ctx.fillStyle = "#30251f";
      ctx.fillRect(x + 4, y + 5, w - 8, 9);
      ctx.fillStyle = "#68503b";
      ctx.fillRect(x + 6, y + 4, w - 12, 5);
      ctx.fillStyle = "#332920";
      ctx.fillRect(x + 7, y + 14, 4, h - 18);
      ctx.fillRect(x + w - 11, y + 14, 4, h - 18);
      ctx.fillStyle = "#d4aa65";
      ctx.fillRect(x + w - 15, y + 6, 3, 3);
    } else if (item.type === "table") {
      ctx.fillStyle = "#29231e";
      ctx.fillRect(x + 5, y + 6, w - 10, h - 12);
      ctx.fillStyle = "#69503b";
      ctx.fillRect(x + 7, y + 7, w - 14, h - 16);
      ctx.fillStyle = "#33271f";
      ctx.fillRect(x + 8, y + h - 7, 4, 6);
      ctx.fillRect(x + w - 12, y + h - 7, 4, 6);
      ctx.fillStyle = "#a34838";
      ctx.fillRect(x + w / 2 - 3, y + h / 2 - 2, 6, 4);
    } else if (item.type === "chair") {
      ctx.fillStyle = "#342a22";
      ctx.fillRect(x + 8, y + 3, w - 16, 11);
      ctx.fillStyle = "#77513a";
      ctx.fillRect(x + 10, y + 5, w - 20, 7);
      ctx.fillStyle = "#4a3428";
      ctx.fillRect(x + 9, y + 15, w - 18, 9);
      ctx.fillRect(x + 11, y + 24, 3, 6);
      ctx.fillRect(x + w - 14, y + 24, 3, 6);
    }
  }

  function drawAtmosphericDust(now) {
    ctx.save();
    ctx.fillStyle = "#b8aa93";
    dustParticles.forEach((particle) => {
      const drift = Math.sin(now * .00035 + particle.phase) * 12;
      const x = (particle.x + drift + WIDTH) % WIDTH;
      const verticalDrift = (now * particle.speed * .004) % HEIGHT;
      const y = (particle.y - verticalDrift + HEIGHT) % HEIGHT;
      ctx.globalAlpha = .08 + (Math.sin(now * .001 + particle.phase) + 1) * .045;
      ctx.fillRect(x, y, particle.size, particle.size);
    });
    ctx.restore();
  }

  function drawCharacter(entity, isGhost, now) {
    const phase = now * .012 + entity.x * .025 + entity.y * .011;
    const stride = entity.moving ? Math.sin(phase) * 1.5 : 0;
    const bob = isGhost
      ? Math.sin(now * .0026 + entity.x * .01) * 2.4
      : entity.moving
        ? Math.abs(Math.sin(phase * 2)) * .9
        : Math.sin(now * .0015) * .18;

    ctx.save();
    ctx.globalAlpha = isGhost ? .36 : .48;
    ctx.fillStyle = "#030405";
    ctx.beginPath();
    ctx.ellipse(entity.x, entity.y + 10, isGhost ? 15 : 11, isGhost ? 4 : 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(entity.x, entity.y - bob);
    if (isGhost) {
      ctx.rotate(Math.sin(phase * .32) * .045);
      ctx.scale(1, 1 + Math.sin(phase * .6) * .035);
      ctx.shadowColor = "#a93235";
      ctx.shadowBlur = 10 + (Math.sin(phase) + 1) * 3;
      ctx.fillStyle = "#4d2928";
      ctx.fillRect(-9, -10, 18, 20);
      ctx.fillRect(-12, -5, 24, 10);
      ctx.fillStyle = "#7e3936";
      ctx.fillRect(-7, -8, 14, 14);
      ctx.globalAlpha = .76 + (Math.sin(now * .004 + entity.x) + 1) * .12;
      ctx.shadowColor = entity.mode === "chase" ? "#ff473e" : "#d59d68";
      ctx.shadowBlur = entity.mode === "chase" ? 11 : 6;
      ctx.fillStyle = entity.mode === "chase" ? "#ff554b" : "#e2c99a";
      ctx.fillRect(-5, -4, 3, 3);
      ctx.fillRect(3, -4, 3, 3);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#241c1b";
      ctx.fillRect(-2, 2, 4, 5);
    } else {
      ctx.shadowColor = "#d4b28d";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#3c332a";
      ctx.fillRect(-9, -8, 18, 18);
      ctx.fillStyle = "#d3b88e";
      ctx.fillRect(-7, -9, 14, 14);
      ctx.fillStyle = "#a47d59";
      ctx.fillRect(-7, 4, 14, 5);
      ctx.fillStyle = "#292522";
      ctx.fillRect(-6 + stride, 9, 4, 3);
      ctx.fillRect(2 - stride, 9, 4, 3);
      ctx.fillStyle = "#a47d59";
      ctx.fillRect(-10, -1 - stride, 2, 7);
      ctx.fillRect(8, -1 + stride, 2, 7);
      ctx.fillStyle = "#33302d";
      ctx.fillRect(entity.facing.x * 4 - 1, entity.facing.y * 4 - 1, 2, 2);
    }
    ctx.restore();
  }

  function drawDarkness(now) {
    const nearestMonster = Math.min(...[ghost, ...extraEnemies]
      .map((enemy) => Math.hypot(player.x - enemy.x, player.y - enemy.y)));
    const threat = Math.max(0, 1 - nearestMonster / 240);
    const flicker = .985
      + Math.sin(now * .009) * .008
      + Math.sin(now * .026) * .006
      - threat * (.018 + (Math.sin(now * .041) + 1) * .0175);

    if (flashlightOn) {
      const lightRadius = 250 * flicker;
      const darkness = ctx.createRadialGradient(player.x, player.y, 18, player.x, player.y, lightRadius);
      darkness.addColorStop(0, `rgba(2,3,7,${.065 + (1 - flicker) * .45})`);
      darkness.addColorStop(.28, "rgba(2,3,7,.2)");
      darkness.addColorStop(.62, "rgba(2,3,7,.68)");
      darkness.addColorStop(1, "rgba(2,3,7,.97)");
      ctx.fillStyle = darkness;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const warmLight = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, lightRadius * .84);
      warmLight.addColorStop(0, `rgba(255,220,165,${.16 * flicker})`);
      warmLight.addColorStop(.58, "rgba(226,177,119,.07)");
      warmLight.addColorStop(1, "rgba(226,177,119,0)");
      ctx.fillStyle = warmLight;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(2,3,7,.94)";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    const vignette = ctx.createRadialGradient(player.x, player.y, 200, player.x, player.y, 800);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.3)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function render(now = performance.now()) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFloor();
    drawAtmosphericDust(now);
    [ghost, ...extraEnemies].forEach((enemy) => drawCharacter(enemy, true, now));
    drawCharacter(player, false, now);
    drawDarkness(now);
  }

  function loop(now, generation) {
    if (!running || paused || ended || generation !== loopGeneration) return;
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, .04));
    lastTime = now;
    update(dt, now);
    render(now);
    if (running && !paused && !ended && generation === loopGeneration) {
      requestAnimationFrame((nextNow) => loop(nextNow, generation));
    }
  }

  function finish(won, detected = false, timedOut = false) {
    if (ended) return;
    ended = true;
    running = false;
    paused = false;
    heldKeys.clear();
    loopGeneration++;
    pauseScreen.hidden = true;
    hud.hidden = true;
    resultScreen.hidden = false;
    resultScreen.dataset.outcome = won ? "victory" : "game-over";
    resultEmblem.textContent = won ? "✓" : "×";
    resultScore.textContent = String(score).padStart(4, "0");
    resultScoreCaption.textContent = won
      ? currentLevel === LEVEL_COUNT ? "ALL LEVELS COMPLETE" : `LEVEL ${currentLevel} CLEARED`
      : timedOut ? "TIME EXPIRED" : detected ? "DETECTED" : "RUN ENDED";
    if (won) {
      completedLevels.add(currentLevel);
      saveProgress();
    }
    nextLevelButton.hidden = !won || currentLevel >= 5;
    nextLevelButton.textContent = `Continue to Level ${currentLevel + 1}`;
    replayTargetLevel = won && currentLevel === LEVEL_COUNT ? 1 : currentLevel;
    restartButton.textContent = won
      ? currentLevel === LEVEL_COUNT ? "Replay campaign" : `Replay Level ${currentLevel}`
      : `Retry Level ${currentLevel}`;
    statusText.textContent = won
      ? currentLevel === 5 ? "THE FINAL DOOR OPENS" : "SOMEWHERE, A DOOR CLOSES"
      : timedOut
        ? "TIME RAN OUT"
        : detected
          ? "THE ROOM HEARD YOU"
          : "THE ROOM WENT QUIET";
    resultEyebrow.textContent = won
      ? currentLevel === LEVEL_COUNT ? "GAME COMPLETE" : `LEVEL ${currentLevel} COMPLETE`
      : timedOut
        ? "THE LAST SECOND PASSED"
        : detected
          ? "YOU WERE HEARD"
          : "IT FOUND YOU";
    resultTitle.textContent = won
      ? currentLevel === LEVEL_COUNT ? "You made it out." : `${LEVEL_NAMES[currentLevel]}.`
      : timedOut
        ? currentLevel === 5 ? "The last door is still out of reach." : "The room keeps shifting."
        : detected
          ? "The silence is broken."
          : "You were not alone.";
    resultMessage.textContent = won
      ? `${currentLevel === 3 ? "You crossed the corridor without alerting the patrols." : currentLevel === 4 ? "You escaped the sound trap without being caught." : currentLevel === 5 ? "You survived the final room and escaped through the last door." : "You reached the exit without waking what waits."} Final score: ${score}.`
      : timedOut
        ? "The countdown ended before you could reach the exit."
        : detected
          ? "A loud footstep or hazard gave you away. Walk quietly to stay undetected."
          : "The dark closes in. Maybe next time, keep moving.";
    if (won && !progressStorageAvailable) {
      resultMessage.textContent += " Progress could not be saved in this browser.";
    }
    if (won && currentLevel === LEVEL_COUNT) {
      resultMessage.textContent = `You survived every room and escaped through the final door. Final score: ${score}.`;
      if (!progressStorageAvailable) resultMessage.textContent += " Progress could not be saved in this browser.";
    }
    if (won && currentLevel < LEVEL_COUNT) nextLevelButton.focus();
    else restartButton.focus();
    if (won) {
      playDoorSound();
      playTone(330, .45, .05);
    } else {
      playTone(62, .8, .08);
    }
  }

  function getNoiseBuffer() {
    if (noiseBuffer) return noiseBuffer;
    const length = audioContext.sampleRate * 2;
    noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
    return noiseBuffer;
  }

  function startAmbient() {
    if (ambientStarted) return;
    ambientStarted = true;

    const ambience = audioContext.createGain();
    ambience.gain.value = .55;
    ambience.connect(masterGain);

    const droneGain = audioContext.createGain();
    droneGain.gain.value = .16;
    droneGain.connect(ambience);
    const drone = audioContext.createOscillator();
    drone.type = "sine";
    drone.frequency.value = 46.25;
    drone.connect(droneGain);
    drone.start();

    const overtoneGain = audioContext.createGain();
    overtoneGain.gain.value = .055;
    overtoneGain.connect(ambience);
    const overtone = audioContext.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.value = 82.4;
    overtone.connect(overtoneGain);
    overtone.start();

    const modulation = audioContext.createOscillator();
    const modulationDepth = audioContext.createGain();
    modulation.frequency.value = .08;
    modulationDepth.gain.value = .055;
    modulation.connect(modulationDepth);
    modulationDepth.connect(droneGain.gain);
    modulation.start();

    const wind = audioContext.createBufferSource();
    const windFilter = audioContext.createBiquadFilter();
    const windGain = audioContext.createGain();
    wind.buffer = getNoiseBuffer();
    wind.loop = true;
    windFilter.type = "lowpass";
    windFilter.frequency.value = 280;
    windGain.gain.value = .045;
    wind.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambience);
    wind.start();
  }

  function applyMasterVolume() {
    if (!audioContext || !masterGain) return;
    masterGain.gain.setTargetAtTime(
      soundOn ? volumeLevel : 0,
      audioContext.currentTime,
      .04
    );
  }

  function ensureAudio() {
    if (!audioContext) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      audioContext = new AudioContextConstructor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0;
      masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === "suspended") audioContext.resume();
    startAmbient();
    applyMasterVolume();
  }

  function playTone(frequency, duration, volume, type = "sine", delay = 0, endFrequency = null) {
    if (!soundOn) return;
    ensureAudio();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const startTime = audioContext.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);
    if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, startTime + duration);
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(.001, startTime + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration);
  }

  function playFootstep(noiseLevel) {
    if (!soundOn || !audioContext) return;
    const now = audioContext.currentTime;
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = getNoiseBuffer();
    filter.type = "lowpass";
    filter.frequency.value = 360 + noiseLevel * 520;
    gain.gain.setValueAtTime(.045 + noiseLevel * .07, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + .11);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(now, Math.random() * 1.85, .11);

    playTone(72, .08, .045 + noiseLevel * .035);
  }

  function playWarningSound() {
    playTone(680, .11, .08, "triangle");
    playTone(470, .15, .075, "triangle", .16);
  }

  function playMonsterSound() {
    if (!soundOn || !audioContext) return;
    const now = audioContext.currentTime;
    const growl = audioContext.createOscillator();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    growl.type = "sawtooth";
    growl.frequency.setValueAtTime(74, now);
    growl.frequency.exponentialRampToValueAtTime(38, now + 1.15);
    filter.type = "lowpass";
    filter.frequency.value = 210;
    gain.gain.setValueAtTime(.12, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + 1.2);
    growl.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    growl.start(now);
    growl.stop(now + 1.2);
  }

  function playDoorSound() {
    if (!soundOn || !audioContext) return;
    const now = audioContext.currentTime;
    const creak = audioContext.createOscillator();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    creak.type = "sawtooth";
    creak.frequency.setValueAtTime(95, now);
    creak.frequency.exponentialRampToValueAtTime(210, now + .65);
    filter.type = "lowpass";
    filter.frequency.value = 620;
    gain.gain.setValueAtTime(.11, now);
    gain.gain.exponentialRampToValueAtTime(.001, now + .7);
    creak.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    creak.start(now);
    creak.stop(now + .7);
    playTone(68, .28, .12, "sine", .48);
  }

  function startAudio() {
    soundOn = !soundOn;
    const label = `SOUND: ${soundOn ? "ON" : "OFF"}`;
    [soundButton, settingsSoundButton].forEach((button) => {
      button.textContent = label;
      button.setAttribute("aria-pressed", String(soundOn));
    });
    if (soundOn) {
      ensureAudio();
      playTone(220, .12, .04);
    } else {
      applyMasterVolume();
    }
  }

  function changeVolume(event) {
    const value = event.currentTarget.value;
    volumeSlider.value = value;
    settingsVolumeSlider.value = value;
    volumeLevel = Number(value) / 100;
    applyMasterVolume();
  }

  function toggleFlashlight() {
    flashlightOn = !flashlightOn;
    flashlightButton.textContent = `LIGHT: ${flashlightOn ? "ON" : "OFF"}`;
    settingsFlashlightButton.textContent = `FLASHLIGHT: ${flashlightOn ? "ON" : "OFF"}`;
    flashlightButton.setAttribute("aria-pressed", String(flashlightOn));
    settingsFlashlightButton.setAttribute("aria-pressed", String(flashlightOn));
    render();
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === "f" && !event.repeat) {
      toggleFlashlight();
      return;
    }
    if ((key === "p" || key === "Escape") && !event.repeat) {
      if (running) pauseGame();
      else if (paused) resumeGame();
      return;
    }
    if (key === "r" && !event.repeat && (running || paused || ended)) {
      startLevel(ended ? replayTargetLevel : currentLevel);
      return;
    }
    if (paused) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Escape"].includes(event.key)) event.preventDefault();
    heldKeys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    heldKeys.delete(key);
  });
  window.addEventListener("blur", () => heldKeys.clear());
  startButton.addEventListener("click", () => {
    const nextLevel = Array.from({ length: unlockedLevel }, (_, index) => index + 1)
      .find((level) => !completedLevels.has(level)) || unlockedLevel;
    startLevel(nextLevel);
  });
  levelButtons.forEach((button) => {
    button.addEventListener("click", () => startLevel(Number(button.dataset.level)));
  });
  instructionsButton.addEventListener("click", () => showMenuPanel("instructionsPanel"));
  settingsButton.addEventListener("click", () => showMenuPanel("settingsPanel"));
  exitButton.addEventListener("click", () => showMenuPanel("exitPanel"));
  instructionsBackButton.addEventListener("click", () => showMenuPanel("menuHome"));
  settingsBackButton.addEventListener("click", () => showMenuPanel("menuHome"));
  exitBackButton.addEventListener("click", () => showMenuPanel("menuHome"));
  restartButton.addEventListener("click", () => startLevel(replayTargetLevel));
  mainMenuButton.addEventListener("click", returnToMainMenu);
  nextLevelButton.addEventListener("click", () => startLevel(currentLevel + 1, true));
  pauseButton.addEventListener("click", pauseGame);
  resumeButton.addEventListener("click", resumeGame);
  pauseRestartButton.addEventListener("click", () => startLevel(currentLevel));
  pauseMenuButton.addEventListener("click", returnToMainMenu);
  flashlightButton.addEventListener("click", toggleFlashlight);
  settingsFlashlightButton.addEventListener("click", toggleFlashlight);
  soundButton.addEventListener("click", startAudio);
  settingsSoundButton.addEventListener("click", startAudio);
  volumeSlider.addEventListener("input", changeVolume);
  settingsVolumeSlider.addEventListener("input", changeVolume);

  player = { x: 2.5 * TILE, y: 13.5 * TILE, radius: 10, facing: { x: 1, y: 0 }, speed: WALK_SPEED, noiseLevel: 0 };
  ghost = { ...centerOf(patrolSpots[0]), radius: 12 };
  updateProgressMenu();
  drawFloor();
  render(performance.now());
})();
