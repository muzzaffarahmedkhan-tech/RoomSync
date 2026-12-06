const miniGameCanvas = document.querySelector("#mini-game-canvas");
const miniGameContext = miniGameCanvas?.getContext("2d");
const miniGameMenu = document.querySelector("#mini-game-menu");
const miniGameStage = document.querySelector("#mini-game-stage");
const mazeLevels = [
  [
    "###############",
    "#..o.#........#",
    "#.#..#..##....#",
    "#.#.....#.....#",
    "#.###.#...##..#",
    "#.....#...o...#",
    "#..##...#.##..#",
    "#.............#",
    "###############",
  ],
  [
    "###############",
    "#...#..o..#...#",
    "#.#.#.###.#.#.#",
    "#.#...#...#...#",
    "#.....#.#.....#",
    "###.#.#.#.#.###",
    "#...#...#..o#.#",
    "#.............#",
    "###############",
  ],
  [
    "###############",
    "#..o#...#.....#",
    "#.#.#.#.#.###.#",
    "#.#...#o..#...#",
    "#.#.###.#.#.#.#",
    "#...#.....#o..#",
    "###.#.###.#.###",
    "#.............#",
    "###############",
  ],
];
const directions = {
  up: [0, -1],
  right: [1, 0],
  down: [0, 1],
  left: [-1, 0],
};
const mazeKeyDirections = {
  ArrowUp: "up", w: "up", ArrowRight: "right", d: "right",
  ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left",
};
const miniGames = {
  maze: {
    title: "Maze Chase",
    instructions: "Clear all three mazes while a monster chases you. Power orbs stun it. Use arrows, WASD, or the on-screen controls.",
  },
  sky: {
    title: "Sky Hopper",
    instructions: "Tap, click, or press Space to flap through shrinking gates. Collect the glowing rings for bonus points.",
  },
  dino: {
    title: "Dino Dash",
    instructions: "Tap or press Space to double-jump. Hold Down, S, or the duck button to avoid flying birds.",
  },
  catch: {
    title: "Star Catch",
    instructions: "Catch stars to build a combo, grab gold stars for big points, and dodge meteors. Each missed star costs a life. Use arrows or drag.",
  },
  bubble: {
    title: "Bubble Pop",
    instructions: "Pop bubbles quickly to build a combo. Gold bubbles boost your score; avoid bombs. You have 30 seconds.",
  },
  fruit: {
    title: "Fruit Slice",
    instructions: "Swipe through fruit to score and build combos. Avoid bombs and don't let three fruits fall.",
  },
};

let activeMiniGame = null;
let animationFrame = null;
let previousFrameTime = 0;
let displayedScore = -1;

function createMazeGame() {
  const game = {
    type: "maze",
    score: 0,
    lives: 3,
    elapsed: 0,
    over: false,
    particles: [],
    level: 1,
    rows: [],
    dots: new Set(),
    powerups: new Set(),
    player: { x: 1, y: 1, direction: null, moveElapsed: 0 },
    rover: { x: 13, y: 7, moveElapsed: 0, stunTime: 0 },
  };
  loadMazeLevel(game, 0);
  return game;
}

function loadMazeLevel(game, levelIndex) {
  const rows = mazeLevels[levelIndex];
  const dots = new Set();
  const powerups = new Set();
  rows.forEach((row, y) => {
    [...row].forEach((tile, x) => {
      if (tile === ".") dots.add(`${x},${y}`);
      if (tile === "o") powerups.add(`${x},${y}`);
    });
  });
  game.level = levelIndex + 1;
  game.rows = rows;
  game.dots = dots;
  game.powerups = powerups;
  game.particles = [];
  game.player = { x: 1, y: 1, direction: null, moveElapsed: 0 };
  game.rover = { x: 13, y: 7, moveElapsed: 0, stunTime: 0 };
}

function createSkyGame() {
  return {
    type: "sky",
    score: 0,
    elapsed: 0,
    over: false,
    particles: [],
    bird: { x: 130, y: 180, velocity: 0, radius: 14 },
    gates: [{ x: 520, gapY: 165, gap: 136, passed: false, ringCollected: false }],
    spawnElapsed: 0,
    rings: 0,
    gatesPassed: 0,
  };
}

function createDinoGame() {
  return {
    type: "dino",
    score: 0,
    elapsed: 0,
    over: false,
    particles: [],
    distance: 0,
    speed: 185,
    player: { x: 86, y: 262, width: 42, height: 38, velocity: 0, grounded: true, jumpsLeft: 2, crouched: false },
    cacti: [],
    spawnElapsed: 0.55,
  };
}

function createCatchGame() {
  return {
    type: "catch",
    score: 0,
    elapsed: 0,
    over: false,
    particles: [],
    lives: 3,
    combo: 0,
    comboTimer: 0,
    spawnElapsed: 0,
    player: { x: miniGameCanvas.width / 2, y: 318, width: 76, direction: 0 },
    objects: [],
  };
}

function createBubbleGame() {
  return {
    type: "bubble",
    score: 0,
    elapsed: 0,
    over: false,
    particles: [],
    combo: 0,
    comboTimer: 0,
    spawnElapsed: 0,
    bubbles: [],
  };
}

function createFruitGame() {
  return {
    type: "fruit",
    score: 0,
    elapsed: 0,
    over: false,
    particles: [],
    lives: 3,
    combo: 0,
    comboTimer: 0,
    spawnElapsed: 0,
    objects: [],
    trail: [],
    pointerDown: false,
    lastPoint: null,
  };
}

function startMiniGame(type) {
  const definition = miniGames[type];
  if (!definition || !miniGameCanvas || !miniGameContext) return;
  stopMiniGame();
  const gameCreators = {
    maze: createMazeGame,
    sky: createSkyGame,
    dino: createDinoGame,
    catch: createCatchGame,
    bubble: createBubbleGame,
    fruit: createFruitGame,
  };
  activeMiniGame = gameCreators[type]();
  miniGameCanvas.classList.toggle("fruit-slicing", type === "fruit");
  miniGameMenu.hidden = true;
  miniGameStage.hidden = false;
  document.querySelector("#maze-controls").hidden = type !== "maze";
  document.querySelector("#dino-controls").hidden = type !== "dino";
  document.querySelector("#mini-game-title").textContent = definition.title;
  document.querySelector("#mini-game-instructions").textContent = definition.instructions;
  document.querySelector("#mini-game-status").textContent = "";
  miniGameCanvas.focus({ preventScroll: true });
  displayedScore = -1;
  previousFrameTime = 0;
  setMiniGameScore();
  drawMiniGame();
  animationFrame = requestAnimationFrame(runMiniGameFrame);
}

function stopMiniGame(resetView = false) {
  if (animationFrame !== null) cancelAnimationFrame(animationFrame);
  animationFrame = null;
  activeMiniGame = null;
  previousFrameTime = 0;
  if (resetView && miniGameMenu && miniGameStage) {
    miniGameStage.hidden = true;
    miniGameMenu.hidden = false;
  }
}

function finishMiniGame(message) {
  if (!activeMiniGame || activeMiniGame.over) return;
  activeMiniGame.over = true;
  document.querySelector("#mini-game-status").textContent = message;
}

function setMiniGameScore() {
  if (activeMiniGame.score !== displayedScore) {
    displayedScore = activeMiniGame.score;
    document.querySelector("#mini-game-score").textContent = `Score: ${displayedScore}`;
  }
  const detail = activeMiniGame.type === "maze"
    ? `Level: ${activeMiniGame.level}/${mazeLevels.length} · Sparks: ${activeMiniGame.dots.size} · Power orbs: ${activeMiniGame.powerups.size} · Lives: ${activeMiniGame.lives}`
    : activeMiniGame.type === "sky"
      ? `Gates: ${activeMiniGame.gatesPassed} · Rings: ${activeMiniGame.rings}`
      : activeMiniGame.type === "dino"
        ? `Speed: ${Math.round(activeMiniGame.speed)} px/s · Jumps: ${activeMiniGame.player.jumpsLeft}`
        : activeMiniGame.type === "catch"
          ? `Combo x${activeMiniGame.combo} · Lives: ${activeMiniGame.lives}`
          : activeMiniGame.type === "fruit"
            ? `Time: ${Math.max(0, 45 - Math.floor(activeMiniGame.elapsed))}s · Lives: ${activeMiniGame.lives} · Combo x${activeMiniGame.combo}`
            : `Time: ${Math.max(0, 30 - Math.floor(activeMiniGame.elapsed))}s · Combo x${activeMiniGame.combo}`;
  document.querySelector("#mini-game-detail").textContent = detail;
}

function runMiniGameFrame(timestamp) {
  if (!activeMiniGame) return;
  const elapsed = previousFrameTime ? (timestamp - previousFrameTime) / 1000 : 1 / 60;
  const delta = Math.min(elapsed, 0.04);
  previousFrameTime = timestamp;
  updateMiniGame(delta);
  drawMiniGame();
  setMiniGameScore();
  if (!activeMiniGame.over) animationFrame = requestAnimationFrame(runMiniGameFrame);
  else animationFrame = null;
}

function makeGradient(ctx, x1, y1, x2, y2, stops) {
  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));
  return gradient;
}

function spawnParticles(game, x, y, color, count = 10) {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 28 + Math.random() * 105;
    const lifetime = 0.3 + Math.random() * 0.45;
    game.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: lifetime,
      maxLife: lifetime,
      radius: 1.5 + Math.random() * 3,
      color,
    });
  }
}

function updateParticles(game, delta) {
  game.particles.forEach((particle) => {
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vy += 90 * delta;
    particle.life -= delta;
  });
  game.particles = game.particles.filter((particle) => particle.life > 0);
}

function drawParticles(ctx, particles) {
  particles.forEach((particle) => {
    ctx.save();
    ctx.globalAlpha = particle.life / particle.maxLife;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function isMazeWall(x, y) {
  const tile = activeMiniGame.rows[y]?.[x];
  return tile !== "." && tile !== "o" && tile !== " ";
}

function stepMaze(direction) {
  if (!activeMiniGame || activeMiniGame.type !== "maze" || activeMiniGame.over) return;
  const [dx, dy] = directions[direction];
  const player = activeMiniGame.player;
  const nextX = player.x + dx;
  const nextY = player.y + dy;
  if (isMazeWall(nextX, nextY)) return;
  player.x = nextX;
  player.y = nextY;
  if (activeMiniGame.dots.delete(`${nextX},${nextY}`)) {
    activeMiniGame.score += 10;
    spawnParticles(activeMiniGame, nextX * 40 + 20, nextY * 40 + 20, "#f5eda2", 5);
  }
  if (activeMiniGame.powerups.delete(`${nextX},${nextY}`)) {
    activeMiniGame.score += 50;
    activeMiniGame.rover.stunTime = 4;
    spawnParticles(activeMiniGame, nextX * 40 + 20, nextY * 40 + 20, "#9af4ff", 18);
    document.querySelector("#mini-game-status").textContent = "Power orb! The monster is stunned for a few seconds.";
  }
  if (player.x === activeMiniGame.rover.x && player.y === activeMiniGame.rover.y && activeMiniGame.rover.stunTime <= 0) {
    loseMazeLife();
  } else if (activeMiniGame.dots.size === 0 && activeMiniGame.powerups.size === 0) {
    if (activeMiniGame.level < mazeLevels.length) {
      loadMazeLevel(activeMiniGame, activeMiniGame.level);
      document.querySelector("#mini-game-status").textContent = `Level ${activeMiniGame.level} cleared! The next maze is ready.`;
    } else {
      finishMiniGame(`You cleared all ${mazeLevels.length} mazes. Nice work!`);
    }
  }
}

function loseMazeLife() {
  const game = activeMiniGame;
  game.lives -= 1;
  game.player.x = 1;
  game.player.y = 1;
  game.player.direction = null;
  game.player.moveElapsed = 0;
  game.rover.x = 13;
  game.rover.y = 7;
  game.rover.moveElapsed = 0;
  game.rover.stunTime = 0;
  if (game.lives === 0) finishMiniGame("No lives left. Restart to explore the maze again.");
  else document.querySelector("#mini-game-status").textContent = `Bump! ${game.lives} lives left.`;
}

function moveRover() {
  const game = activeMiniGame;
  const rover = game.rover;
  const queue = [{ x: rover.x, y: rover.y, firstStep: null }];
  const visited = new Set([`${rover.x},${rover.y}`]);
  let next = null;
  for (let cursor = 0; cursor < queue.length && !next; cursor += 1) {
    const current = queue[cursor];
    for (const [dx, dy] of Object.values(directions)) {
      const x = current.x + dx;
      const y = current.y + dy;
      const key = `${x},${y}`;
      if (visited.has(key) || isMazeWall(x, y)) continue;
      visited.add(key);
      const firstStep = current.firstStep || { x, y };
      if (x === game.player.x && y === game.player.y) {
        next = firstStep;
        break;
      }
      queue.push({ x, y, firstStep });
    }
  }
  if (!next) return;
  rover.x = next.x;
  rover.y = next.y;
  if (rover.x === game.player.x && rover.y === game.player.y) {
    loseMazeLife();
  }
}

function flap() {
  if (activeMiniGame?.type === "sky" && !activeMiniGame.over) {
    activeMiniGame.bird.velocity = -340;
  }
}

function jumpDino() {
  const game = activeMiniGame;
  if (game?.type !== "dino" || game.over || game.player.jumpsLeft <= 0) return;
  const player = game.player;
  const jumpingAgain = !player.grounded;
  player.crouched = false;
  if (player.grounded) player.y = 262;
  player.velocity = jumpingAgain ? -405 : -480;
  player.grounded = false;
  player.jumpsLeft -= 1;
  spawnParticles(game, player.x + 18, player.y + player.height, jumpingAgain ? "#c8a9ff" : "#b7cba8", 8);
}

function setDinoCrouched(crouched) {
  const game = activeMiniGame;
  if (game?.type !== "dino" || game.over || !game.player.grounded) return;
  game.player.crouched = crouched;
  game.player.y = crouched ? 278 : 262;
}

function updateMiniGame(delta) {
  const game = activeMiniGame;
  if (game.over) return;
  game.elapsed += delta;
  updateParticles(game, delta);
  if (game.type === "maze") {
    game.player.moveElapsed += delta;
    if (game.player.direction && game.player.moveElapsed >= 0.22) {
      game.player.moveElapsed = 0;
      stepMaze(game.player.direction);
    }
    game.rover.stunTime = Math.max(0, game.rover.stunTime - delta);
    game.rover.moveElapsed += delta;
    const chaseInterval = Math.max(0.36, 0.48 - (game.level - 1) * 0.06);
    if (!game.over && game.rover.stunTime === 0 && game.rover.moveElapsed >= chaseInterval) {
      game.rover.moveElapsed = 0;
      moveRover();
    }
    return;
  }
  if (game.type === "sky") {
    const bird = game.bird;
    bird.velocity += 950 * delta;
    bird.y += bird.velocity * delta;
    game.spawnElapsed += delta;
    if (game.spawnElapsed >= 1.5) {
      game.spawnElapsed = 0;
      game.gates.push({
        x: miniGameCanvas.width + 20,
        gapY: 95 + Math.random() * 145,
        gap: Math.max(104, 136 - game.score * 1.4),
        passed: false,
        ringCollected: false,
      });
    }
    game.gates.forEach((gate) => {
      gate.x -= (205 + Math.min(45, game.score * 1.5)) * delta;
      const gapTop = gate.gapY - gate.gap / 2;
      const gapBottom = gate.gapY + gate.gap / 2;
      const overlapsBird = bird.x + bird.radius > gate.x && bird.x - bird.radius < gate.x + 54;
      if (overlapsBird && (bird.y - bird.radius < gapTop || bird.y + bird.radius > gapBottom)) {
        finishMiniGame("That gate was a close one. Restart for another flight.");
      }
      if (!game.over
        && !gate.ringCollected
        && overlapsBird
        && Math.abs(bird.x - (gate.x + 27)) < bird.radius + 10
        && Math.abs(bird.y - gate.gapY) < bird.radius + 10) {
        gate.ringCollected = true;
        game.rings += 1;
        game.score += 3;
        spawnParticles(game, gate.x + 27, gate.gapY, "#ffe68a", 14);
      }
      if (!game.over && !gate.passed && gate.x + 54 < bird.x) {
        gate.passed = true;
        game.gatesPassed += 1;
        game.score += 1;
      }
    });
    game.gates = game.gates.filter((gate) => gate.x > -60);
    if (bird.y - bird.radius < 0 || bird.y + bird.radius > 338) {
      finishMiniGame("Flight over. Restart and try another run.");
    }
    return;
  }
  if (game.type === "catch") {
    const player = game.player;
    game.comboTimer = Math.max(0, game.comboTimer - delta);
    if (game.comboTimer === 0) game.combo = 0;
    player.x = Math.max(player.width / 2, Math.min(miniGameCanvas.width - player.width / 2, player.x + player.direction * 270 * delta));
    game.spawnElapsed += delta;
    if (game.spawnElapsed >= 0.62) {
      game.spawnElapsed = 0;
      const roll = Math.random();
      game.objects.push({
        x: 22 + Math.random() * (miniGameCanvas.width - 44),
        y: -16,
        radius: 8 + Math.random() * 5,
        speed: 115 + Math.random() * 85,
        kind: roll > 0.82 ? "meteor" : roll > 0.67 ? "gold" : "star",
      });
    }
    game.objects.forEach((object) => {
      object.y += object.speed * delta;
      const inBasket = object.y + object.radius >= player.y - 5
        && object.y - object.radius <= player.y + 13
        && object.x + object.radius >= player.x - player.width / 2
        && object.x - object.radius <= player.x + player.width / 2;
      if (inBasket && !game.over) {
        if (object.kind === "meteor") {
          game.lives -= 1;
          game.combo = 0;
          game.comboTimer = 0;
          spawnParticles(game, object.x, object.y, "#ff806b", 12);
          if (game.lives === 0) finishMiniGame("Too many meteors! Restart and try catching more stars.");
        } else {
          game.combo = Math.min(5, game.combo + 1);
          game.comboTimer = 2.2;
          game.score += (object.kind === "gold" ? 30 : 10) * game.combo;
          spawnParticles(game, object.x, object.y, object.kind === "gold" ? "#ffe58a" : "#b9edff", 12);
        }
        object.caught = true;
      } else if (object.y - object.radius >= miniGameCanvas.height && object.kind !== "meteor") {
        game.combo = 0;
        game.comboTimer = 0;
        if (game.lives > 0) {
          game.lives -= 1;
          document.querySelector("#mini-game-status").textContent = `Missed a star! ${game.lives} ${game.lives === 1 ? "life" : "lives"} left.`;
          if (game.lives === 0) finishMiniGame("Too many missed stars or meteor hits! Restart and try catching more stars.");
        }
      }
    });
    game.objects = game.objects.filter((object) => !object.caught && object.y - object.radius < miniGameCanvas.height);
    return;
  }
  if (game.type === "bubble") {
    game.comboTimer = Math.max(0, game.comboTimer - delta);
    if (game.comboTimer === 0) game.combo = 0;
    game.spawnElapsed += delta;
    if (game.elapsed < 30 && game.spawnElapsed >= 0.52) {
      game.spawnElapsed = 0;
      const radius = 15 + Math.random() * 14;
      const roll = Math.random();
      game.bubbles.push({
        x: radius + Math.random() * (miniGameCanvas.width - radius * 2),
        y: miniGameCanvas.height + radius,
        radius,
        speed: 42 + Math.random() * 58,
        drift: (Math.random() - 0.5) * 28,
        kind: roll > 0.87 ? "bomb" : roll > 0.73 ? "gold" : "bubble",
      });
    }
    game.bubbles.forEach((bubble) => {
      bubble.y -= bubble.speed * delta;
      bubble.x = Math.max(bubble.radius, Math.min(miniGameCanvas.width - bubble.radius, bubble.x + bubble.drift * delta));
    });
    game.bubbles = game.bubbles.filter((bubble) => bubble.y + bubble.radius > 0);
    if (game.elapsed >= 30) finishMiniGame("Time's up! Restart to pop more bubbles.");
    return;
  }
  if (game.type === "fruit") {
    game.comboTimer = Math.max(0, game.comboTimer - delta);
    if (game.comboTimer === 0) game.combo = 0;
    game.spawnElapsed += delta;
    if (game.elapsed < 45 && game.spawnElapsed >= 0.72) {
      game.spawnElapsed = 0;
      const count = 1 + Math.floor(Math.random() * 3);
      const centerX = 85 + Math.random() * (miniGameCanvas.width - 170);
      for (let index = 0; index < count; index += 1) {
        const radius = 19 + Math.random() * 8;
        const kind = Math.random() > 0.88 ? "bomb" : "fruit";
        const fruits = ["apple", "orange", "lime", "plum"];
        game.objects.push({
          x: Math.max(radius, Math.min(miniGameCanvas.width - radius, centerX + (index - (count - 1) / 2) * 55)),
          y: miniGameCanvas.height + radius,
          radius,
          vx: (index - (count - 1) / 2) * 46 + (Math.random() - 0.5) * 72,
          vy: -390 - Math.random() * 105,
          kind,
          fruit: fruits[Math.floor(Math.random() * fruits.length)],
          sliced: false,
        });
      }
    }
    game.objects.forEach((object) => {
      object.x += object.vx * delta;
      object.y += object.vy * delta;
      object.vy += 420 * delta;
      if (object.y - object.radius > miniGameCanvas.height && object.kind === "fruit" && !object.sliced) {
        object.sliced = true;
        if (game.lives === 0) return;
        game.lives -= 1;
        game.combo = 0;
        game.comboTimer = 0;
        document.querySelector("#mini-game-status").textContent = `Missed fruit! ${game.lives} ${game.lives === 1 ? "life" : "lives"} left.`;
      }
    });
    game.objects = game.objects.filter((object) => !object.sliced && object.y - object.radius <= miniGameCanvas.height);
    game.trail = game.trail.filter((segment) => {
      segment.life -= delta;
      return segment.life > 0;
    });
    if (game.lives === 0) finishMiniGame("Too many missed fruits or bomb hits! Restart to slice again.");
    else if (game.elapsed >= 45) finishMiniGame("Time's up! Restart for another fruit-slicing round.");
    return;
  }
  if (game.type === "dino") {
    const player = game.player;
    const groundY = player.crouched ? 278 : 262;
    player.velocity += 1350 * delta;
    player.y += player.velocity * delta;
    if (player.y >= groundY) {
      player.y = groundY;
      player.velocity = 0;
      player.grounded = true;
      player.jumpsLeft = 2;
    }
    game.distance += game.speed * delta;
    game.score = Math.floor(game.distance / 20);
    game.speed = Math.min(300, 185 + game.score * 1.05);
    game.spawnElapsed += delta;
    if (game.spawnElapsed >= Math.max(0.82, 1.25 + Math.random() * 0.45 - game.score * 0.002)) {
      game.spawnElapsed = 0;
      const roll = Math.random();
      if (game.score > 12 && roll > 0.82) {
        game.cacti.push({
          x: miniGameCanvas.width + 15,
          y: 250,
          width: 40,
          height: 20,
          phase: Math.random() * Math.PI * 2,
          kind: "bird",
        });
      } else {
        const isRock = roll > 0.72;
        game.cacti.push({
          x: miniGameCanvas.width + 15,
          width: isRock ? 30 : 20 + Math.random() * 14,
          height: isRock ? 22 : 30 + Math.random() * 22,
          kind: isRock ? "rock" : "cactus",
        });
        if (!isRock && Math.random() > 0.72) {
          game.cacti.push({ x: miniGameCanvas.width + 47, width: 18, height: 29, kind: "cactus" });
        }
      }
    }
    game.cacti.forEach((obstacle) => {
      obstacle.x -= game.speed * delta;
      if (obstacle.kind === "bird") obstacle.y = 250 + Math.sin(game.elapsed * 8 + obstacle.phase) * 9;
      const overlapsHorizontally = player.x + player.width - 6 > obstacle.x
        && player.x + 7 < obstacle.x + obstacle.width;
      const playerTop = player.y;
      const playerBottom = player.y + (player.crouched ? 22 : player.height);
      const obstacleTop = obstacle.kind === "bird" ? obstacle.y : 300 - obstacle.height;
      const obstacleBottom = obstacle.kind === "bird" ? obstacle.y + obstacle.height : 300;
      if (overlapsHorizontally && playerBottom > obstacleTop && playerTop < obstacleBottom) {
        finishMiniGame("Run over! Double-jump cacti and duck under birds to go farther.");
      }
    });
    game.cacti = game.cacti.filter((obstacle) => obstacle.x > -50);
    return;
  }
}

function drawMiniGame() {
  if (!activeMiniGame || !miniGameContext) return;
  if (activeMiniGame.type === "maze") drawMaze();
  else if (activeMiniGame.type === "sky") drawSky();
  else if (activeMiniGame.type === "dino") drawDino();
  else if (activeMiniGame.type === "catch") drawCatchGame();
  else if (activeMiniGame.type === "bubble") drawBubbleGame();
  else if (activeMiniGame.type === "fruit") drawFruitGame();
  drawParticles(miniGameContext, activeMiniGame.particles);
  if (activeMiniGame.over) drawGameOver();
}

function drawGameOver() {
  const ctx = miniGameContext;
  ctx.fillStyle = "rgba(12, 24, 35, 0.68)";
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.fillStyle = makeGradient(ctx, 85, 127, 515, 235, [[0, "#263e5b"], [1, "#14263d"]]);
  ctx.fillRect(85, 127, 430, 108);
  ctx.strokeStyle = "rgba(208, 236, 255, 0.6)";
  ctx.lineWidth = 2;
  ctx.strokeRect(85, 127, 430, 108);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 22px sans-serif";
  ctx.fillText("ROUND COMPLETE", miniGameCanvas.width / 2, miniGameCanvas.height / 2 - 9);
  ctx.fillStyle = "#d2e8ef";
  ctx.font = "13px sans-serif";
  ctx.fillText(`Score ${activeMiniGame.score} · Press Restart to play again`, miniGameCanvas.width / 2, miniGameCanvas.height / 2 + 20);
}

function drawMaze() {
  const game = activeMiniGame;
  const tileSize = 40;
  const ctx = miniGameContext;
  ctx.fillStyle = makeGradient(ctx, 0, 0, 0, miniGameCanvas.height, [[0, "#102039"], [1, "#07111f"]]);
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.strokeStyle = "rgba(125, 165, 203, 0.09)";
  ctx.lineWidth = 1;
  for (let x = 0; x < miniGameCanvas.width; x += tileSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, miniGameCanvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < miniGameCanvas.height; y += tileSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(miniGameCanvas.width, y);
    ctx.stroke();
  }
  game.rows.forEach((row, y) => {
    [...row].forEach((tile, x) => {
      const left = x * tileSize;
      const top = y * tileSize;
      if (tile !== "#") {
        ctx.fillStyle = (x + y) % 2 === 0 ? "rgba(35, 66, 94, 0.28)" : "rgba(12, 31, 51, 0.35)";
        ctx.fillRect(left + 1, top + 1, tileSize - 2, tileSize - 2);
      }
      if (tile === "#") {
        ctx.fillStyle = makeGradient(ctx, left, top, left + tileSize, top + tileSize, [[0, "#3d74a4"], [1, "#1c3e68"]]);
        ctx.fillRect(left + 2, top + 2, tileSize - 4, tileSize - 4);
        ctx.strokeStyle = "#4776a8";
        ctx.strokeRect(left + 4, top + 4, tileSize - 8, tileSize - 8);
      }
    });
  });
  game.dots.forEach((dot) => {
    const [x, y] = dot.split(",").map(Number);
    ctx.beginPath();
    ctx.fillStyle = "#e9e9a7";
    ctx.arc(x * tileSize + 20, y * tileSize + 20, 2.5 + Math.sin(game.elapsed * 5 + x) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  });
  game.powerups.forEach((powerup) => {
    const [x, y] = powerup.split(",").map(Number);
    const pulse = 7 + Math.sin(game.elapsed * 6 + x) * 1.5;
    ctx.save();
    ctx.shadowColor = "#6be9ff";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#a9f8ff";
    ctx.beginPath();
    ctx.arc(x * tileSize + 20, y * tileSize + 20, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  const playerX = game.player.x * tileSize + 20;
  const playerY = game.player.y * tileSize + 20;
  ctx.save();
  ctx.shadowColor = "#42d5cb";
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.fillStyle = makeGradient(ctx, playerX - 14, playerY - 14, playerX + 14, playerY + 14, [[0, "#adfff0"], [1, "#23aeb5"]]);
  ctx.arc(playerX, playerY, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#123c46";
  ctx.beginPath();
  ctx.arc(playerX + 5, playerY - 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(190, 255, 248, 0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(playerX, playerY, 17 + Math.sin(game.elapsed * 7) * 1.2, 0, Math.PI * 2);
  ctx.stroke();
  const roverX = game.rover.x * tileSize + 20;
  const roverY = game.rover.y * tileSize + 20;
  ctx.save();
  ctx.shadowColor = game.rover.stunTime > 0 ? "#70e7ff" : "#ff7583";
  ctx.shadowBlur = 12;
  ctx.fillStyle = game.rover.stunTime > 0 ? "#7bdff2" : "#ff7583";
  ctx.save();
  ctx.translate(roverX, roverY);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-10, -10, 20, 20);
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = "#5b1d37";
  ctx.fillRect(roverX - 4, roverY - 2, 3, 3);
  ctx.fillRect(roverX + 2, roverY - 2, 3, 3);
}

function drawCloud(ctx, x, y, scale = 1) {
  ctx.beginPath();
  ctx.arc(x, y, 16 * scale, 0, Math.PI * 2);
  ctx.arc(x + 19 * scale, y + 3 * scale, 13 * scale, 0, Math.PI * 2);
  ctx.arc(x - 17 * scale, y + 5 * scale, 11 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawSky() {
  const game = activeMiniGame;
  const bird = game.bird;
  const ctx = miniGameContext;
  ctx.fillStyle = makeGradient(ctx, 0, 0, 0, miniGameCanvas.height, [[0, "#75cef5"], [0.7, "#ddf7ff"], [1, "#fff2d6"]]);
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.save();
  ctx.shadowColor = "rgba(255, 202, 93, 0.6)";
  ctx.shadowBlur = 22;
  ctx.fillStyle = "#ffe39b";
  ctx.beginPath();
  ctx.arc(510, 63, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#fff";
  [[80, 72, 1], [315, 55, 0.8], [485, 96, 1.1]].forEach(([baseX, y, scale], index) => {
    const x = (((baseX - game.elapsed * (12 + index * 4)) % 700) + 700) % 700 - 45;
    drawCloud(ctx, x, y, scale);
  });
  ctx.fillStyle = makeGradient(ctx, 0, 230, 0, 340, [[0, "#9ed6a3"], [1, "#62ad88"]]);
  ctx.beginPath();
  ctx.moveTo(0, 286);
  ctx.quadraticCurveTo(120, 244, 245, 287);
  ctx.quadraticCurveTo(410, 238, 600, 284);
  ctx.lineTo(600, 340);
  ctx.lineTo(0, 340);
  ctx.fill();
  game.gates.forEach((gate) => {
    const gapTop = gate.gapY - gate.gap / 2;
    const gapBottom = gate.gapY + gate.gap / 2;
    ctx.fillStyle = makeGradient(ctx, gate.x, 0, gate.x + 54, 0, [[0, "#267f55"], [0.35, "#54b77b"], [1, "#267f55"]]);
    ctx.fillRect(gate.x, 0, 54, gapTop);
    ctx.fillRect(gate.x, gapBottom, 54, 340 - gapBottom);
    ctx.fillStyle = "#236b4a";
    ctx.fillRect(gate.x - 4, gapTop - 12, 62, 12);
    ctx.fillRect(gate.x - 4, gapBottom, 62, 12);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(gate.x + 8, 0, 3, Math.max(0, gapTop - 12));
    ctx.fillRect(gate.x + 8, gapBottom + 12, 3, Math.max(0, 328 - gapBottom));
    if (!gate.ringCollected) {
      ctx.save();
      ctx.shadowColor = "#ffe680";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = "#fff0a5";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(gate.x + 27, gate.gapY, 9 + Math.sin(game.elapsed * 7) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  });
  ctx.fillStyle = makeGradient(ctx, 0, 340, 0, 360, [[0, "#a9df8b"], [1, "#72bd78"]]);
  ctx.fillRect(0, 340, miniGameCanvas.width, 20);
  ctx.fillStyle = "#7caf6c";
  for (let mark = 0; mark < 9; mark += 1) {
    const x = (mark * 86 - game.elapsed * 100) % 650;
    ctx.fillRect((x + 650) % 650, 348 + (mark % 2) * 4, 18, 2);
  }
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(Math.max(-0.45, Math.min(0.55, bird.velocity / 700)));
  ctx.shadowColor = "rgba(82, 94, 72, 0.25)";
  ctx.shadowBlur = 7;
  ctx.fillStyle = makeGradient(ctx, -15, -12, 16, 12, [[0, "#ffd27a"], [1, "#e38746"]]);
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4a95c";
  ctx.beginPath();
  ctx.ellipse(-4, 4, 8, 3 + Math.abs(Math.sin(game.elapsed * 18)) * 4, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(7, -5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#26332e";
  ctx.beginPath();
  ctx.arc(8, -5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e57652";
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(24, 3);
  ctx.lineTo(14, 7);
  ctx.fill();
  ctx.restore();
}

function drawDino() {
  const game = activeMiniGame;
  const player = game.player;
  const ctx = miniGameContext;
  ctx.fillStyle = makeGradient(ctx, 0, 0, 0, 300, [[0, "#83d1ee"], [0.72, "#f5f2d9"], [1, "#f5f2d9"]]);
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.fillStyle = "rgba(255, 232, 153, 0.9)";
  ctx.beginPath();
  ctx.arc(492, 78, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  [[115, 72], [350, 48], [520, 99]].forEach(([baseX, y], index) => {
    const x = (((baseX - game.elapsed * (5 + index * 2)) % 690) + 690) % 690 - 45;
    drawCloud(ctx, x, y, 0.75);
  });
  ctx.fillStyle = makeGradient(ctx, 0, 205, 0, 300, [[0, "#c8e3bc"], [1, "#a9cf9f"]]);
  ctx.beginPath();
  ctx.moveTo(0, 260);
  ctx.quadraticCurveTo(105, 209, 220, 258);
  ctx.quadraticCurveTo(380, 205, 600, 255);
  ctx.lineTo(600, 300);
  ctx.lineTo(0, 300);
  ctx.fill();
  ctx.fillStyle = makeGradient(ctx, 0, 300, 0, 360, [[0, "#d5a976"], [0.08, "#7ca36d"], [1, "#526f54"]]);
  ctx.fillRect(0, 300, miniGameCanvas.width, 2);
  ctx.fillRect(0, 302, miniGameCanvas.width, 58);
  ctx.fillStyle = "#98a394";
  for (let mark = 0; mark < 7; mark += 1) {
    const x = (mark * 112 - (game.distance % 112) + 650) % 650;
    ctx.fillRect(x, 316 + (mark % 2) * 11, 24 + (mark % 3) * 8, 2);
  }
  const bodyY = player.y + (player.crouched ? 4 : 13);
  const headY = player.y + (player.crouched ? 0 : 1);
  ctx.save();
  ctx.shadowColor = "rgba(42, 77, 47, 0.24)";
  ctx.shadowBlur = 7;
  ctx.fillStyle = makeGradient(ctx, player.x, player.y, player.x + 42, player.y + 38, [[0, "#8bc77b"], [1, "#3f754f"]]);
  ctx.beginPath();
  ctx.moveTo(player.x + 8, bodyY + 9);
  ctx.lineTo(player.x - 9, bodyY + 2 + Math.sin(game.elapsed * 14) * 2);
  ctx.lineTo(player.x + 7, bodyY + 17);
  ctx.fill();
  ctx.fillRect(player.x + 5, bodyY, 27, player.crouched ? 16 : 21);
  ctx.fillRect(player.x + 22, headY, 20, 20);
  ctx.fillRect(player.x + 28, headY - 5, 9, 8);
  ctx.fillRect(player.x, bodyY + 2, 10, 7);
  ctx.restore();
  ctx.fillStyle = "#f6f7f2";
  ctx.fillRect(player.x + 34, headY + 6, 3, 3);
  ctx.fillStyle = "#416b48";
  const stride = player.grounded ? Math.sin(game.elapsed * 17) * 4 : 0;
  ctx.fillRect(player.x + 10 + stride, player.y + (player.crouched ? 16 : 32), 7, 8);
  ctx.fillRect(player.x + 26 - stride, player.y + (player.crouched ? 16 : 32), 7, 8);
  game.cacti.forEach((cactus) => {
    const base = 300;
    if (cactus.kind === "bird") {
      const wing = Math.sin(game.elapsed * 18 + cactus.phase) * 5;
      ctx.fillStyle = "#815b9d";
      ctx.beginPath();
      ctx.ellipse(cactus.x + 20, cactus.y + 10, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cactus.x + 18, cactus.y + 10);
      ctx.lineTo(cactus.x + 7, cactus.y + wing);
      ctx.lineTo(cactus.x + 25, cactus.y + 8);
      ctx.fill();
      ctx.fillStyle = "#f2c56b";
      ctx.beginPath();
      ctx.moveTo(cactus.x + 29, cactus.y + 9);
      ctx.lineTo(cactus.x + 37, cactus.y + 12);
      ctx.lineTo(cactus.x + 29, cactus.y + 15);
      ctx.fill();
    } else if (cactus.kind === "rock") {
      ctx.fillStyle = "#9c8668";
      ctx.beginPath();
      ctx.moveTo(cactus.x, base);
      ctx.lineTo(cactus.x + 5, base - cactus.height * 0.7);
      ctx.lineTo(cactus.x + cactus.width * 0.42, base - cactus.height);
      ctx.lineTo(cactus.x + cactus.width - 3, base - cactus.height * 0.72);
      ctx.lineTo(cactus.x + cactus.width, base);
      ctx.fill();
      ctx.fillStyle = "#c1a984";
      ctx.fillRect(cactus.x + 8, base - cactus.height * 0.55, 8, 3);
    } else {
      ctx.fillStyle = "#4e8c62";
      ctx.fillRect(cactus.x + cactus.width * 0.35, base - cactus.height, cactus.width * 0.35, cactus.height);
      ctx.fillRect(cactus.x, base - cactus.height * 0.65, cactus.width * 0.38, 7);
      ctx.fillRect(cactus.x, base - cactus.height * 0.65, 6, cactus.height * 0.28);
      ctx.fillRect(cactus.x + cactus.width * 0.6, base - cactus.height * 0.48, cactus.width * 0.4, 7);
      ctx.fillRect(cactus.x + cactus.width * 0.8, base - cactus.height * 0.48, 6, cactus.height * 0.2);
      ctx.fillStyle = "#8fc18b";
      ctx.fillRect(cactus.x + cactus.width * 0.48, base - cactus.height + 5, 2, cactus.height - 11);
    }
  });
}

function drawCatchGame() {
  const game = activeMiniGame;
  const ctx = miniGameContext;
  ctx.fillStyle = makeGradient(ctx, 0, 0, 0, miniGameCanvas.height, [[0, "#11182e"], [0.65, "#293f6b"], [1, "#101c39"]]);
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.save();
  ctx.shadowColor = "rgba(255, 227, 151, 0.6)";
  ctx.shadowBlur = 20;
  ctx.fillStyle = "#ffe4a3";
  ctx.beginPath();
  ctx.arc(500, 70, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  for (let index = 0; index < 38; index += 1) {
    const x = (index * 97 + 23) % miniGameCanvas.width;
    const y = (index * 61 + 17) % 285;
    const twinkle = index % 4 === 0 ? 2 + Math.sin(game.elapsed * 3 + index) * 1.4 : 1.5;
    ctx.fillRect(x, y, twinkle, twinkle);
  }
  ctx.fillStyle = "#1c2b49";
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(150, 272, 300, 302);
  ctx.quadraticCurveTo(470, 274, 600, 298);
  ctx.lineTo(600, 360);
  ctx.lineTo(0, 360);
  ctx.fill();
  ctx.fillStyle = makeGradient(ctx, 0, 315, 0, 360, [[0, "#33466a"], [1, "#1a2947"]]);
  ctx.fillRect(0, 315, miniGameCanvas.width, 45);
  game.objects.forEach((object) => {
    if (object.kind === "meteor") {
      ctx.save();
      ctx.shadowColor = "#ff765e";
      ctx.shadowBlur = 12;
      ctx.fillStyle = makeGradient(ctx, object.x - object.radius, object.y - object.radius, object.x + object.radius, object.y + object.radius, [[0, "#ffd17c"], [1, "#e65a55"]]);
      ctx.beginPath();
      ctx.arc(object.x, object.y, object.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,194,120,0.7)";
      ctx.beginPath();
      ctx.moveTo(object.x - object.radius + 2, object.y - 3);
      ctx.lineTo(object.x - object.radius - 12, object.y - 9);
      ctx.lineTo(object.x - object.radius - 8, object.y);
      ctx.closePath();
      ctx.fill();
    } else if (object.kind === "gold") {
      ctx.save();
      ctx.shadowColor = "#ffe58a";
      ctx.shadowBlur = 16;
      drawStarShape(ctx, object.x, object.y, object.radius + 2, "#fff0a1");
      drawStarShape(ctx, object.x, object.y, object.radius - 2, "#ffbd4a");
      ctx.restore();
    } else {
      drawStarShape(ctx, object.x, object.y, object.radius, "#ffd968");
    }
  });
  const { x, y, width } = game.player;
  ctx.save();
  ctx.shadowColor = "#5cd5ef";
  ctx.shadowBlur = 14;
  ctx.fillStyle = makeGradient(ctx, x, y - 10, x, y + 10, [[0, "#c7f7ff"], [1, "#48a9d2"]]);
  ctx.beginPath();
  ctx.moveTo(x - width / 2, y - 10);
  ctx.lineTo(x + width / 2, y - 10);
  ctx.lineTo(x + width / 2 - 9, y + 10);
  ctx.lineTo(x - width / 2 + 9, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#effcff";
  ctx.fillRect(x - width / 2 + 8, y - 7, width - 16, 3);
  ctx.strokeStyle = "rgba(24, 93, 131, 0.7)";
  ctx.lineWidth = 2;
  for (let slot = -2; slot <= 2; slot += 1) {
    ctx.beginPath();
    ctx.moveTo(x + slot * 11, y - 5);
    ctx.lineTo(x + slot * 8, y + 8);
    ctx.stroke();
  }
}

function drawStarShape(ctx, x, y, radius, color) {
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const distance = point % 2 === 0 ? radius : radius * 0.45;
    const pointX = x + Math.cos(angle) * distance;
    const pointY = y + Math.sin(angle) * distance;
    if (point === 0) ctx.moveTo(pointX, pointY);
    else ctx.lineTo(pointX, pointY);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawBubbleGame() {
  const ctx = miniGameContext;
  const game = activeMiniGame;
  ctx.fillStyle = makeGradient(ctx, 0, 0, 0, miniGameCanvas.height, [[0, "#78d8ef"], [0.45, "#2a99c1"], [1, "#15547f"]]);
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  for (let beam = 0; beam < 5; beam += 1) {
    const x = (beam * 145 - game.elapsed * 12 + 720) % 720 - 50;
    ctx.fillStyle = "rgba(220, 255, 255, 0.07)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 54, 0);
    ctx.lineTo(x + 108, 260);
    ctx.lineTo(x + 38, 260);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = makeGradient(ctx, 0, 300, 0, 360, [[0, "#267da1"], [1, "#124669"]]);
  ctx.fillRect(0, 300, miniGameCanvas.width, 60);
  ctx.fillStyle = "rgba(179, 238, 230, 0.55)";
  for (let plant = 0; plant < 7; plant += 1) {
    const x = (plant * 91 + 18) % miniGameCanvas.width;
    ctx.beginPath();
    ctx.moveTo(x, 336);
    ctx.quadraticCurveTo(x - 9, 318, x + Math.sin(game.elapsed * 2 + plant) * 5, 308);
    ctx.quadraticCurveTo(x + 12, 326, x, 336);
    ctx.fill();
  }
  game.bubbles.forEach((bubble, index) => {
    const colors = bubble.kind === "gold"
      ? ["#fff2a8", "#f7ad3f"]
      : bubble.kind === "bomb"
        ? ["#ffb0a3", "#d84864"]
        : index % 2 === 0
          ? ["#b6f5ff", "#568fdb"]
          : ["#e0c3ff", "#8872d8"];
    ctx.beginPath();
    ctx.fillStyle = makeGradient(ctx, bubble.x - bubble.radius, bubble.y - bubble.radius, bubble.x + bubble.radius, bubble.y + bubble.radius, [
      [0, colors[0]],
      [1, colors[1]],
    ]);
    ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.arc(bubble.x - bubble.radius * 0.32, bubble.y - bubble.radius * 0.35, bubble.radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    if (bubble.kind === "bomb") {
      ctx.strokeStyle = "#5a3344";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bubble.x + bubble.radius * 0.35, bubble.y - bubble.radius * 0.7);
      ctx.quadraticCurveTo(bubble.x + bubble.radius, bubble.y - bubble.radius * 1.2, bubble.x + bubble.radius * 0.76, bubble.y - bubble.radius * 1.35);
      ctx.stroke();
      ctx.fillStyle = "#ffe07b";
      ctx.beginPath();
      ctx.arc(bubble.x + bubble.radius * 0.76, bubble.y - bubble.radius * 1.35, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (bubble.kind === "gold") {
      ctx.fillStyle = "#fff8c4";
      ctx.font = "700 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("+5", bubble.x, bubble.y + 4);
    }
  });
}

function drawFruitGame() {
  const ctx = miniGameContext;
  const game = activeMiniGame;
  ctx.fillStyle = makeGradient(ctx, 0, 0, 0, miniGameCanvas.height, [[0, "#26384d"], [0.7, "#55706e"], [1, "#e29c68"]]);
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  for (let ray = 0; ray < 6; ray += 1) {
    const x = (ray * 132 + game.elapsed * 16) % 760 - 80;
    ctx.fillStyle = "rgba(255, 227, 178, 0.06)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 38, 0);
    ctx.lineTo(x + 190, 300);
    ctx.lineTo(x + 118, 300);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = makeGradient(ctx, 0, 312, 0, 360, [[0, "#53684e"], [1, "#263d3c"]]);
  ctx.fillRect(0, 312, miniGameCanvas.width, 48);
  game.objects.forEach((object) => drawFruitObject(ctx, object));
  game.trail.forEach((segment) => {
    ctx.save();
    ctx.globalAlpha = segment.life / segment.maxLife;
    ctx.strokeStyle = "#e7ffff";
    ctx.shadowColor = "#8df5ff";
    ctx.shadowBlur = 14;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(segment.x1, segment.y1);
    ctx.lineTo(segment.x2, segment.y2);
    ctx.stroke();
    ctx.restore();
  });
}

function drawFruitObject(ctx, object) {
  if (object.kind === "bomb") {
    ctx.save();
    ctx.shadowColor = "rgba(250, 83, 74, 0.75)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = makeGradient(ctx, object.x - object.radius, object.y - object.radius, object.x + object.radius, object.y + object.radius, [[0, "#556273"], [1, "#151d29"]]);
    ctx.beginPath();
    ctx.arc(object.x, object.y, object.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#f4c27b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(object.x + 3, object.y - object.radius + 3);
    ctx.quadraticCurveTo(object.x + object.radius * 0.55, object.y - object.radius - 11, object.x + object.radius * 0.85, object.y - object.radius - 5);
    ctx.stroke();
    ctx.fillStyle = "#fff09a";
    ctx.beginPath();
    ctx.arc(object.x + object.radius * 0.85, object.y - object.radius - 5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "700 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", object.x, object.y + 5);
    return;
  }

  const colors = {
    apple: ["#ffb0a1", "#e84747"],
    orange: ["#ffe29a", "#ed8d2f"],
    lime: ["#d9f59b", "#6cae53"],
    plum: ["#e0b5ff", "#8858be"],
  }[object.fruit];
  ctx.save();
  ctx.shadowColor = colors[1];
  ctx.shadowBlur = 15;
  ctx.fillStyle = makeGradient(ctx, object.x - object.radius, object.y - object.radius, object.x + object.radius, object.y + object.radius, [[0, colors[0]], [1, colors[1]]]);
  ctx.beginPath();
  ctx.arc(object.x, object.y, object.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.beginPath();
  ctx.ellipse(object.x - object.radius * 0.3, object.y - object.radius * 0.35, object.radius * 0.2, object.radius * 0.32, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5b4534";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(object.x, object.y - object.radius + 4);
  ctx.lineTo(object.x + 2, object.y - object.radius - 5);
  ctx.stroke();
  ctx.fillStyle = object.fruit === "plum" ? "#b9e28b" : "#7bc979";
  ctx.beginPath();
  ctx.ellipse(object.x + 7, object.y - object.radius - 3, 7, 3, -0.45, 0, Math.PI * 2);
  ctx.fill();
  if (object.fruit === "orange") {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    for (let dot = 0; dot < 5; dot += 1) {
      ctx.beginPath();
      ctx.arc(object.x + Math.cos(dot * 1.25) * object.radius * 0.5, object.y + Math.sin(dot * 1.25) * object.radius * 0.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function fruitPointFromEvent(event) {
  const bounds = miniGameCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - bounds.left) * miniGameCanvas.width / bounds.width,
    y: (event.clientY - bounds.top) * miniGameCanvas.height / bounds.height,
  };
}

function distanceToSegmentSquared(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  const nearestX = start.x + projection * dx;
  const nearestY = start.y + projection * dy;
  return (point.x - nearestX) ** 2 + (point.y - nearestY) ** 2;
}

function sliceFruitBetween(game, start, end) {
  if (Math.hypot(end.x - start.x, end.y - start.y) < 4) return;
  game.trail.push({ x1: start.x, y1: start.y, x2: end.x, y2: end.y, life: 0.2, maxLife: 0.2 });
  if (game.trail.length > 20) game.trail.shift();
  for (let index = game.objects.length - 1; index >= 0; index -= 1) {
    if (game.over) break;
    const object = game.objects[index];
    if (distanceToSegmentSquared(object, start, end) > (object.radius + 8) ** 2) continue;
    game.objects.splice(index, 1);
    if (object.kind === "bomb") {
      game.lives -= 1;
      game.combo = 0;
      game.comboTimer = 0;
      spawnParticles(game, object.x, object.y, "#ff6d61", 18);
      document.querySelector("#mini-game-status").textContent = `Bomb sliced! ${game.lives} ${game.lives === 1 ? "life" : "lives"} left.`;
      if (game.lives === 0) finishMiniGame("Too many missed fruits or bomb hits! Restart to slice again.");
    } else {
      game.combo = game.comboTimer > 0 ? Math.min(6, game.combo + 1) : 1;
      game.comboTimer = 1.1;
      const points = 10 * game.combo;
      game.score += points;
      spawnParticles(game, object.x, object.y, object.fruit === "orange" ? "#ffd16b" : "#bdf39a", 14);
      document.querySelector("#mini-game-status").textContent = `Combo x${game.combo}! +${points} points.`;
    }
  }
  setMiniGameScore();
  drawMiniGame();
}

function startFruitSlice(event) {
  if (activeMiniGame?.type !== "fruit" || activeMiniGame.over) return;
  event.preventDefault();
  miniGameCanvas.setPointerCapture?.(event.pointerId);
  activeMiniGame.pointerDown = true;
  activeMiniGame.lastPoint = fruitPointFromEvent(event);
}

function continueFruitSlice(event) {
  const game = activeMiniGame;
  if (game?.type !== "fruit" || game.over || !game.pointerDown) return;
  const point = fruitPointFromEvent(event);
  sliceFruitBetween(game, game.lastPoint, point);
  game.lastPoint = point;
}

function stopFruitSlice() {
  if (activeMiniGame?.type !== "fruit") return;
  activeMiniGame.pointerDown = false;
  activeMiniGame.lastPoint = null;
}

function moveCatchBasket(event) {
  if (activeMiniGame?.type !== "catch") return;
  const bounds = miniGameCanvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * miniGameCanvas.width / bounds.width;
  activeMiniGame.player.x = Math.max(
    activeMiniGame.player.width / 2,
    Math.min(miniGameCanvas.width - activeMiniGame.player.width / 2, x),
  );
}

function popBubble(event) {
  if (activeMiniGame?.type !== "bubble" || activeMiniGame.over) return;
  const game = activeMiniGame;
  const bounds = miniGameCanvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) * miniGameCanvas.width / bounds.width;
  const y = (event.clientY - bounds.top) * miniGameCanvas.height / bounds.height;
  let bubbleIndex = -1;
  for (let index = game.bubbles.length - 1; index >= 0; index -= 1) {
    const bubble = game.bubbles[index];
    if (Math.hypot(x - bubble.x, y - bubble.y) <= bubble.radius) {
      bubbleIndex = index;
      break;
    }
  }
  if (bubbleIndex !== -1) {
    const [bubble] = game.bubbles.splice(bubbleIndex, 1);
    if (bubble.kind === "bomb") {
      game.score = Math.max(0, game.score - 5);
      game.combo = 0;
      game.comboTimer = 0;
      spawnParticles(game, bubble.x, bubble.y, "#ff806b", 16);
      document.querySelector("#mini-game-status").textContent = "Bomb! You lost five points and your combo.";
    } else {
      game.combo = game.comboTimer > 0 ? Math.min(8, game.combo + 1) : 1;
      game.comboTimer = 1.5;
      const points = (bubble.kind === "gold" ? 5 : 1) * game.combo;
      game.score += points;
      spawnParticles(game, bubble.x, bubble.y, bubble.kind === "gold" ? "#ffe58a" : "#9deaff", 12);
      document.querySelector("#mini-game-status").textContent = bubble.kind === "gold"
        ? `Golden bubble! +${points} points.`
        : `Combo x${game.combo}! +${points} point${points === 1 ? "" : "s"}.`;
    }
    setMiniGameScore();
    drawMiniGame();
  }
}

function closeMiniGameMenu() {
  stopMiniGame();
  miniGameStage.hidden = true;
  miniGameMenu.hidden = false;
}

document.addEventListener("click", (event) => {
  const startButton = event.target.closest("[data-minigame-start]");
  if (startButton) {
    startMiniGame(startButton.dataset.minigameStart);
    return;
  }
  if (event.target.closest("#mini-game-back")) {
    closeMiniGameMenu();
    return;
  }
  if (event.target.closest("#mini-game-restart") && activeMiniGame) {
    startMiniGame(activeMiniGame.type);
    return;
  }
  const mazeButton = event.target.closest("[data-maze-step]");
  if (mazeButton) stepMaze(mazeButton.dataset.mazeStep);
});

document.addEventListener("keydown", (event) => {
  if (!activeMiniGame || event.target.closest("button, input, select, textarea")) return;
  if (activeMiniGame.type === "maze") {
    const direction = mazeKeyDirections[event.key] || mazeKeyDirections[event.key.toLowerCase()];
    if (direction) {
      event.preventDefault();
      activeMiniGame.player.direction = direction;
      if (!event.repeat) {
        activeMiniGame.player.moveElapsed = 0;
        stepMaze(direction);
      }
    }
    return;
  }
  if (activeMiniGame.type === "dino" && ["arrowdown", "s"].includes(event.key.toLowerCase())) {
    event.preventDefault();
    setDinoCrouched(true);
    return;
  }
  if (activeMiniGame.type === "catch") {
    const key = event.key.toLowerCase();
    const direction = ["arrowleft", "a"].includes(key) ? -1 : ["arrowright", "d"].includes(key) ? 1 : 0;
    if (direction) {
      event.preventDefault();
      activeMiniGame.player.direction = direction;
    }
    return;
  }
  if (event.code === "Space" || event.key === "ArrowUp") {
    event.preventDefault();
    if (activeMiniGame.type === "sky") flap();
    else jumpDino();
  }
});

document.addEventListener("keyup", (event) => {
  if (activeMiniGame?.type === "maze") {
    const direction = mazeKeyDirections[event.key] || mazeKeyDirections[event.key.toLowerCase()];
    if (direction && activeMiniGame.player.direction === direction) {
      activeMiniGame.player.direction = null;
    }
  } else if (activeMiniGame?.type === "catch") {
    const key = event.key.toLowerCase();
    const direction = ["arrowleft", "a"].includes(key) ? -1 : ["arrowright", "d"].includes(key) ? 1 : 0;
    if (direction && activeMiniGame.player.direction === direction) activeMiniGame.player.direction = 0;
  } else if (activeMiniGame?.type === "dino" && ["arrowdown", "s"].includes(event.key.toLowerCase())) {
    setDinoCrouched(false);
  }
});

const dinoDuckButton = document.querySelector("#dino-duck-button");
dinoDuckButton?.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  event.currentTarget.setPointerCapture(event.pointerId);
  setDinoCrouched(true);
});
dinoDuckButton?.addEventListener("pointerup", () => setDinoCrouched(false));
dinoDuckButton?.addEventListener("pointercancel", () => setDinoCrouched(false));
dinoDuckButton?.addEventListener("lostpointercapture", () => setDinoCrouched(false));
dinoDuckButton?.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "Enter") {
    event.preventDefault();
    setDinoCrouched(true);
  }
});
dinoDuckButton?.addEventListener("keyup", (event) => {
  if (event.code === "Space" || event.code === "Enter") setDinoCrouched(false);
});

miniGameCanvas?.addEventListener("pointerdown", () => {
  if (activeMiniGame?.type === "sky") flap();
  else if (activeMiniGame?.type === "dino") jumpDino();
});
miniGameCanvas?.addEventListener("pointerdown", (event) => {
  moveCatchBasket(event);
  popBubble(event);
  startFruitSlice(event);
});
miniGameCanvas?.addEventListener("pointermove", (event) => {
  if (event.buttons || event.pointerType === "touch") moveCatchBasket(event);
  continueFruitSlice(event);
});
miniGameCanvas?.addEventListener("pointerup", stopFruitSlice);
miniGameCanvas?.addEventListener("pointercancel", stopFruitSlice);
miniGameCanvas?.addEventListener("lostpointercapture", stopFruitSlice);

window.addEventListener("roomsync:viewchange", (event) => {
  if (event.detail !== "minigames") stopMiniGame(true);
});
