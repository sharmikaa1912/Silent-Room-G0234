(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const startScreen = document.getElementById("startScreen");
  const resultScreen = document.getElementById("resultScreen");
  const hud = document.getElementById("hud");
  const startButton = document.getElementById("startButton");
  const restartButton = document.getElementById("restartButton");
  const soundButton = document.getElementById("soundButton");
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
  const memoryCount = document.getElementById("memoryCount");
  const resultTitle = document.getElementById("resultTitle");
  const resultMessage = document.getElementById("resultMessage");
  const resultEyebrow = document.getElementById("resultEyebrow");

  const TILE = 40;
  const WALK_SPEED = 82;
  const RUN_SPEED = 175;
  const LOUD_NOISE_THRESHOLD = .65;
  const QUIET_HEARING_DISTANCE = 90;
  const LOUD_HEARING_DISTANCE = 300;
  const HEALTH_DRAIN_DISTANCE = 150;
  const HEALTH_DRAIN_RATE = 18;
  const HEALTH_RECOVERY_RATE = 8;
  const MEMORY_SCORE = 100;
  const COLS = 24;
  const ROWS = 16;
  const WIDTH = COLS * TILE;
  const HEIGHT = ROWS * TILE;
  const map = Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: COLS }, (_, x) => x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1 ? 1 : 0)
  );

  function addWall(x, y) {
    if (x > 0 && x < COLS - 1 && y > 0 && y < ROWS - 1) map[y][x] = 1;
  }
  function vertical(x, from, to, openings = []) {
    for (let y = from; y <= to; y++) if (!openings.includes(y)) addWall(x, y);
  }
  function horizontal(y, from, to, openings = []) {
    for (let x = from; x <= to; x++) if (!openings.includes(x)) addWall(x, y);
  }

  vertical(7, 1, 14, [6, 10]);
  vertical(15, 1, 14, [4, 8, 11]);
  vertical(11, 1, 3);
  vertical(11, 6, 8, [7]);
  vertical(20, 2, 7, [5]);
  vertical(20, 10, 14, [12]);
  horizontal(5, 2, 5, [3]);
  horizontal(5, 9, 13, [11]);
  horizontal(9, 2, 6, [4]);
  horizontal(9, 9, 13, [12]);
  horizontal(9, 17, 22, [19]);
  horizontal(12, 2, 5, [4]);
  horizontal(12, 9, 13, [11]);
  horizontal(12, 17, 22, [19, 21]);

  const furniture = [
    { type: "bed", x: 3, y: 2, w: 2, h: 2 },
    { type: "dresser", x: 5, y: 2, w: 1, h: 1 },
    { type: "sofa", x: 2, y: 7, w: 2, h: 1 },
    { type: "chair", x: 5, y: 7, w: 1, h: 1 },
    { type: "cabinet", x: 9, y: 2, w: 1, h: 1 },
    { type: "desk", x: 12, y: 3, w: 2, h: 1 },
    { type: "cabinet", x: 17, y: 2, w: 1, h: 1 },
    { type: "bed", x: 17, y: 6, w: 2, h: 2 },
    { type: "table", x: 9, y: 10, w: 2, h: 1 },
    { type: "sofa", x: 2, y: 13, w: 2, h: 1 },
    { type: "dresser", x: 17, y: 10, w: 1, h: 1 },
    { type: "chair", x: 18, y: 13, w: 1, h: 1 }
  ];
  const furnitureTiles = new Set();
  furniture.forEach((item) => {
    for (let y = item.y; y < item.y + item.h; y++) {
      for (let x = item.x; x < item.x + item.w; x++) furnitureTiles.add(`${x},${y}`);
    }
  });

  const doors = [
    { x: 7, y: 6, side: "vertical" }, { x: 7, y: 10, side: "vertical" },
    { x: 15, y: 4, side: "vertical" }, { x: 15, y: 8, side: "vertical" },
    { x: 15, y: 11, side: "vertical" }, { x: 11, y: 7, side: "vertical" },
    { x: 20, y: 5, side: "vertical" }, { x: 20, y: 12, side: "vertical" },
    { x: 3, y: 5, side: "horizontal" }, { x: 11, y: 5, side: "horizontal" },
    { x: 4, y: 9, side: "horizontal" }, { x: 12, y: 9, side: "horizontal" },
    { x: 19, y: 9, side: "horizontal" }, { x: 4, y: 12, side: "horizontal" },
    { x: 11, y: 12, side: "horizontal" }, { x: 19, y: 12, side: "horizontal" },
    { x: 21, y: 12, side: "horizontal" }
  ];

  const memorySpots = [{ x: 4, y: 13 }, { x: 12, y: 2 }, { x: 22, y: 8 }];
  const exitSpot = { x: 22, y: 13 };
  const patrolSpots = [
    { x: 21, y: 2 }, { x: 18, y: 4 }, { x: 22, y: 8 }, { x: 22, y: 13 },
    { x: 17, y: 14 }, { x: 12, y: 14 }, { x: 3, y: 14 }, { x: 2, y: 8 },
    { x: 4, y: 4 }, { x: 9, y: 1 }
  ];
  const heldKeys = new Set();
  let player;
  let ghost;
  let memories;
  let running = false;
  let ended = false;
  let lastTime = 0;
  let pathTimer = 0;
  let audioContext = null;
  let soundOn = false;
  let lastScare = 0;
  let score = 0;
  let elapsedTime = 0;
  let displayedSeconds = -1;

  function centerOf(tile) {
    return { x: (tile.x + .5) * TILE, y: (tile.y + .5) * TILE };
  }

  function resetGame() {
    player = { x: 2.5 * TILE, y: 2.5 * TILE, radius: 10, facing: { x: 1, y: 0 }, speed: WALK_SPEED, noiseLevel: 0, health: 100 };
    ghost = {
      ...centerOf(patrolSpots[0]),
      radius: 12,
      speed: 105,
      path: [],
      mode: "patrol",
      patrolIndex: 0,
      heardPosition: null
    };
    memories = memorySpots.map((spot) => ({ ...centerOf(spot), collected: false, phase: Math.random() * Math.PI * 2 }));
    score = 0;
    elapsedTime = 0;
    displayedSeconds = -1;
    scoreValue.textContent = "0000";
    updateTimer();
    updateHealthHud();
    noiseMeterFill.style.width = "0%";
    noiseMeter.setAttribute("aria-valuenow", "0");
    noiseMeter.dataset.level = "still";
    noiseLabel.textContent = "STILL";
    memoryCount.textContent = "0";
    objectiveText.textContent = "Find the memories";
    statusText.textContent = "THE ROOM IS LISTENING";
    resultScreen.hidden = true;
    startScreen.hidden = true;
    hud.hidden = false;
    running = true;
    ended = false;
    lastTime = performance.now();
    pathTimer = 0;
    requestAnimationFrame(loop);
  }

  function updateTimer() {
    const seconds = Math.floor(elapsedTime);
    if (seconds === displayedSeconds) return;
    displayedSeconds = seconds;
    const minutes = Math.floor(seconds / 60);
    timerValue.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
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
    return tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS || map[ty][tx] === 1 || furnitureTiles.has(`${tx},${ty}`);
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
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || map[y][x] || furnitureTiles.has(key) || visited.has(key)) continue;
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
    elapsedTime += dt;
    updateTimer();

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

    const movementSpeed = dt > 0 ? Math.hypot(player.x - previousX, player.y - previousY) / dt : 0;
    player.noiseLevel = Math.min(movementSpeed / RUN_SPEED, 1);
    const hearingDistance = QUIET_HEARING_DISTANCE
      + (LOUD_HEARING_DISTANCE - QUIET_HEARING_DISTANCE) * player.noiseLevel * player.noiseLevel;
    const playerHeard = player.noiseLevel >= LOUD_NOISE_THRESHOLD
      && Math.hypot(player.x - ghost.x, player.y - ghost.y) <= hearingDistance;
    if (playerHeard) {
      ghost.mode = "chase";
      ghost.heardPosition = { x: player.x, y: player.y };
    }

    const noisePercent = Math.round(player.noiseLevel * 100);
    const noiseLevel = player.noiseLevel >= LOUD_NOISE_THRESHOLD ? "loud" : noisePercent > 0 ? "quiet" : "still";
    noiseMeterFill.style.width = `${noisePercent}%`;
    noiseMeter.setAttribute("aria-valuenow", String(noisePercent));
    noiseMeter.dataset.level = noiseLevel;
    noiseLabel.textContent = noiseLevel === "loud" ? "LOUD" : noiseLevel === "quiet" ? "QUIET" : "STILL";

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

    if (circlesOverlap(player, ghost)) {
      finish(false);
      return;
    }

    const threatDistance = Math.hypot(player.x - ghost.x, player.y - ghost.y);
    const threatened = ghost.mode === "chase" && threatDistance < HEALTH_DRAIN_DISTANCE;
    player.health = Math.max(0, Math.min(100, player.health + (threatened ? -HEALTH_DRAIN_RATE : HEALTH_RECOVERY_RATE) * dt));
    updateHealthHud();
    if (player.health === 0) {
      finish(false);
      return;
    }

    memories.forEach((memory) => {
      if (!memory.collected && Math.hypot(player.x - memory.x, player.y - memory.y) < 23) {
        memory.collected = true;
        score += MEMORY_SCORE;
        scoreValue.textContent = String(score).padStart(4, "0");
        const count = memories.filter((item) => item.collected).length;
        memoryCount.textContent = String(count);
        objectiveText.textContent = count === memories.length ? "Reach the marked door" : "Find the memories";
        statusText.textContent = count === memories.length ? "THE EXIT IS OPEN" : "A MEMORY RETURNS";
        playTone(420 + count * 100, .15, .12);
      }
    });

    if (playerHeard) statusText.textContent = "IT HEARD YOU";
    else if (threatDistance < 150) statusText.textContent = "IT IS NEAR";
    else if (player.noiseLevel >= LOUD_NOISE_THRESHOLD) statusText.textContent = "YOUR FOOTSTEPS CARRY";
    else if (player.noiseLevel > 0) statusText.textContent = "MOVING QUIETLY";
    else statusText.textContent = memories.every((item) => item.collected) ? "THE EXIT IS OPEN" : "THE ROOM IS LISTENING";
    const exit = centerOf(exitSpot);
    if (memories.every((item) => item.collected) && Math.hypot(player.x - exit.x, player.y - exit.y) < 24) finish(true);
    if (soundOn && threatDistance < 220 && now - lastScare > 1800) {
      playTone(75, .24, .035);
      lastScare = now;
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

    doors.forEach(drawDoorway);
    furniture.forEach(drawFurniture);

    const exit = centerOf(exitSpot);
    const unlocked = memories.every((item) => item.collected);
    ctx.fillStyle = "#171817";
    ctx.fillRect(exit.x - 13, exit.y - 18, 26, 36);
    ctx.fillStyle = "#565047";
    ctx.fillRect(exit.x - 11, exit.y - 17, 22, 3);
    ctx.fillRect(exit.x - 11, exit.y + 14, 22, 3);
    ctx.fillRect(exit.x - 11, exit.y - 14, 3, 28);
    ctx.fillRect(exit.x + 8, exit.y - 14, 3, 28);
    ctx.fillStyle = unlocked ? "#74463c" : "#353536";
    ctx.fillRect(exit.x - 7, exit.y - 12, 15, 25);
    ctx.fillStyle = unlocked ? "#d19b63" : "#77705f";
    ctx.fillRect(exit.x + 3, exit.y, 2, 3);
    ctx.fillStyle = unlocked ? "rgba(164,76,51,.18)" : "rgba(0,0,0,.16)";
    ctx.fillRect(exit.x - 5, exit.y - 9, 11, 18);
  }

  function drawDoorway(door) {
    const px = door.x * TILE;
    const py = door.y * TILE;
    ctx.fillStyle = "#514a3e";
    if (door.side === "vertical") {
      ctx.fillRect(px + 2, py + 3, 3, TILE - 6);
      ctx.fillRect(px + TILE - 5, py + 3, 3, TILE - 6);
      ctx.fillStyle = "#928167";
      ctx.fillRect(px + 5, py + 4, 2, 5);
      ctx.fillRect(px + 5, py + TILE - 9, 2, 5);
      ctx.fillStyle = "#674c3c";
      ctx.fillRect(px + 8, py + 6, 3, 18);
      ctx.fillStyle = "#a27b56";
      ctx.fillRect(px + 10, py + 8, 2, 2);
      ctx.fillStyle = "#121414";
      ctx.fillRect(px + 13, py + 10, 2, 20);
    } else {
      ctx.fillRect(px + 3, py + 2, TILE - 6, 3);
      ctx.fillRect(px + 3, py + TILE - 5, TILE - 6, 3);
      ctx.fillStyle = "#928167";
      ctx.fillRect(px + 4, py + 5, 5, 2);
      ctx.fillRect(px + TILE - 9, py + 5, 5, 2);
      ctx.fillStyle = "#674c3c";
      ctx.fillRect(px + 6, py + 8, 18, 3);
      ctx.fillStyle = "#a27b56";
      ctx.fillRect(px + 8, py + 10, 2, 2);
      ctx.fillStyle = "#121414";
      ctx.fillRect(px + 10, py + 13, 20, 2);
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

  function drawMemory(memory, now) {
    if (memory.collected) return;
    const bob = Math.sin(now / 360 + memory.phase) * 3;
    ctx.save();
    ctx.translate(memory.x, memory.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "#c89d7d";
    ctx.shadowBlur = 9;
    ctx.fillStyle = "#754b3c";
    ctx.fillRect(-8, -8, 16, 16);
    ctx.fillStyle = "#d1a46e";
    ctx.fillRect(-5, -6, 10, 12);
    ctx.fillStyle = "#f0d7a1";
    ctx.fillRect(-2, -3, 4, 6);
    ctx.restore();
  }

  function drawCharacter(entity, isGhost) {
    ctx.save();
    ctx.translate(entity.x, entity.y);
    if (isGhost) {
      ctx.shadowColor = "#9c3030";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#4d2928";
      ctx.fillRect(-9, -10, 18, 20);
      ctx.fillRect(-12, -5, 24, 10);
      ctx.fillStyle = "#7e3936";
      ctx.fillRect(-7, -8, 14, 14);
      ctx.fillStyle = "#d4ba91";
      ctx.fillRect(-5, -4, 3, 3);
      ctx.fillRect(3, -4, 3, 3);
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
      ctx.fillRect(-6, 9, 4, 3);
      ctx.fillRect(2, 9, 4, 3);
      ctx.fillStyle = "#33302d";
      ctx.fillRect(entity.facing.x * 4 - 1, entity.facing.y * 4 - 1, 2, 2);
    }
    ctx.restore();
  }

  function drawDarkness() {
    const lightFalloff = ctx.createRadialGradient(player.x, player.y, 70, player.x, player.y, 700);
    lightFalloff.addColorStop(0, "rgba(3,4,7,.08)");
    lightFalloff.addColorStop(.45, "rgba(3,4,7,.32)");
    lightFalloff.addColorStop(.8, "rgba(3,4,7,.52)");
    lightFalloff.addColorStop(1, "rgba(3,4,7,.68)");
    ctx.fillStyle = lightFalloff;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const vignette = ctx.createRadialGradient(player.x, player.y, 200, player.x, player.y, 800);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.18)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function render(now) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawFloor();
    memories.forEach((memory) => drawMemory(memory, now));
    drawCharacter(ghost, true);
    drawCharacter(player, false);
    drawDarkness();
  }

  function loop(now) {
    if (!running || ended) return;
    const dt = Math.min((now - lastTime) / 1000, .04);
    lastTime = now;
    update(dt, now);
    render(now);
    if (running && !ended) requestAnimationFrame(loop);
  }

  function finish(won) {
    if (ended) return;
    ended = true;
    running = false;
    hud.hidden = true;
    resultScreen.hidden = false;
    statusText.textContent = won ? "SOMEWHERE, A DOOR CLOSES" : "THE ROOM WENT QUIET";
    resultEyebrow.textContent = won ? "YOU FOUND YOUR WAY OUT" : "IT FOUND YOU";
    resultTitle.textContent = won ? "You made it out." : "You were not alone.";
    resultMessage.textContent = won
      ? "The memories are yours again. The room will keep the rest."
      : "The dark closes in. Maybe next time, keep moving.";
    playTone(won ? 330 : 62, won ? .45 : .8, .08);
  }

  function playTone(frequency, duration, volume) {
    if (!soundOn) return;
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function startAudio() {
    soundOn = !soundOn;
    soundButton.textContent = `SOUND: ${soundOn ? "ON" : "OFF"}`;
    soundButton.setAttribute("aria-pressed", String(soundOn));
    if (soundOn) {
      if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
      playTone(220, .12, .04);
    }
  }

  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
    heldKeys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    heldKeys.delete(key);
  });
  window.addEventListener("blur", () => heldKeys.clear());
  startButton.addEventListener("click", resetGame);
  restartButton.addEventListener("click", resetGame);
  soundButton.addEventListener("click", startAudio);

  player = { x: 2.5 * TILE, y: 2.5 * TILE, radius: 10, facing: { x: 1, y: 0 }, speed: WALK_SPEED, noiseLevel: 0 };
  ghost = { ...centerOf({ x: 21, y: 2 }), radius: 12 };
  memories = memorySpots.map((spot) => ({ ...centerOf(spot), collected: false, phase: 0 }));
  drawFloor();
  render(performance.now());
})();
