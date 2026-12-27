const menuButton = document.querySelector(".menu-button");
const nav = document.querySelector(".main-nav");

menuButton.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    nav.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

const soundToggle = document.querySelector("#sound-toggle");
soundToggle.addEventListener("click", () => {
  const isOn = soundToggle.getAttribute("aria-pressed") === "true";
  soundToggle.setAttribute("aria-pressed", String(!isOn));
  soundToggle.setAttribute("aria-label", isOn ? "Turn sound on" : "Turn sound off");
  showToast(isOn ? "Sound off" : "Sound on");
});

const dialog = document.querySelector(".game-dialog");
const dialogTitle = document.querySelector("#dialog-title");

const raceCars = [
  { name: "Sunny", emoji: "🏎️", xp: 0 },
  { name: "Breeze", emoji: "🚙", xp: 100 },
  { name: "Bolt", emoji: "🏁", xp: 250 },
  { name: "Comet", emoji: "🚓", xp: 500 },
  { name: "Apex GT", emoji: "🏎️", xp: 800 },
  { name: "Thunder", emoji: "🚗", xp: 1200 },
  { name: "Starlight", emoji: "🚘", xp: 1700 },
  { name: "Orbit", emoji: "🏎️", xp: 2300 },
  { name: "Prism", emoji: "🚙", xp: 3000 },
  { name: "Champion", emoji: "🏁", xp: 3800 }
];
const levelThresholds = [0, 100, 250, 500, 800, 1200, 1700, 2300, 3000, 3800, 4800];

const raceState = {
  xp: Number(localStorage.getItem("rainbow-racers-xp") || 0),
  selectedCar: Number(localStorage.getItem("rainbow-racers-car") || 0),
  racing: false
};
let raceTimer = null;
let boostHoldTimer = null;

function racerLevel(xp) {
  return Math.min(levelThresholds.length - 1, levelThresholds.findIndex((threshold, index) =>
    index === levelThresholds.length - 1 || xp < levelThresholds[index + 1]
  ) + 1);
}

function unlockedCarsCount(xp) {
  return raceCars.filter((car) => xp >= car.xp).length;
}

function xpProgressPercent(xp) {
  const level = racerLevel(xp);
  const current = levelThresholds[level - 1];
  const next = levelThresholds[level];
  if (level === levelThresholds.length - 1 || !next) return 100;
  return Math.max(0, Math.min(100, ((xp - current) / (next - current)) * 100));
}

function realCarClass(index) {
  return ["blue", "green", "yellow", "red", "supercar apex", "supercar azure", "supercar lime", "supercar amber", "supercar ruby", "supercar prism"][index] || "blue";
}

function openRaceDialog() {
  dialog.classList.remove("memory-dialog", "memory-won", "memory-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  dialog.classList.add("race-dialog");
  const level = racerLevel(raceState.xp);
  const nextLevelXp = levelThresholds[level];
  const selected = raceCars[raceState.selectedCar];

  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close game">×</button>
    <div class="race-header">
      <div>
        <p class="section-kicker">LEVEL ${level} RACER</p>
        <h2 id="dialog-title">Rainbow Racers</h2>
      </div>
      <div class="race-stats">
        <div class="race-stat"><strong>${raceState.xp}</strong><span>XP</span></div>
        <div class="race-stat"><strong>${unlockedCarsCount(raceState.xp)}/${raceCars.length}</strong><span>Cars</span></div>
      </div>
    </div>
    <div class="race-xp-bar" aria-label="${raceState.xp} XP toward Level ${Math.min(level + 1, 10)}">
      <div class="race-xp-fill" style="width:${xpProgressPercent(raceState.xp)}%"></div>
    </div>
    <div class="race-track-game">
      <span class="race-finish">🏁</span>
      <div class="race-lane player"><span class="race-lane-label">YOU</span><span class="race-lane-car player-car"><span class="real-race-car ${realCarClass(raceState.selectedCar)}"></span></span></div>
      <div class="race-lane cpu"><span class="race-lane-label">RIVAL</span><span class="race-lane-car cpu-car"><span class="real-race-car red"></span></span></div>
    </div>
    <div class="race-controls">
      <div class="race-status">${level < 10 ? `${Math.max(0, nextLevelXp - raceState.xp)} XP to Level ${level + 1}` : "Max level reached!"}</div>
      <button class="boost-button" type="button">Start Race</button>
    </div>
    <div class="race-garage" aria-label="Choose your car">
      ${raceCars.map((car, index) => `
        <button class="race-car-option ${raceState.xp >= car.xp ? "unlocked" : "locked"} ${raceState.selectedCar === index ? "selected" : ""}" type="button" data-car-index="${index}" ${raceState.xp >= car.xp ? "" : "disabled"}>
          <span>${raceState.xp >= car.xp ? (index >= 4 ? `<i class="garage-supercar ${realCarClass(index)}" aria-label="${car.name} supercar"></i>` : car.emoji) : "🔒"}</span>
          ${raceState.xp >= car.xp ? car.name : `${car.xp} XP`}
        </button>
      `).join("")}
    </div>
  `;

  dialog.querySelector(".dialog-close").addEventListener("click", () => {
    clearInterval(raceTimer);
    clearInterval(boostHoldTimer);
    raceState.racing = false;
    dialog.close();
  });
  dialog.addEventListener("close", () => {
    clearInterval(raceTimer);
    clearInterval(boostHoldTimer);
    raceState.racing = false;
  }, { once: true });

  dialog.querySelectorAll(".race-car-option.unlocked").forEach((button) => {
    button.addEventListener("click", () => {
      raceState.selectedCar = Number(button.dataset.carIndex);
      localStorage.setItem("rainbow-racers-car", String(raceState.selectedCar));
      openRaceDialog();
    });
  });

  const boostButton = dialog.querySelector(".boost-button");
  let playerProgress = 0;
  let cpuProgress = 0;
  let raceFinished = false;
  let pointerHandled = false;

  boostButton.addEventListener("click", () => {
    if (pointerHandled) {
      pointerHandled = false;
      return;
    }
    if (raceFinished) {
      openRaceDialog();
      return;
    }
    if (!raceState.racing) {
      startRace();
    }
    playerProgress += 24;
    updateRace();
  });

  boostButton.addEventListener("pointerdown", () => {
    if (raceFinished) return;
    pointerHandled = true;
    if (!raceState.racing) {
      startRace();
    }
    playerProgress += 24;
    updateRace();
    boostHoldTimer = setInterval(() => {
      playerProgress += 12;
      updateRace();
    }, 180);
  });

  ["pointerup", "pointerleave", "pointercancel"].forEach((eventName) => {
    boostButton.addEventListener(eventName, () => {
      clearInterval(boostHoldTimer);
      boostHoldTimer = null;
    });
  });

  function startRace() {
    raceState.racing = true;
    playerProgress = 0;
    cpuProgress = 0;
    dialog.querySelector(".race-result")?.remove();
    dialog.querySelector(".race-track-game").classList.add("boosting");
    boostButton.textContent = "HOLD TO BOOST";
    dialog.querySelector(".race-status").textContent = "Hold the button to race. Tap for a quick boost!";
    raceTimer = setInterval(() => {
    cpuProgress += 0.8 + Math.random() * 0.35;
    updateRace();
    }, 100);
  }
  function updateRace() {
    const trackWidth = dialog.querySelector(".race-track-game").clientWidth;
    const finish = Math.max(160, trackWidth - 95);
    dialog.querySelector(".player-car").style.left = `${50 + (finish - 50) * Math.min(playerProgress, 100) / 100}px`;
    dialog.querySelector(".cpu-car").style.left = `${50 + (finish - 50) * Math.min(cpuProgress, 100) / 100}px`;

    if (playerProgress >= 100 || cpuProgress >= 100) {
      clearInterval(raceTimer);
      clearInterval(boostHoldTimer);
      raceState.racing = false;
      raceFinished = true;
      dialog.querySelector(".race-track-game").classList.remove("boosting");
      const won = playerProgress >= cpuProgress;
      const reward = won ? 40 : 25;
      raceState.xp += reward;
      localStorage.setItem("rainbow-racers-xp", String(raceState.xp));
      boostButton.textContent = "Race Again";
      dialog.querySelector(".race-status").textContent = won ? `You won! +${reward} XP` : `Great race! +${reward} XP`;
      const result = document.createElement("div");
      result.className = "race-result";
      result.textContent = won ? `🏆 Victory! You unlocked ${unlockedCarsCount(raceState.xp)} cars.` : "🌈 Finish line crossed. Keep racing to unlock more cars!";
      dialog.querySelector(".race-controls").after(result);
    }
  }
}

const memoryLevels = [
  { name: "Card Collector", pairs: 4, seconds: 45 },
  { name: "Quick Thinker", pairs: 6, seconds: 50 },
  { name: "Brain Spark", pairs: 8, seconds: 55 },
  { name: "Memory Master", pairs: 10, seconds: 60 },
  { name: "Super Recall", pairs: 12, seconds: 65 },
  { name: "Ultimate Challenge", pairs: 16, seconds: 75 }
];
const memorySymbols = ["🦊", "🐼", "🦁", "🐸", "🐙", "🦄", "🐢", "🐝", "🚀", "🌈", "⭐", "🍉", "🎸", "🦋", "🍕", "⚽"];
let memoryTimer = null;
let memoryMismatchTimer = null;

function getMemoryUnlockedLevel() {
  const saved = Number(localStorage.getItem("memory-match-unlocked-level") || 1);
  return Math.max(1, Math.min(memoryLevels.length, Number.isFinite(saved) ? saved : 1));
}

function clearMemoryTimers() {
  clearInterval(memoryTimer);
  clearTimeout(memoryMismatchTimer);
  memoryTimer = null;
  memoryMismatchTimer = null;
}

function bindMemoryClose() {
  dialog.querySelector(".dialog-close").addEventListener("click", () => {
    clearMemoryTimers();
    dialog.close();
  });
}

function openMemoryDialog() {
  dialog.classList.remove("speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  dialog.classList.add("memory-dialog");
  clearMemoryTimers();
  dialog.addEventListener("close", clearMemoryTimers, { once: true });
  showMemoryLevels();
}

function showMemoryLevels(selectedLevel) {
  clearMemoryTimers();
  dialog.classList.remove("race-dialog", "memory-won", "memory-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  const unlockedLevel = getMemoryUnlockedLevel();
  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Memory Match">×</button>
    <p class="section-kicker">MEMORY MATCH ARCADE</p>
    <h2 id="dialog-title">Pick your challenge!</h2>
    <p class="memory-intro">Flip cards, find every pair, and beat the clock. Keep a streak for bonus points!</p>
    <div class="memory-level-list" aria-label="Choose a level">
      ${memoryLevels.map((level, index) => {
        const levelNumber = index + 1;
        const unlocked = levelNumber <= unlockedLevel;
        return `<button class="memory-level-button ${unlocked ? "unlocked" : "locked"} ${selectedLevel === levelNumber ? "selected" : ""}" type="button" data-memory-level="${levelNumber}" ${unlocked ? "" : "disabled"}>
          <span class="memory-level-number">${unlocked ? levelNumber : "🔒"}</span>
          <strong>${level.name}</strong>
          <small>${level.pairs} pairs · ${level.seconds}s</small>
        </button>`;
      }).join("")}
    </div>
    <p class="memory-message" role="status">Clear a level to unlock the next one.</p>
  `;
  bindMemoryClose();
  dialog.querySelectorAll(".memory-level-button.unlocked").forEach((button) => {
    button.addEventListener("click", () => startMemoryLevel(Number(button.dataset.memoryLevel)));
  });
}

function startMemoryLevel(levelNumber) {
  clearMemoryTimers();
  dialog.classList.remove("race-dialog", "memory-won", "memory-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  const level = memoryLevels[levelNumber - 1];
  const deck = memorySymbols.slice(0, level.pairs)
    .flatMap((symbol, id) => [{ symbol, id }, { symbol, id }]);
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[randomIndex]] = [deck[randomIndex], deck[index]];
  }

  let timeLeft = level.seconds;
  let moves = 0;
  let matches = 0;
  let streak = 0;
  let score = 0;
  let firstCard = null;
  let boardLocked = false;
  let finished = false;

  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Memory Match">×</button>
    <div class="memory-game-header">
      <div>
        <p class="section-kicker">LEVEL ${levelNumber} · ${level.name}</p>
        <h2 id="dialog-title">Find all the pairs!</h2>
      </div>
      <button class="memory-back" type="button">Levels</button>
    </div>
    <div class="memory-stats">
      <div><strong class="memory-time">${timeLeft}</strong><span>Seconds</span></div>
      <div><strong class="memory-matches">0/${level.pairs}</strong><span>Pairs</span></div>
      <div><strong class="memory-moves">0</strong><span>Moves</span></div>
      <div><strong class="memory-score">0</strong><span>Score</span></div>
    </div>
    <div class="memory-timer-track"><div class="memory-timer-fill"></div></div>
    <div class="memory-grid" style="--memory-columns:${level.pairs <= 6 ? 4 : level.pairs <= 10 ? 5 : level.pairs === 12 ? 6 : 8}" role="group" aria-label="${level.pairs} matching pairs">
      ${deck.map((card, index) => `<button class="memory-card" type="button" data-card-index="${index}" data-pair="${card.id}" aria-label="Hidden card" aria-pressed="false">
        <span class="memory-card-inner"><span class="memory-card-face memory-card-back" aria-hidden="true">✦</span><span class="memory-card-face memory-card-front" aria-hidden="true">${card.symbol}</span></span>
      </button>`).join("")}
    </div>
    <div class="memory-game-footer">
      <p class="memory-message" role="status" aria-live="polite">Find a pair to start a streak!</p>
      <p class="memory-streak">✨ Streak <strong>0</strong></p>
      <button class="memory-action" type="button" hidden>Continue</button>
    </div>
  `;
  bindMemoryClose();
  dialog.querySelector(".memory-back").addEventListener("click", () => showMemoryLevels(levelNumber));
  const cards = [...dialog.querySelectorAll(".memory-card")];
  const timeLabel = dialog.querySelector(".memory-time");
  const timeFill = dialog.querySelector(".memory-timer-fill");
  const message = dialog.querySelector(".memory-message");
  const actionButton = dialog.querySelector(".memory-action");

  function finishLevel(won) {
    if (finished) return;
    finished = true;
    boardLocked = true;
    clearMemoryTimers();
    cards.forEach((card) => { card.disabled = true; });
    const rewardStars = won ? (timeLeft >= 25 ? 3 : timeLeft >= 10 ? 2 : 1) : 0;
    if (won) {
      const unlocked = Math.max(getMemoryUnlockedLevel(), Math.min(memoryLevels.length, levelNumber + 1));
      localStorage.setItem("memory-match-unlocked-level", String(unlocked));
      score += timeLeft * 10;
      dialog.querySelector(".memory-score").textContent = String(score);
      dialog.classList.add("memory-won");
      message.textContent = `Level cleared! ${"⭐".repeat(rewardStars)} +${timeLeft * 10} time bonus`;
    } else {
      dialog.classList.add("memory-lost");
      message.textContent = "Time's up! Shuffle your brain and try again.";
    }
    actionButton.hidden = false;
    actionButton.textContent = won && levelNumber < memoryLevels.length ? "Next Level →" : won ? "Play Again" : "Try Again";
    actionButton.addEventListener("click", () => {
      dialog.classList.remove("memory-won", "memory-lost");
      if (won && levelNumber < memoryLevels.length) startMemoryLevel(levelNumber + 1);
      else startMemoryLevel(levelNumber);
    }, { once: true });
  }

  function selectCard(card) {
    if (boardLocked || finished || card.classList.contains("is-matched") || card === firstCard) return;
    card.classList.add("is-flipped");
    card.setAttribute("aria-pressed", "true");
    card.setAttribute("aria-label", `Card ${Number(card.dataset.cardIndex) + 1}`);

    if (!firstCard) {
      firstCard = card;
      return;
    }

    moves += 1;
    dialog.querySelector(".memory-moves").textContent = String(moves);
    if (card.dataset.pair === firstCard.dataset.pair) {
      card.classList.add("is-matched");
      firstCard.classList.add("is-matched");
      matches += 1;
      streak += 1;
      score += 100 * streak;
      dialog.querySelector(".memory-matches").textContent = `${matches}/${level.pairs}`;
      dialog.querySelector(".memory-score").textContent = String(score);
      dialog.querySelector(".memory-streak strong").textContent = String(streak);
      message.textContent = streak > 1 ? `Combo x${streak}! Keep it going!` : "Match found! Find another pair!";
      firstCard = null;
      if (matches === level.pairs) finishLevel(true);
      return;
    }

    streak = 0;
    dialog.querySelector(".memory-streak strong").textContent = "0";
    message.textContent = "Not a match — remember where they are!";
    boardLocked = true;
    const previousCard = firstCard;
    firstCard = null;
    memoryMismatchTimer = setTimeout(() => {
      [card, previousCard].forEach((item) => {
        item.classList.remove("is-flipped");
        item.setAttribute("aria-pressed", "false");
        item.setAttribute("aria-label", "Hidden card");
      });
      boardLocked = false;
    }, 650);
  }

  cards.forEach((card) => card.addEventListener("click", () => selectCard(card)));
  memoryTimer = setInterval(() => {
    timeLeft -= 1;
    timeLabel.textContent = String(timeLeft);
    timeFill.style.width = `${Math.max(0, timeLeft / level.seconds * 100)}%`;
    if (timeLeft <= 10) timeFill.classList.add("urgent");
    if (timeLeft <= 0) finishLevel(false);
  }, 1000);
}

const treasureIslands = [
  { name: "Coconut Cove", size: 4, digs: 7, icon: "🌴" },
  { name: "Coral Coast", size: 5, digs: 9, icon: "🐚" },
  { name: "Sunstone Jungle", size: 6, digs: 11, icon: "🌿" },
  { name: "Dragon's Reef", size: 7, digs: 13, icon: "🐉" }
];
const treasureTerrain = ["🌿", "🌴", "🪨", "🐚", "🌊", "🍄", "🌼", "🪵"];

function getTreasureUnlockedIsland() {
  const saved = Number(localStorage.getItem("treasure-trail-unlocked-island") || 1);
  return Math.max(1, Math.min(treasureIslands.length, Number.isFinite(saved) ? saved : 1));
}

function showTreasureIslands() {
  dialog.classList.remove("race-dialog", "memory-dialog", "memory-won", "memory-lost", "treasure-won", "treasure-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  dialog.classList.add("treasure-dialog");
  const unlocked = getTreasureUnlockedIsland();
  const coins = Number(localStorage.getItem("treasure-trail-coins") || 0);
  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Treasure Trail">×</button>
    <p class="section-kicker">🧭 THE GREAT ISLAND HUNT</p>
    <h2 id="dialog-title">Choose your island!</h2>
    <p class="treasure-intro">Follow your compass, dig up the clues, and uncover the hidden treasure before your shovels run out.</p>
    <div class="treasure-coin-total">💰 ${coins} treasure coins</div>
    <div class="treasure-islands" aria-label="Choose an island">
      ${treasureIslands.map((island, index) => {
        const level = index + 1;
        const available = level <= unlocked;
        return `<button class="treasure-island ${available ? "available" : "locked"}" type="button" data-island="${level}" ${available ? "" : "disabled"}>
          <span class="island-icon">${available ? island.icon : "🔒"}</span>
          <strong>${island.name}</strong>
          <small>${island.size}×${island.size} map · ${island.digs} digs</small>
          <span class="island-level">${available ? `Island ${level}` : `Unlock Island ${level - 1}`}</span>
        </button>`;
      }).join("")}
    </div>
    <p class="treasure-message" role="status">Every island hides one special treasure. Good luck, explorer!</p>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.querySelectorAll(".treasure-island.available").forEach((button) => {
    button.addEventListener("click", () => startTreasureLevel(Number(button.dataset.island)));
  });
}

function startTreasureLevel(levelNumber) {
  dialog.classList.remove("treasure-won", "treasure-lost");
  const island = treasureIslands[levelNumber - 1];
  const targetRow = Math.floor(Math.random() * island.size);
  const targetColumn = Math.floor(Math.random() * island.size);
  const targetIndex = targetRow * island.size + targetColumn;
  const terrain = Array.from({ length: island.size * island.size }, () =>
    treasureTerrain[Math.floor(Math.random() * treasureTerrain.length)]
  );
  let digsLeft = island.digs;
  let previousDistance = null;
  let finished = false;

  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Treasure Trail">×</button>
    <div class="treasure-header">
      <div>
        <p class="section-kicker">ISLAND ${levelNumber} · TREASURE HUNT</p>
        <h2 id="dialog-title">${island.name}</h2>
      </div>
      <button class="treasure-back" type="button">🗺️ Islands</button>
    </div>
    <div class="treasure-stats">
      <div><strong class="digs-left">${digsLeft}</strong><span>Shovels left</span></div>
      <div><strong>${island.size}×${island.size}</strong><span>Map size</span></div>
      <div><strong class="treasure-coins">${Number(localStorage.getItem("treasure-trail-coins") || 0)}</strong><span>Coins</span></div>
    </div>
    <div class="treasure-compass"><span aria-hidden="true">🧭</span><p class="treasure-message" role="status" aria-live="polite">Tap a spot on the map to dig!</p></div>
    <div class="treasure-map-board" style="--map-size:${island.size}" role="group" aria-label="${island.name} treasure map, ${island.size} rows by ${island.size} columns">
      ${terrain.map((item, index) => {
        const row = Math.floor(index / island.size) + 1;
        const column = index % island.size + 1;
        return `<button class="treasure-tile" type="button" data-index="${index}" data-row="${row - 1}" data-column="${column - 1}" aria-label="Undug map tile, row ${row}, column ${column}" aria-pressed="false"><span class="treasure-tile-face treasure-tile-cover">?</span><span class="treasure-tile-face treasure-tile-ground">${item}</span></button>`;
      }).join("")}
    </div>
    <div class="treasure-game-footer">
      <p>Find the chest and unlock the next island!</p>
      <button class="treasure-action" type="button" hidden>Continue</button>
    </div>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.querySelector(".treasure-back").addEventListener("click", showTreasureIslands);
  const tiles = [...dialog.querySelectorAll(".treasure-tile")];
  const message = dialog.querySelector(".treasure-message");
  const action = dialog.querySelector(".treasure-action");

  function finishHunt(found) {
    if (finished) return;
    finished = true;
    tiles.forEach((tile) => { tile.disabled = true; });
    if (found) {
      const unlocked = Math.max(getTreasureUnlockedIsland(), Math.min(treasureIslands.length, levelNumber + 1));
      const reward = 25 + digsLeft * 10;
      const coins = Number(localStorage.getItem("treasure-trail-coins") || 0) + reward;
      localStorage.setItem("treasure-trail-unlocked-island", String(unlocked));
      localStorage.setItem("treasure-trail-coins", String(coins));
      dialog.classList.add("treasure-won");
      message.textContent = `You found the treasure! +${reward} coins 🎉`;
      dialog.querySelector(".treasure-coins").textContent = String(coins);
      action.textContent = levelNumber < treasureIslands.length ? "Next Island →" : "Hunt Again";
    } else {
      dialog.classList.add("treasure-lost");
      message.textContent = "The trail went cold! Head back and try a fresh map.";
      action.textContent = "Try Again";
    }
    action.hidden = false;
    action.addEventListener("click", () => {
      if (found && levelNumber < treasureIslands.length) startTreasureLevel(levelNumber + 1);
      else startTreasureLevel(levelNumber);
    }, { once: true });
  }

  tiles.forEach((tile) => {
    tile.addEventListener("click", () => {
      if (finished || tile.classList.contains("dug")) return;
      tile.classList.add("dug");
      tile.setAttribute("aria-pressed", "true");
      tile.disabled = true;
      digsLeft -= 1;
      dialog.querySelector(".digs-left").textContent = String(digsLeft);

      if (Number(tile.dataset.index) === targetIndex) {
        tile.classList.add("treasure-found");
        tile.querySelector(".treasure-tile-ground").textContent = "💎";
        tile.setAttribute("aria-label", `Treasure found on row ${targetRow + 1}, column ${targetColumn + 1}`);
        message.textContent = "You found the treasure! Amazing exploring!";
        finishHunt(true);
        return;
      }

      tile.querySelector(".treasure-tile-ground").textContent = terrain[Number(tile.dataset.index)];
      const row = Number(tile.dataset.row);
      const column = Number(tile.dataset.column);
      tile.setAttribute("aria-label", `Dug map tile, row ${row + 1}, column ${column + 1}`);
      const vertical = targetRow < row ? "north" : targetRow > row ? "south" : "";
      const horizontal = targetColumn < column ? "west" : targetColumn > column ? "east" : "";
      const direction = [vertical, horizontal].filter(Boolean).join("-");
      const distance = Math.abs(targetRow - row) + Math.abs(targetColumn - column);
      const temperature = previousDistance === null ? "" : distance < previousDistance ? " You're getting warmer!" : " That spot was colder.";
      previousDistance = distance;
      message.textContent = `Your compass points ${direction}!${temperature}`;

      if (digsLeft <= 0) finishHunt(false);
    });
  });
}

const animalHabitatDetails = {
  forest: { name: "Forest", emoji: "🌳" },
  ocean: { name: "Ocean", emoji: "🌊" },
  savanna: { name: "Savanna", emoji: "🌾" },
  arctic: { name: "Arctic", emoji: "❄️" }
};
const animalSortLevels = [
  {
    name: "Woodland & Waves", seconds: 45,
    animals: [
      { name: "Fox", emoji: "🦊", habitat: "forest" },
      { name: "Owl", emoji: "🦉", habitat: "forest" },
      { name: "Dolphin", emoji: "🐬", habitat: "ocean" },
      { name: "Turtle", emoji: "🐢", habitat: "ocean" }
    ]
  },
  {
    name: "Wild Lands", seconds: 50,
    animals: [
      { name: "Lion", emoji: "🦁", habitat: "savanna" },
      { name: "Giraffe", emoji: "🦒", habitat: "savanna" },
      { name: "Elephant", emoji: "🐘", habitat: "savanna" },
      { name: "Penguin", emoji: "🐧", habitat: "arctic" },
      { name: "Polar Bear", emoji: "🐻‍❄️", habitat: "arctic" },
      { name: "Seal", emoji: "🦭", habitat: "arctic" }
    ]
  },
  {
    name: "Planet Safari", seconds: 60,
    animals: [
      { name: "Fox", emoji: "🦊", habitat: "forest" },
      { name: "Owl", emoji: "🦉", habitat: "forest" },
      { name: "Dolphin", emoji: "🐬", habitat: "ocean" },
      { name: "Turtle", emoji: "🐢", habitat: "ocean" },
      { name: "Lion", emoji: "🦁", habitat: "savanna" },
      { name: "Giraffe", emoji: "🦒", habitat: "savanna" },
      { name: "Penguin", emoji: "🐧", habitat: "arctic" },
      { name: "Polar Bear", emoji: "🐻‍❄️", habitat: "arctic" }
    ]
  }
];
let animalSortTimer = null;
let animalFeedbackTimer = null;

function getAnimalUnlockedLevel() {
  const saved = Number(localStorage.getItem("animal-sort-unlocked-level") || 1);
  return Math.max(1, Math.min(animalSortLevels.length, Number.isFinite(saved) ? saved : 1));
}

function clearAnimalTimers() {
  clearInterval(animalSortTimer);
  clearTimeout(animalFeedbackTimer);
  animalSortTimer = null;
  animalFeedbackTimer = null;
}

function showAnimalLevels() {
  clearAnimalTimers();
  dialog.classList.remove("race-dialog", "memory-dialog", "memory-won", "memory-lost", "treasure-dialog", "treasure-won", "treasure-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  dialog.classList.add("animal-dialog");
  const unlocked = getAnimalUnlockedLevel();
  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Animal Sort">×</button>
    <p class="section-kicker">🐾 WILDLIFE RESCUE CHALLENGE</p>
    <h2 id="dialog-title">Find every animal a home!</h2>
    <p class="animal-intro">Choose an animal, then tap its habitat. Make quick matches to build a big combo!</p>
    <div class="animal-levels" aria-label="Choose a challenge">
      ${animalSortLevels.map((level, index) => {
        const levelNumber = index + 1;
        const available = levelNumber <= unlocked;
        return `<button class="animal-level-card ${available ? "available" : "locked"}" type="button" data-animal-level="${levelNumber}" ${available ? "" : "disabled"}>
          <span>${available ? ["🌿", "🌍", "🦋"][index] : "🔒"}</span>
          <strong>${level.name}</strong>
          <small>${level.animals.length} animals · ${level.seconds}s</small>
          <b>${available ? `Level ${levelNumber}` : `Unlock Level ${levelNumber - 1}`}</b>
        </button>`;
      }).join("")}
    </div>
    <p class="animal-menu-note" role="status">Three mix-ups end the round. Can you get a perfect streak?</p>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", clearAnimalTimers, { once: true });
  dialog.querySelectorAll(".animal-level-card.available").forEach((button) => {
    button.addEventListener("click", () => startAnimalLevel(Number(button.dataset.animalLevel)));
  });
}

function startAnimalLevel(levelNumber) {
  clearAnimalTimers();
  dialog.classList.remove("animal-won", "animal-lost");
  const level = animalSortLevels[levelNumber - 1];
  const animals = level.animals.map((animal) => ({ ...animal, sorted: false }));
  for (let index = animals.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [animals[index], animals[randomIndex]] = [animals[randomIndex], animals[index]];
  }
  const habitats = [...new Set(animals.map((animal) => animal.habitat))];
  let timeLeft = level.seconds;
  let mistakesLeft = 3;
  let score = 0;
  let streak = 0;
  let sortedCount = 0;
  let selectedIndex = null;
  let finished = false;

  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Animal Sort">×</button>
    <div class="animal-game-header">
      <div>
        <p class="section-kicker">LEVEL ${levelNumber} · WILDLIFE TEAM</p>
        <h2 id="dialog-title">${level.name}</h2>
      </div>
      <button class="animal-back" type="button">Levels</button>
    </div>
    <p class="animal-instruction">Tap an animal, then tap the habitat where it belongs!</p>
    <div class="animal-game-stats">
      <div><strong class="animal-clock">${timeLeft}</strong><span>Seconds</span></div>
      <div><strong class="animal-score">0</strong><span>Points</span></div>
      <div><strong class="animal-streak">0</strong><span>Combo</span></div>
      <div><strong class="animal-hearts">💚💚💚</strong><span>Mix-ups left</span></div>
    </div>
    <div class="animal-progress"><div class="animal-progress-fill"></div></div>
    <div class="animal-choice-grid" aria-label="Animals to sort">
      ${animals.map((animal, index) => `<button class="animal-choice" type="button" data-animal-index="${index}" aria-pressed="false" aria-label="${animal.name}, not sorted">
        <span class="animal-choice-emoji">${animal.emoji}</span>
        <strong>${animal.name}</strong>
        <span class="animal-sorted-mark" aria-hidden="true">✓</span>
      </button>`).join("")}
    </div>
    <div class="animal-habitats" aria-label="Choose an animal habitat">
      ${habitats.map((habitat) => `<button class="animal-habitat" type="button" data-habitat="${habitat}">
        <span>${animalHabitatDetails[habitat].emoji}</span>
        <strong>${animalHabitatDetails[habitat].name}</strong>
        <small>Drop home here</small>
      </button>`).join("")}
    </div>
    <div class="animal-feedback" role="status" aria-live="polite">Let’s help these wild friends!</div>
    <button class="animal-action" type="button" hidden>Continue</button>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => {
    clearAnimalTimers();
    dialog.close();
  });
  dialog.querySelector(".animal-back").addEventListener("click", showAnimalLevels);
  const feedback = dialog.querySelector(".animal-feedback");
  const action = dialog.querySelector(".animal-action");
  const animalButtons = [...dialog.querySelectorAll(".animal-choice")];
  const habitatButtons = [...dialog.querySelectorAll(".animal-habitat")];

  function finishRound(won) {
    if (finished) return;
    finished = true;
    clearAnimalTimers();
    animalButtons.forEach((button) => { button.disabled = true; });
    habitatButtons.forEach((button) => { button.disabled = true; });
    if (won) {
      const unlocked = Math.max(getAnimalUnlockedLevel(), Math.min(animalSortLevels.length, levelNumber + 1));
      localStorage.setItem("animal-sort-unlocked-level", String(unlocked));
      const bonus = timeLeft * 5 + mistakesLeft * 75;
      score += bonus;
      dialog.querySelector(".animal-score").textContent = String(score);
      dialog.classList.add("animal-won");
      feedback.textContent = `Amazing rescue! ${streak > 1 ? `x${streak} combo! ` : ""}+${bonus} bonus points! 🌟`;
      action.textContent = levelNumber < animalSortLevels.length ? "Next Challenge →" : "Play Again";
    } else {
      dialog.classList.add("animal-lost");
      feedback.textContent = "The wildlife team needs a reset. Try the challenge again!";
      action.textContent = "Try Again";
    }
    action.hidden = false;
    action.addEventListener("click", () => {
      dialog.classList.remove("animal-won", "animal-lost");
      if (won && levelNumber < animalSortLevels.length) startAnimalLevel(levelNumber + 1);
      else startAnimalLevel(levelNumber);
    }, { once: true });
  }

  function chooseAnimal(index) {
    if (finished || animals[index].sorted) return;
    selectedIndex = selectedIndex === index ? null : index;
    animalButtons.forEach((button, buttonIndex) => {
      const isSelected = buttonIndex === selectedIndex;
      button.classList.toggle("selected", isSelected);
      button.setAttribute("aria-pressed", String(isSelected));
    });
    feedback.textContent = selectedIndex === null
      ? "Pick an animal to keep sorting!"
      : `Where does ${animals[index].name} live? Choose a habitat!`;
  }

  function chooseHabitat(habitat, button) {
    if (finished || selectedIndex === null) {
      if (!finished) feedback.textContent = "Tap an animal first, then choose its habitat!";
      return;
    }
    const animal = animals[selectedIndex];
    if (animal.habitat === habitat) {
      animal.sorted = true;
      sortedCount += 1;
      streak += 1;
      score += 100 * streak;
      const animalButton = animalButtons[selectedIndex];
      animalButton.classList.add("sorted");
      animalButton.classList.remove("selected");
      animalButton.setAttribute("aria-pressed", "true");
      animalButton.setAttribute("aria-label", `${animal.name}, sorted into ${animalHabitatDetails[habitat].name}`);
      button.classList.add("correct");
      setTimeout(() => button.classList.remove("correct"), 450);
      dialog.querySelector(".animal-score").textContent = String(score);
      dialog.querySelector(".animal-streak").textContent = String(streak);
      dialog.querySelector(".animal-progress-fill").style.width = `${sortedCount / animals.length * 100}%`;
      feedback.textContent = streak > 1 ? `Perfect! Combo x${streak}! ${animal.name} is home!` : `Great job! ${animal.name} found a home!`;
      selectedIndex = null;
      if (sortedCount === animals.length) finishRound(true);
      return;
    }

    mistakesLeft -= 1;
    streak = 0;
    dialog.querySelector(".animal-streak").textContent = "0";
    dialog.querySelector(".animal-hearts").textContent = "💚".repeat(mistakesLeft) + "🤍".repeat(3 - mistakesLeft);
    button.classList.add("wrong");
    setTimeout(() => button.classList.remove("wrong"), 450);
    feedback.textContent = `Oops! ${animal.name} doesn't live there. Try another habitat!`;
    if (mistakesLeft <= 0) finishRound(false);
  }

  animalButtons.forEach((button) => {
    button.addEventListener("click", () => chooseAnimal(Number(button.dataset.animalIndex)));
  });
  habitatButtons.forEach((button) => {
    button.addEventListener("click", () => chooseHabitat(button.dataset.habitat, button));
  });

  animalTimer = setInterval(() => {
    timeLeft -= 1;
    dialog.querySelector(".animal-clock").textContent = String(timeLeft);
    if (timeLeft <= 10) dialog.querySelector(".animal-clock").classList.add("urgent");
    if (timeLeft <= 0) finishRound(false);
  }, 1000);
}

const shapeBuildLevels = [
  {
    name: "Sunny House", scene: "🏡", seconds: 55,
    pieces: [
      { name: "Roof", shape: "triangle", glyph: "▲", color: "#f0785d" },
      { name: "Wall", shape: "square", glyph: "■", color: "#69b77b" },
      { name: "Door", shape: "rectangle", glyph: "▰", color: "#8d66bd" },
      { name: "Sun", shape: "circle", glyph: "●", color: "#ffc447" }
    ]
  },
  {
    name: "Rocket Rescue", scene: "🚀", seconds: 70,
    pieces: [
      { name: "Rocket nose", shape: "triangle", glyph: "▲", color: "#ff735e" },
      { name: "Rocket body", shape: "rectangle", glyph: "▰", color: "#4b8ff0" },
      { name: "Window", shape: "circle", glyph: "●", color: "#51c5be" },
      { name: "Wing", shape: "diamond", glyph: "◆", color: "#f6a844" },
      { name: "Star spark", shape: "star", glyph: "★", color: "#f4c63d" }
    ]
  },
  {
    name: "Robot Buddy", scene: "🤖", seconds: 85,
    pieces: [
      { name: "Antenna", shape: "hexagon", glyph: "⬢", color: "#ed6b71" },
      { name: "Head", shape: "square", glyph: "■", color: "#54a9db" },
      { name: "Power core", shape: "circle", glyph: "●", color: "#f6c344" },
      { name: "Body", shape: "rectangle", glyph: "▰", color: "#8c70ce" },
      { name: "Robot arm", shape: "diamond", glyph: "◆", color: "#54bd89" },
      { name: "Robot foot", shape: "triangle", glyph: "▲", color: "#ef8b55" }
    ]
  }
];
let shapeBuilderTimer = null;

function getShapeUnlockedLevel() {
  const saved = Number(localStorage.getItem("shape-builder-unlocked-level") || 1);
  return Math.max(1, Math.min(shapeBuildLevels.length, Number.isFinite(saved) ? saved : 1));
}

function clearShapeBuilderTimer() {
  clearInterval(shapeBuilderTimer);
  shapeBuilderTimer = null;
}

function showShapeLevels() {
  clearShapeBuilderTimer();
  dialog.classList.remove("race-dialog", "memory-dialog", "memory-won", "memory-lost", "treasure-dialog", "treasure-won", "treasure-lost", "animal-dialog", "animal-won", "animal-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
  dialog.classList.add("shape-builder-dialog");
  const unlocked = getShapeUnlockedLevel();
  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Shape Builder">×</button>
    <p class="section-kicker">✨ THE BIG BUILD CHALLENGE</p>
    <h2 id="dialog-title">What will you build?</h2>
    <p class="builder-intro">Pick a shape, find its matching blueprint spot, and bring your creation to life!</p>
    <div class="builder-levels" aria-label="Choose a build">
      ${shapeBuildLevels.map((level, index) => {
        const levelNumber = index + 1;
        const available = levelNumber <= unlocked;
        return `<button class="builder-level-card ${available ? "available" : "locked"}" type="button" data-builder-level="${levelNumber}" ${available ? "" : "disabled"}>
          <span>${available ? level.scene : "🔒"}</span>
          <strong>${level.name}</strong>
          <small>${level.pieces.length} shapes · ${level.seconds}s</small>
          <b>${available ? `Build ${levelNumber}` : `Unlock Build ${levelNumber - 1}`}</b>
        </button>`;
      }).join("")}
    </div>
    <p class="builder-menu-note" role="status">Three mix-ups and the blueprint disappears. You’ve got this!</p>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", clearShapeBuilderTimer, { once: true });
  dialog.querySelectorAll(".builder-level-card.available").forEach((button) => {
    button.addEventListener("click", () => startShapeLevel(Number(button.dataset.builderLevel)));
  });
}

function startShapeLevel(levelNumber) {
  clearShapeBuilderTimer();
  dialog.classList.remove("builder-won", "builder-lost");
  const level = shapeBuildLevels[levelNumber - 1];
  const pieces = level.pieces.map((piece) => ({ ...piece, placed: false }));
  for (let index = pieces.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [pieces[index], pieces[randomIndex]] = [pieces[randomIndex], pieces[index]];
  }
  let timeLeft = level.seconds;
  let hearts = 3;
  let combo = 0;
  let score = 0;
  let placedCount = 0;
  let selectedPiece = null;
  let finished = false;

  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Shape Builder">×</button>
    <div class="builder-game-header">
      <div>
        <p class="section-kicker">BUILD ${levelNumber} · SHAPE STUDIO</p>
        <h2 id="dialog-title">${level.name} <span aria-hidden="true">${level.scene}</span></h2>
      </div>
      <button class="builder-back" type="button">Builds</button>
    </div>
    <p class="builder-instruction">Pick a shape from your tray, then tap its matching outline!</p>
    <div class="builder-stats">
      <div><strong class="builder-clock">${timeLeft}</strong><span>Seconds</span></div>
      <div><strong class="builder-score">0</strong><span>Points</span></div>
      <div><strong class="builder-combo">0</strong><span>Combo</span></div>
      <div><strong class="builder-hearts">💛💛💛</strong><span>Mix-ups</span></div>
    </div>
    <div class="builder-progress"><div class="builder-progress-fill"></div></div>
    <div class="builder-workbench">
      <div class="builder-stage-banner"><span>${level.scene}</span><p>Your blueprint</p></div>
      <div class="builder-slots" aria-label="Blueprint shape slots">
        ${pieces.map((piece, index) => `<button class="builder-slot" type="button" data-piece-index="${index}" aria-label="${piece.name}: ${piece.shape} outline">
          <span class="builder-glyph ${piece.shape} outline" style="--piece-color:${piece.color}" aria-hidden="true">${piece.glyph}</span>
          <strong>${piece.name}</strong>
        </button>`).join("")}
      </div>
    </div>
    <div class="builder-tray-title">🧩 Shape tray <span>Choose a piece</span></div>
    <div class="builder-tray" aria-label="Available shape pieces">
      ${pieces.map((piece, index) => `<button class="builder-piece" type="button" data-piece-index="${index}" aria-pressed="false" aria-label="${piece.shape} piece: ${piece.name}">
        <span class="builder-glyph ${piece.shape}" style="--piece-color:${piece.color}" aria-hidden="true">${piece.glyph}</span>
        <strong>${piece.shape}</strong>
      </button>`).join("")}
    </div>
    <p class="builder-feedback" role="status" aria-live="polite">Ready, builder? Find the matching outline!</p>
    <button class="builder-action" type="button" hidden>Continue</button>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => {
    clearShapeBuilderTimer();
    dialog.close();
  });
  dialog.querySelector(".builder-back").addEventListener("click", showShapeLevels);
  const feedback = dialog.querySelector(".builder-feedback");
  const action = dialog.querySelector(".builder-action");
  const slotButtons = [...dialog.querySelectorAll(".builder-slot")];
  const pieceButtons = [...dialog.querySelectorAll(".builder-piece")];

  function finishBuild(won) {
    if (finished) return;
    finished = true;
    clearShapeBuilderTimer();
    slotButtons.forEach((button) => { button.disabled = true; });
    pieceButtons.forEach((button) => { button.disabled = true; });
    if (won) {
      const unlocked = Math.max(getShapeUnlockedLevel(), Math.min(shapeBuildLevels.length, levelNumber + 1));
      localStorage.setItem("shape-builder-unlocked-level", String(unlocked));
      const bonus = timeLeft * 5 + hearts * 75;
      score += bonus;
      dialog.querySelector(".builder-score").textContent = String(score);
      dialog.classList.add("builder-won");
      feedback.textContent = `Build complete! ${combo > 1 ? `Combo x${combo}! ` : ""}+${bonus} bonus points! 🎉`;
      action.textContent = levelNumber < shapeBuildLevels.length ? "Next Build →" : "Build Again";
    } else {
      dialog.classList.add("builder-lost");
      feedback.textContent = "The blueprint faded! Take a breath and try building again.";
      action.textContent = "Try Again";
    }
    action.hidden = false;
    action.addEventListener("click", () => {
      dialog.classList.remove("builder-won", "builder-lost");
      if (won && levelNumber < shapeBuildLevels.length) startShapeLevel(levelNumber + 1);
      else startShapeLevel(levelNumber);
    }, { once: true });
  }

  function choosePiece(index) {
    if (finished || pieces[index].placed) return;
    selectedPiece = selectedPiece === index ? null : index;
    pieceButtons.forEach((button, buttonIndex) => {
      const selected = buttonIndex === selectedPiece;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    feedback.textContent = selectedPiece === null
      ? "Pick a shape from the tray!"
      : `You picked a ${pieces[index].shape}. Find its outline in the blueprint!`;
  }

  function placePiece(index, slot) {
    if (finished) return;
    if (selectedPiece === null) {
      feedback.textContent = "Choose a shape piece from the tray first!";
      return;
    }
    if (pieces[index].placed) return;
    const selected = pieces[selectedPiece];
    if (selected.shape !== pieces[index].shape) {
      hearts -= 1;
      combo = 0;
      dialog.querySelector(".builder-combo").textContent = "0";
      dialog.querySelector(".builder-hearts").textContent = "💛".repeat(hearts) + "🤍".repeat(3 - hearts);
      slot.classList.add("wrong");
      setTimeout(() => slot.classList.remove("wrong"), 400);
      feedback.textContent = `Not quite! That outline needs a ${pieces[index].shape}. Try another one!`;
      if (hearts <= 0) finishBuild(false);
      return;
    }

    pieces[index].placed = true;
    placedCount += 1;
    combo += 1;
    score += 100 * combo;
    selectedPiece = null;
    slot.classList.add("filled");
    const targetGlyph = slot.querySelector(".builder-glyph");
    targetGlyph.classList.remove("outline");
    targetGlyph.classList.add("built");
    const selectedButton = pieceButtons.find((button) => Number(button.dataset.pieceIndex) === index);
    selectedButton.classList.add("used");
    selectedButton.disabled = true;
    pieceButtons.forEach((button) => {
      button.classList.remove("selected");
      button.setAttribute("aria-pressed", "false");
    });
    dialog.querySelector(".builder-score").textContent = String(score);
    dialog.querySelector(".builder-combo").textContent = String(combo);
    dialog.querySelector(".builder-progress-fill").style.width = `${placedCount / pieces.length * 100}%`;
    feedback.textContent = combo > 1 ? `Click! Combo x${combo}! Perfect shape fit!` : "Perfect fit! Keep building!";
    if (placedCount === pieces.length) finishBuild(true);
  }

  pieceButtons.forEach((button) => {
    button.addEventListener("click", () => choosePiece(Number(button.dataset.pieceIndex)));
  });
  slotButtons.forEach((button) => {
    button.addEventListener("click", () => placePiece(Number(button.dataset.pieceIndex), button));
  });

  shapeBuilderTimer = setInterval(() => {
    timeLeft -= 1;
    const clock = dialog.querySelector(".builder-clock");
    clock.textContent = String(timeLeft);
    if (timeLeft <= 10) clock.classList.add("urgent");
    if (timeLeft <= 0) finishBuild(false);
  }, 1000);
}

const speedSpellerLevels = [
  {
    name: "Animal Dash",
    icon: "🐾",
    theme: "wildlife",
    seconds: 70,
    words: [
      { word: "tiger", clue: "A striped big cat who prowls through the jungle.", emoji: "🐅" },
      { word: "panda", clue: "A black-and-white bear who loves bamboo.", emoji: "🐼" },
      { word: "rabbit", clue: "A floppy-eared hopper who munches carrots.", emoji: "🐰" },
      { word: "dolphin", clue: "A clever ocean swimmer who clicks and leaps.", emoji: "🐬" },
      { word: "monkey", clue: "A playful tree-swinger with a long tail.", emoji: "🐒" },
      { word: "turtle", clue: "A slow-and-steady friend with a shell.", emoji: "🐢" },
      { word: "penguin", clue: "A tuxedo-wearing bird that waddles and swims.", emoji: "🐧" },
      { word: "giraffe", clue: "A gentle giant with a very long neck.", emoji: "🦒" }
    ]
  },
  {
    name: "Space Sprint",
    icon: "🚀",
    theme: "space",
    seconds: 80,
    words: [
      { word: "comet", clue: "An icy space visitor with a glowing tail.", emoji: "☄️" },
      { word: "planet", clue: "A giant world that travels around a star.", emoji: "🪐" },
      { word: "rocket", clue: "A speedy ship that blasts beyond Earth.", emoji: "🚀" },
      { word: "galaxy", clue: "A huge collection of stars, gas, and dust.", emoji: "🌌" },
      { word: "meteor", clue: "A space rock that streaks like a shooting star.", emoji: "🌠" },
      { word: "orbit", clue: "The curved path a planet takes around a star.", emoji: "🛰️" },
      { word: "moonlight", clue: "The soft glow we see shining from the Moon.", emoji: "🌙" },
      { word: "astronaut", clue: "An explorer who travels and works in space.", emoji: "👩‍🚀" }
    ]
  },
  {
    name: "Word Wizard",
    icon: "🪄",
    theme: "wizard",
    seconds: 95,
    words: [
      { word: "curious", clue: "Eager to learn, ask questions, and explore.", emoji: "🔎" },
      { word: "imagine", clue: "To dream up something that is not here yet.", emoji: "💭" },
      { word: "brilliant", clue: "Super smart, bright, or wonderfully clever.", emoji: "💡" },
      { word: "adventure", clue: "An exciting journey full of surprises.", emoji: "🗺️" },
      { word: "discover", clue: "To find something new for the very first time.", emoji: "🧭" },
      { word: "fantastic", clue: "So wonderful it feels almost magical.", emoji: "✨" },
      { word: "creative", clue: "Full of fresh ideas and ways to make things.", emoji: "🎨" },
      { word: "celebrate", clue: "To have fun because something great happened.", emoji: "🎉" }
    ]
  }
];
let speedSpellerTimer = null;
let speedSpellerTransition = null;

function clearSpeedSpellerTimers() {
  clearInterval(speedSpellerTimer);
  clearTimeout(speedSpellerTransition);
  speedSpellerTimer = null;
  speedSpellerTransition = null;
}

dialog.addEventListener("close", clearSpeedSpellerTimers);

function getSpeedSpellerUnlockedLevel() {
  const saved = Number(localStorage.getItem("speed-speller-unlocked-level") || 1);
  return Math.max(1, Math.min(speedSpellerLevels.length, Number.isFinite(saved) ? saved : 1));
}

function showSpeedSpellerLevels() {
  clearSpeedSpellerTimers();
  dialog.classList.remove("race-dialog", "memory-dialog", "memory-won", "memory-lost", "treasure-dialog", "treasure-won", "treasure-lost", "animal-dialog", "animal-won", "animal-lost", "shape-builder-dialog", "builder-won", "builder-lost", "speller-won", "speller-lost");
  dialog.classList.add("speed-speller-dialog");
  const unlocked = getSpeedSpellerUnlockedLevel();
  const best = Number(localStorage.getItem("speed-speller-best-score") || 0);
  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Speed Speller">×</button>
    <p class="section-kicker">⚡ THE WORD RUSH CHALLENGE</p>
    <h2 id="dialog-title">Ready, word wizard?</h2>
    <p class="speller-intro">Crack the clue, unscramble the letters, and type the word before time runs out!</p>
    <div class="speller-levels" aria-label="Choose a spelling challenge">
      ${speedSpellerLevels.map((level, index) => {
        const levelNumber = index + 1;
        const available = levelNumber <= unlocked;
        return `<button class="speller-level-card ${available ? "available" : "locked"}" type="button" data-speller-level="${levelNumber}" ${available ? "" : "disabled"}>
          <span>${available ? level.icon : "🔒"}</span>
          <strong>${level.name}</strong>
          <small>${level.words.length} words · ${level.seconds}s</small>
          <b>${available ? `Play Round ${levelNumber}` : `Unlock Round ${levelNumber - 1}`}</b>
        </button>`;
      }).join("")}
    </div>
    <div class="speller-menu-footer"><span>💛 3 lives</span><span>🔥 Streak bonuses</span><span>💡 Helpful hints</span></div>
    <p class="speller-best">🏆 Personal best: ${best} points</p>
  `;
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.querySelectorAll(".speller-level-card.available").forEach((button) => {
    button.addEventListener("click", () => startSpeedSpellerLevel(Number(button.dataset.spellerLevel)));
  });
}

function startSpeedSpellerLevel(levelNumber) {
  clearSpeedSpellerTimers();
  dialog.classList.remove("speller-won", "speller-lost");
  dialog.classList.add("speed-speller-dialog");
  const level = speedSpellerLevels[levelNumber - 1];
  const words = [...level.words];
  for (let index = words.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [words[index], words[randomIndex]] = [words[randomIndex], words[index]];
  }
  let timeLeft = level.seconds;
  let hearts = 3;
  let combo = 0;
  let score = 0;
  let wordIndex = 0;
  let hintUsed = false;
  let finished = false;

  dialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Speed Speller">×</button>
    <div class="speller-game-header">
      <div><p class="section-kicker">ROUND ${levelNumber} · WORD RUSH</p><h2 id="dialog-title">${level.name} <span aria-hidden="true">${level.icon}</span></h2></div>
      <button class="speller-back" type="button">Rounds</button>
    </div>
    <div class="speller-stats">
      <div><strong class="speller-clock">${timeLeft}</strong><span>Seconds</span></div>
      <div><strong class="speller-score">0</strong><span>Points</span></div>
      <div><strong class="speller-combo">0</strong><span>Streak</span></div>
      <div><strong class="speller-hearts">💛💛💛</strong><span>Lives</span></div>
    </div>
    <div class="speller-progress"><div class="speller-progress-fill"></div></div>
    <div class="speller-progress-label"><span>Word <strong class="speller-word-count">1 / ${words.length}</strong></span><span class="speller-multiplier">Build your streak!</span></div>
    <section class="speller-challenge ${level.theme}" aria-label="Word clue">
      <span class="speller-emoji" aria-hidden="true"></span>
      <div><p class="speller-clue-label">YOUR CLUE</p><p class="speller-clue"></p></div>
      <div class="speller-scramble" aria-label="Scrambled letters"></div>
    </section>
    <form class="speller-form" autocomplete="off">
      <label for="speller-answer">Type the word:</label>
      <div class="speller-answer-row">
        <input id="speller-answer" class="speller-input" type="text" inputmode="text" autocapitalize="none" spellcheck="false" autocomplete="off" placeholder="Your best spelling..." required>
        <button class="speller-submit" type="submit">SPELL IT! <span aria-hidden="true">⚡</span></button>
      </div>
    </form>
    <div class="speller-tools"><button class="speller-hint" type="button">💡 Use a hint <small>(−25 pts)</small></button><span class="speller-hint-text" aria-live="polite"></span></div>
    <p class="speller-feedback" role="status" aria-live="polite">Read the clue, crack the scramble, and spell away!</p>
    <button class="speller-action" type="button" hidden>Next Round</button>
  `;

  const answerInput = dialog.querySelector(".speller-input");
  const form = dialog.querySelector(".speller-form");
  const feedback = dialog.querySelector(".speller-feedback");
  const hintButton = dialog.querySelector(".speller-hint");
  const action = dialog.querySelector(".speller-action");
  const submitButton = dialog.querySelector(".speller-submit");

  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.querySelector(".speller-back").addEventListener("click", showSpeedSpellerLevels);

  function updateSpellerStats() {
    dialog.querySelector(".speller-score").textContent = String(score);
    dialog.querySelector(".speller-combo").textContent = String(combo);
    dialog.querySelector(".speller-hearts").textContent = "💛".repeat(hearts) + "🤍".repeat(3 - hearts);
    dialog.querySelector(".speller-clock").textContent = String(timeLeft);
    dialog.querySelector(".speller-progress-fill").style.width = `${wordIndex / words.length * 100}%`;
    dialog.querySelector(".speller-word-count").textContent = `${Math.min(wordIndex + 1, words.length)} / ${words.length}`;
    dialog.querySelector(".speller-multiplier").textContent = combo >= 3 ? `🔥 ${combo} word streak!` : "Build your streak!";
  }

  function showSpellerWord() {
    if (finished) return;
    const current = words[wordIndex];
    hintUsed = false;
    dialog.querySelector(".speller-emoji").textContent = current.emoji;
    dialog.querySelector(".speller-clue").textContent = current.clue;
    dialog.querySelector(".speller-hint-text").textContent = "";
    hintButton.disabled = false;
    const letters = current.word.split("");
    for (let index = letters.length - 1; index > 0; index -= 1) {
      const randomIndex = Math.floor(Math.random() * (index + 1));
      [letters[index], letters[randomIndex]] = [letters[randomIndex], letters[index]];
    }
    if (letters.join("") === current.word && letters.length > 1) {
      letters.push(letters.shift());
    }
    dialog.querySelector(".speller-scramble").textContent = letters.join("  ").toUpperCase();
    answerInput.value = "";
    answerInput.disabled = false;
    submitButton.disabled = false;
    answerInput.focus();
    updateSpellerStats();
  }

  function finishSpeedSpeller(won) {
    if (finished) return;
    finished = true;
    clearSpeedSpellerTimers();
    answerInput.disabled = true;
    submitButton.disabled = true;
    hintButton.disabled = true;
    if (won) {
      const bonus = timeLeft * 4 + hearts * 50;
      score += bonus;
      const unlocked = Math.max(getSpeedSpellerUnlockedLevel(), Math.min(speedSpellerLevels.length, levelNumber + 1));
      localStorage.setItem("speed-speller-unlocked-level", String(unlocked));
      const best = Number(localStorage.getItem("speed-speller-best-score") || 0);
      if (score > best) localStorage.setItem("speed-speller-best-score", String(score));
      dialog.classList.add("speller-won");
      feedback.textContent = `Spell-tacular! ${words.length} words cleared and +${bonus} time-and-lives bonus! 🏆`;
      action.textContent = levelNumber < speedSpellerLevels.length ? "Next Round →" : "Choose Another Round";
      updateSpellerStats();
    } else {
      dialog.classList.add("speller-lost");
      feedback.textContent = hearts <= 0 ? "Out of lives! Shake it off and try the round again." : "Time's up! Your next word rush is waiting.";
      action.textContent = "Try Again";
    }
    action.hidden = false;
    action.addEventListener("click", () => {
      if (won && levelNumber < speedSpellerLevels.length) startSpeedSpellerLevel(levelNumber + 1);
      else if (won) showSpeedSpellerLevels();
      else startSpeedSpellerLevel(levelNumber);
    }, { once: true });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (finished) return;
    const answer = answerInput.value.trim().toLowerCase();
    if (!answer) {
      feedback.textContent = "Type your best guess first, word wizard!";
      answerInput.focus();
      return;
    }
    const current = words[wordIndex];
    if (answer === current.word) {
      combo += 1;
      const points = 100 + Math.min(combo - 1, 5) * 25 + (hintUsed ? 0 : 25);
      score += points;
      timeLeft += 2;
      wordIndex += 1;
      feedback.textContent = `Brilliant spelling! +${points} points and +2 seconds! ${combo >= 3 ? `🔥 ${combo} in a row!` : "Keep the streak alive!"}`;
      updateSpellerStats();
      if (wordIndex === words.length) finishSpeedSpeller(true);
      else {
        answerInput.disabled = true;
        submitButton.disabled = true;
        speedSpellerTransition = setTimeout(showSpellerWord, 650);
      }
      return;
    }

    hearts -= 1;
    combo = 0;
    timeLeft = Math.max(0, timeLeft - 3);
    feedback.textContent = "Not quite! The scramble still has the letters you need. −3 seconds.";
    const challenge = dialog.querySelector(".speller-challenge");
    challenge.classList.remove("speller-shake");
    void challenge.offsetWidth;
    challenge.classList.add("speller-shake");
    updateSpellerStats();
    answerInput.select();
    if (hearts <= 0 || timeLeft <= 0) finishSpeedSpeller(false);
  });

  hintButton.addEventListener("click", () => {
    if (finished || hintUsed) return;
    hintUsed = true;
    score = Math.max(0, score - 25);
    hintButton.disabled = true;
    const current = words[wordIndex];
    dialog.querySelector(".speller-hint-text").textContent = `Hint: starts with “${current.word[0].toUpperCase()}” and has ${current.word.length} letters.`;
    feedback.textContent = "A little clue boost! You've got this.";
    updateSpellerStats();
  });

  speedSpellerTimer = setInterval(() => {
    timeLeft -= 1;
    const clock = dialog.querySelector(".speller-clock");
    clock.textContent = String(timeLeft);
    if (timeLeft <= 10) clock.classList.add("urgent");
    if (timeLeft <= 0) finishSpeedSpeller(false);
  }, 1000);
  showSpellerWord();
}

document.querySelectorAll("[data-game]").forEach((button) => {
  button.addEventListener("click", () => {
    dialog.classList.remove("educational-game-dialog", "educational-game-won", "educational-game-lost");
    dialogTitle.textContent = button.dataset.game;
    if (button.dataset.game === "Word Wizard") {
      startSpeedSpellerLevel(3);
      dialog.showModal();
      return;
    }
    if (["Number Adventure", "Space Explorer", "World Wonders"].includes(button.dataset.game)) {
      window.dispatchEvent(new CustomEvent("educational-game-open", { detail: { game: button.dataset.game } }));
      dialog.showModal();
      return;
    }
    if (button.dataset.game === "Memory Match") {
      openMemoryDialog();
      dialog.showModal();
      return;
    }
    if (button.dataset.game === "Rainbow Racers") {
      openRaceDialog();
      dialog.showModal();
      return;
    }
    if (button.dataset.game === "Treasure Trail") {
      showTreasureIslands();
      dialog.showModal();
      return;
    }
    if (button.dataset.game === "Animal Sort") {
      showAnimalLevels();
      dialog.showModal();
      return;
    }
    if (button.dataset.game === "Shape Builder") {
      showShapeLevels();
      dialog.showModal();
      return;
    }
    if (button.dataset.game === "Football Roulette") {
      window.dispatchEvent(new Event("football-roulette-open"));
      dialog.showModal();
      return;
    }
    dialog.classList.remove("race-dialog", "memory-dialog", "memory-won", "memory-lost", "treasure-dialog", "treasure-won", "treasure-lost", "animal-dialog", "animal-won", "animal-lost", "shape-builder-dialog", "builder-won", "builder-lost", "speed-speller-dialog", "speller-won", "speller-lost", "football-roulette-dialog", "football-won", "football-lost");
    dialog.showModal();
  });
});

document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
document.querySelector(".dialog-play").addEventListener("click", () => {
  showToast(`${dialogTitle.textContent} is starting!`);
  dialog.close();
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

const toast = document.querySelector(".toast");
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.setAttribute("aria-hidden", "false");
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
    toast.setAttribute("aria-hidden", "true");
  }, 2200);
}

document.querySelector("#start-playing").addEventListener("click", () => {
  document.querySelector("#games").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll(".age-card").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".age-card").forEach((card) => card.classList.remove("active"));
    button.classList.add("active");
    const filter = button.dataset.ageFilter;
    document.querySelectorAll(".game-card").forEach((card) => {
      if (filter === "all") {
        card.hidden = false;
        return;
      }
      const [rangeStart, rangeEnd] = (card.dataset.age || "6-14").split("-").map(Number);
      const selectedStart = filter === "14+" ? 14 : Number(filter.split("-")[0]);
      const selectedEnd = filter === "14+" ? 99 : filter.includes("-") ? Number(filter.split("-")[1]) : selectedStart;
      card.hidden = selectedStart > rangeEnd || selectedEnd < rangeStart;
    });
    showToast(filter === "all" ? "Showing games for all ages" : `Showing games for ages ${filter}`);
  });
});

document.querySelectorAll("[data-filter-category]").forEach((button) => {
  button.addEventListener("click", () => {
    showToast("All games in this category are coming up!");
  });
});

document.querySelector("#parents-button").addEventListener("click", () => {
  showToast("Opening Parents & Safety information");
});

document.querySelector(".profile-button").addEventListener("click", () => {
  showToast("Hello! Welcome, Daylene");
});
