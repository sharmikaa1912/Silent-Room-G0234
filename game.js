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
  const objectiveText = document.getElementById("objectiveText");
  const memoryCount = document.getElementById("memoryCount");
  const resultTitle = document.getElementById("resultTitle");
  const resultMessage = document.getElementById("resultMessage");
  const resultEyebrow = document.getElementById("resultEyebrow");

  const TILE = 40;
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

  const memorySpots = [{ x: 4, y: 13 }, { x: 12, y: 2 }, { x: 22, y: 8 }];
  const exitSpot = { x: 22, y: 13 };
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

  function centerOf(tile) {
    return { x: (tile.x + .5) * TILE, y: (tile.y + .5) * TILE };
  }

  function resetGame() {
    player = { x: 2.5 * TILE, y: 2.5 * TILE, radius: 10, facing: { x: 1, y: 0 }, speed: 175 };
    ghost = { ...centerOf({ x: 21, y: 2 }), radius: 12, speed: 63, path: [] };
    memories = memorySpots.map((spot) => ({ ...centerOf(spot), collected: false, phase: Math.random() * Math.PI * 2 }));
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

  function isWallAt(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    return tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS || map[ty][tx] === 1;
  }

  function collidesCircle(x, y, radius) {
    const points = [
      [x - radius, y - radius], [x + radius, y - radius],
      [x - radius, y + radius], [x + radius, y + radius]
    ];
    return points.some(([px, py]) => isWallAt(px, py));
  }

  function moveEntity(entity, dx, dy) {
    const nextX = entity.x + dx;
    if (!collidesCircle(nextX, entity.y, entity.radius)) entity.x = nextX;
    const nextY = entity.y + dy;
    if (!collidesCircle(entity.x, nextY, entity.radius)) entity.y = nextY;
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
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS || map[y][x] || visited.has(key)) continue;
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

    pathTimer -= dt;
    if (pathTimer <= 0) {
      ghost.path = findPath(ghost, player);
      pathTimer = .32;
    }
    if (ghost.path.length) {
      const destination = ghost.path[0];
      const vx = destination.x - ghost.x;
      const vy = destination.y - ghost.y;
      const distance = Math.hypot(vx, vy);
      if (distance < 5) ghost.path.shift();
      else moveEntity(ghost, vx / distance * ghost.speed * dt, vy / distance * ghost.speed * dt);
    }

    memories.forEach((memory) => {
      if (!memory.collected && Math.hypot(player.x - memory.x, player.y - memory.y) < 23) {
        memory.collected = true;
        const count = memories.filter((item) => item.collected).length;
        memoryCount.textContent = String(count);
        objectiveText.textContent = count === memories.length ? "Reach the marked door" : "Find the memories";
        statusText.textContent = count === memories.length ? "THE EXIT IS OPEN" : "A MEMORY RETURNS";
        playTone(420 + count * 100, .15, .12);
      }
    });

    const threatDistance = Math.hypot(player.x - ghost.x, player.y - ghost.y);
    statusText.textContent = threatDistance < 150 ? "IT HEARD YOU" : (memories.every((item) => item.collected) ? "THE EXIT IS OPEN" : "THE ROOM IS LISTENING");
    if (threatDistance < 25) finish(false);
    const exit = centerOf(exitSpot);
    if (memories.every((item) => item.collected) && Math.hypot(player.x - exit.x, player.y - exit.y) < 24) finish(true);
    if (soundOn && threatDistance < 220 && now - lastScare > 1800) {
      playTone(75, .24, .035);
      lastScare = now;
    }
  }

  function drawFloor() {
    ctx.fillStyle = "#191a1c";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const px = x * TILE;
        const py = y * TILE;
        if (map[y][x]) {
          ctx.fillStyle = "#28282a";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.fillStyle = "rgba(255,255,255,.025)";
          ctx.fillRect(px + 2, py + 2, TILE - 4, 2);
          ctx.fillStyle = "rgba(0,0,0,.24)";
          ctx.fillRect(px, py + TILE - 3, TILE, 3);
        } else {
          ctx.fillStyle = (x + y) % 2 ? "#1b1b1d" : "#1d1d1f";
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = "rgba(220,210,195,.025)";
          ctx.strokeRect(px, py, TILE, TILE);
        }
      }
    }

    const exit = centerOf(exitSpot);
    ctx.fillStyle = memories.every((item) => item.collected) ? "#9e7160" : "#48403c";
    ctx.fillRect(exit.x - 12, exit.y - 17, 24, 34);
    ctx.fillStyle = "#171719";
    ctx.fillRect(exit.x - 8, exit.y - 13, 16, 26);
    ctx.fillStyle = "#c59a72";
    ctx.beginPath();
    ctx.arc(exit.x + 5, exit.y + 1, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMemory(memory, now) {
    if (memory.collected) return;
    const bob = Math.sin(now / 360 + memory.phase) * 3;
    ctx.save();
    ctx.translate(memory.x, memory.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "#c89d7d";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#c89d7d";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  function drawCharacter(entity, isGhost) {
    ctx.save();
    ctx.translate(entity.x, entity.y);
    if (isGhost) {
      ctx.shadowColor = "#9c3030";
      ctx.shadowBlur = 23;
      ctx.fillStyle = "rgba(139, 43, 42, .88)";
      ctx.beginPath();
      ctx.arc(0, 0, entity.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e3c9b2";
      ctx.fillRect(-5, -3, 3, 3);
      ctx.fillRect(3, -3, 3, 3);
    } else {
      ctx.shadowColor = "#d4b28d";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#d7c4a8";
      ctx.beginPath();
      ctx.arc(0, 0, entity.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#33302d";
      ctx.beginPath();
      ctx.arc(entity.facing.x * 4, entity.facing.y * 4, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDarkness() {
    const lightFalloff = ctx.createRadialGradient(player.x, player.y, 70, player.x, player.y, 370);
    lightFalloff.addColorStop(0, "rgba(3,4,7,.08)");
    lightFalloff.addColorStop(.48, "rgba(3,4,7,.58)");
    lightFalloff.addColorStop(1, "rgba(3,4,7,.96)");
    ctx.fillStyle = lightFalloff;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const vignette = ctx.createRadialGradient(player.x, player.y, 150, player.x, player.y, 470);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.38)");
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

  player = { x: 2.5 * TILE, y: 2.5 * TILE, radius: 10, facing: { x: 1, y: 0 } };
  ghost = { ...centerOf({ x: 21, y: 2 }), radius: 12 };
  memories = memorySpots.map((spot) => ({ ...centerOf(spot), collected: false, phase: 0 }));
  drawFloor();
  render(performance.now());
})();
