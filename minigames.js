const miniGameCanvas = document.querySelector("#mini-game-canvas");
const miniGameContext = miniGameCanvas?.getContext("2d");
const miniGameMenu = document.querySelector("#mini-game-menu");
const miniGameStage = document.querySelector("#mini-game-stage");
const mazeRows = [
  "###############",
  "#....#........#",
  "#.#..#..##....#",
  "#.#.....#.....#",
  "#.###.#...##..#",
  "#.....#.......#",
  "#..##...#.##..#",
  "#.............#",
  "###############",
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
    instructions: "Use arrow keys, WASD, or the on-screen arrows. Collect every spark and avoid the rover.",
  },
  sky: {
    title: "Sky Hopper",
    instructions: "Tap, click, or press Space to flap through the gates.",
  },
  dino: {
    title: "Dino Dash",
    instructions: "Tap, click, or press Space to jump over cacti.",
  },
};

let activeMiniGame = null;
let animationFrame = null;
let previousFrameTime = 0;
let displayedScore = -1;

function createMazeGame() {
  const dots = new Set();
  mazeRows.forEach((row, y) => {
    [...row].forEach((tile, x) => {
      if (tile === ".") dots.add(`${x},${y}`);
    });
  });
  return {
    type: "maze",
    score: 0,
    lives: 3,
    elapsed: 0,
    over: false,
    rows: mazeRows,
    dots,
    player: { x: 1, y: 1, direction: null, moveElapsed: 0 },
    rover: { x: 13, y: 7, moveElapsed: 0 },
  };
}

function createSkyGame() {
  return {
    type: "sky",
    score: 0,
    elapsed: 0,
    over: false,
    bird: { x: 130, y: 180, velocity: 0, radius: 14 },
    gates: [{ x: 520, gapY: 165, passed: false }],
    spawnElapsed: 0,
  };
}

function createDinoGame() {
  return {
    type: "dino",
    score: 0,
    elapsed: 0,
    over: false,
    distance: 0,
    speed: 185,
    player: { x: 86, y: 262, width: 42, height: 38, velocity: 0, grounded: true },
    cacti: [],
    spawnElapsed: 0.55,
  };
}

function startMiniGame(type) {
  const definition = miniGames[type];
  if (!definition || !miniGameCanvas || !miniGameContext) return;
  stopMiniGame();
  activeMiniGame = type === "maze" ? createMazeGame() : type === "sky" ? createSkyGame() : createDinoGame();
  miniGameMenu.hidden = true;
  miniGameStage.hidden = false;
  document.querySelector("#maze-controls").hidden = type !== "maze";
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
    ? `Sparks left: ${activeMiniGame.dots.size} · Lives: ${activeMiniGame.lives}`
    : activeMiniGame.type === "sky"
      ? `Gates passed: ${activeMiniGame.score}`
      : `Speed: ${Math.round(activeMiniGame.speed)} px/s`;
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

function isMazeWall(x, y) {
  return activeMiniGame.rows[y]?.[x] !== "." && activeMiniGame.rows[y]?.[x] !== " ";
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
  if (activeMiniGame.dots.delete(`${nextX},${nextY}`)) activeMiniGame.score += 10;
  if (player.x === activeMiniGame.rover.x && player.y === activeMiniGame.rover.y) {
    loseMazeLife();
  } else if (activeMiniGame.dots.size === 0) {
    finishMiniGame("You collected every spark. Nice work!");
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
  if (game.lives === 0) finishMiniGame("No lives left. Restart to explore the maze again.");
  else document.querySelector("#mini-game-status").textContent = `Bump! ${game.lives} lives left.`;
}

function moveRover() {
  const game = activeMiniGame;
  const rover = game.rover;
  const options = Object.entries(directions)
    .map(([direction, [dx, dy]]) => ({ x: rover.x + dx, y: rover.y + dy }))
    .filter(({ x, y }) => !isMazeWall(x, y));
  if (!options.length) return;
  const next = options[Math.floor(Math.random() * options.length)];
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
  if (activeMiniGame?.type === "dino" && !activeMiniGame.over && activeMiniGame.player.grounded) {
    activeMiniGame.player.velocity = -480;
    activeMiniGame.player.grounded = false;
  }
}

function updateMiniGame(delta) {
  const game = activeMiniGame;
  if (game.over) return;
  game.elapsed += delta;
  if (game.type === "maze") {
    game.player.moveElapsed += delta;
    if (game.player.direction && game.player.moveElapsed >= 0.22) {
      game.player.moveElapsed = 0;
      stepMaze(game.player.direction);
    }
    game.rover.moveElapsed += delta;
    if (!game.over && game.rover.moveElapsed >= 0.48) {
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
      game.gates.push({ x: miniGameCanvas.width + 20, gapY: 95 + Math.random() * 145, passed: false });
    }
    game.gates.forEach((gate) => {
      gate.x -= 205 * delta;
      const gapTop = gate.gapY - 68;
      const gapBottom = gate.gapY + 68;
      const overlapsBird = bird.x + bird.radius > gate.x && bird.x - bird.radius < gate.x + 54;
      if (overlapsBird && (bird.y - bird.radius < gapTop || bird.y + bird.radius > gapBottom)) {
        finishMiniGame("That gate was a close one. Restart for another flight.");
      }
      if (!gate.passed && gate.x + 54 < bird.x) {
        gate.passed = true;
        game.score += 1;
      }
    });
    game.gates = game.gates.filter((gate) => gate.x > -60);
    if (bird.y - bird.radius < 0 || bird.y + bird.radius > 338) {
      finishMiniGame("Flight over. Restart and try another run.");
    }
    return;
  }
  const player = game.player;
  player.velocity += 1350 * delta;
  player.y += player.velocity * delta;
  if (player.y >= 262) {
    player.y = 262;
    player.velocity = 0;
    player.grounded = true;
  }
  game.distance += game.speed * delta;
  game.score = Math.floor(game.distance / 20);
  game.speed = Math.min(280, 185 + game.score * 0.9);
  game.spawnElapsed += delta;
  if (game.spawnElapsed >= 1.25 + Math.random() * 0.45) {
    game.spawnElapsed = 0;
    const isRock = Math.random() > 0.78;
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
  game.cacti.forEach((cactus) => {
    cactus.x -= game.speed * delta;
    const overlaps = player.x + player.width - 6 > cactus.x && player.x + 7 < cactus.x + cactus.width;
    const hitsVertically = player.y + player.height - 4 > 300 - cactus.height;
    if (overlaps && hitsVertically) finishMiniGame("Run over! Restart and see if you can go farther.");
  });
  game.cacti = game.cacti.filter((cactus) => cactus.x > -40);
}

function drawMiniGame() {
  if (!activeMiniGame || !miniGameContext) return;
  if (activeMiniGame.type === "maze") drawMaze();
  else if (activeMiniGame.type === "sky") drawSky();
  else drawDino();
  if (activeMiniGame.over) drawGameOver();
}

function drawGameOver() {
  const ctx = miniGameContext;
  ctx.fillStyle = "rgba(12, 24, 35, 0.68)";
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("ROUND COMPLETE", miniGameCanvas.width / 2, miniGameCanvas.height / 2 - 5);
  ctx.font = "13px sans-serif";
  ctx.fillText(`Score ${activeMiniGame.score} · Press Restart to play again`, miniGameCanvas.width / 2, miniGameCanvas.height / 2 + 22);
}

function drawMaze() {
  const game = activeMiniGame;
  const tileSize = 40;
  const ctx = miniGameContext;
  ctx.fillStyle = "#101c2c";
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
      if (tile === "#") {
        ctx.fillStyle = "#244b78";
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
  const playerX = game.player.x * tileSize + 20;
  const playerY = game.player.y * tileSize + 20;
  ctx.beginPath();
  ctx.fillStyle = "#42d5cb";
  ctx.arc(playerX, playerY, 14, 0, Math.PI * 2);
  ctx.fill();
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
  ctx.fillStyle = "#ff7583";
  ctx.save();
  ctx.translate(roverX, roverY);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-10, -10, 20, 20);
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
  ctx.fillStyle = "#c8edff";
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.fillStyle = "#fff";
  [[80, 72, 1], [315, 55, 0.8], [485, 96, 1.1]].forEach(([baseX, y, scale], index) => {
    const x = (((baseX - game.elapsed * (12 + index * 4)) % 700) + 700) % 700 - 45;
    drawCloud(ctx, x, y, scale);
  });
  ctx.fillStyle = "#b2dcae";
  ctx.beginPath();
  ctx.moveTo(0, 301);
  ctx.quadraticCurveTo(120, 255, 245, 300);
  ctx.quadraticCurveTo(410, 250, 600, 298);
  ctx.lineTo(600, 340);
  ctx.lineTo(0, 340);
  ctx.fill();
  game.gates.forEach((gate) => {
    const gapTop = gate.gapY - 68;
    const gapBottom = gate.gapY + 68;
    ctx.fillStyle = "#4d9d70";
    ctx.fillRect(gate.x, 0, 54, gapTop);
    ctx.fillRect(gate.x, gapBottom, 54, 340 - gapBottom);
    ctx.fillStyle = "#347a57";
    ctx.fillRect(gate.x - 4, gapTop - 12, 62, 12);
    ctx.fillRect(gate.x - 4, gapBottom, 62, 12);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(gate.x + 8, 0, 3, Math.max(0, gapTop - 12));
    ctx.fillRect(gate.x + 8, gapBottom + 12, 3, Math.max(0, 328 - gapBottom));
  });
  ctx.fillStyle = "#a8d88c";
  ctx.fillRect(0, 340, miniGameCanvas.width, 20);
  ctx.fillStyle = "#7caf6c";
  for (let mark = 0; mark < 9; mark += 1) {
    const x = (mark * 86 - game.elapsed * 100) % 650;
    ctx.fillRect((x + 650) % 650, 348 + (mark % 2) * 4, 18, 2);
  }
  ctx.save();
  ctx.translate(bird.x, bird.y);
  ctx.rotate(Math.max(-0.45, Math.min(0.55, bird.velocity / 700)));
  ctx.fillStyle = "#d9944d";
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffdc87";
  ctx.beginPath();
  ctx.ellipse(-4, 4, 8, 4 + Math.abs(Math.sin(game.elapsed * 16)) * 2, -0.3, 0, Math.PI * 2);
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
  ctx.fillStyle = "#f6f7f2";
  ctx.fillRect(0, 0, miniGameCanvas.width, miniGameCanvas.height);
  ctx.fillStyle = "#e8efe7";
  ctx.beginPath();
  ctx.moveTo(0, 247);
  ctx.quadraticCurveTo(105, 207, 220, 246);
  ctx.quadraticCurveTo(380, 198, 600, 243);
  ctx.lineTo(600, 300);
  ctx.lineTo(0, 300);
  ctx.fill();
  ctx.fillStyle = "#fff";
  [[115, 72], [350, 48], [520, 99]].forEach(([baseX, y], index) => {
    const x = (((baseX - game.elapsed * (5 + index * 2)) % 690) + 690) % 690 - 45;
    drawCloud(ctx, x, y, 0.75);
  });
  ctx.fillStyle = "#d7ddd4";
  ctx.fillRect(0, 300, miniGameCanvas.width, 2);
  ctx.fillStyle = "#98a394";
  for (let mark = 0; mark < 7; mark += 1) {
    const x = (mark * 112 - (game.distance % 112) + 650) % 650;
    ctx.fillRect(x, 316 + (mark % 2) * 11, 24 + (mark % 3) * 8, 2);
  }
  ctx.fillStyle = "#54795c";
  ctx.beginPath();
  ctx.moveTo(player.x + 7, player.y + 22);
  ctx.lineTo(player.x - 8, player.y + 15 + Math.sin(game.elapsed * 14) * 2);
  ctx.lineTo(player.x + 6, player.y + 29);
  ctx.fill();
  ctx.fillRect(player.x + 5, player.y + 13, 27, 21);
  ctx.fillRect(player.x + 22, player.y + 1, 20, 20);
  ctx.fillRect(player.x + 28, player.y - 4, 8, 7);
  ctx.fillRect(player.x, player.y + 15, 10, 7);
  ctx.fillStyle = "#f6f7f2";
  ctx.fillRect(player.x + 34, player.y + 7, 3, 3);
  ctx.fillStyle = "#54795c";
  const stride = player.grounded ? Math.sin(game.elapsed * 17) * 4 : 0;
  ctx.fillRect(player.x + 10 + stride, player.y + 32, 7, 8);
  ctx.fillRect(player.x + 26 - stride, player.y + 32, 7, 8);
  game.cacti.forEach((cactus) => {
    const base = 300;
    if (cactus.kind === "rock") {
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
  if (event.code === "Space" || event.key === "ArrowUp") {
    event.preventDefault();
    if (activeMiniGame.type === "sky") flap();
    else jumpDino();
  }
});

document.addEventListener("keyup", (event) => {
  if (activeMiniGame?.type !== "maze") return;
  const direction = mazeKeyDirections[event.key] || mazeKeyDirections[event.key.toLowerCase()];
  if (direction && activeMiniGame.player.direction === direction) {
    activeMiniGame.player.direction = null;
  }
});

miniGameCanvas?.addEventListener("pointerdown", () => {
  if (activeMiniGame?.type === "sky") flap();
  else if (activeMiniGame?.type === "dino") jumpDino();
});

window.addEventListener("roomsync:viewchange", (event) => {
  if (event.detail !== "minigames") stopMiniGame(true);
});
