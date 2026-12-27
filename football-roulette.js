const footballRouletteDialog = document.querySelector(".game-dialog");

const footballRouletteRounds = [
  { name: "Rookie Cup", icon: "🌱", attempts: 8, target: 4, keeper: "Rookie Keeper" },
  { name: "Floodlight Cup", icon: "🌆", attempts: 10, target: 6, keeper: "Pro Keeper" },
  { name: "Champions Final", icon: "🏆", attempts: 12, target: 7, keeper: "Star Keeper" }
];

const footballRoulettePlays = [
  {
    name: "Penalty",
    icon: "🥅",
    instruction: "Pick a corner and try to send the keeper the wrong way!",
    choices: [
      { target: "left", label: "Bottom left", icon: "↙️" },
      { target: "center", label: "Straight down the middle", icon: "⬇️" },
      { target: "right", label: "Bottom right", icon: "↘️" }
    ]
  },
  {
    name: "Free kick",
    icon: "🌀",
    instruction: "Bend it around the wall and into a corner!",
    choices: [
      { target: "left", label: "Curl around the left", icon: "〰️" },
      { target: "center", label: "Dip over the wall", icon: "⬆️" },
      { target: "right", label: "Swerve around the right", icon: "〰️" }
    ]
  },
  {
    name: "Corner",
    icon: "🚩",
    instruction: "Choose where to whip your cross into the box!",
    choices: [
      { target: "left", label: "Near post", icon: "📍" },
      { target: "center", label: "Penalty spot", icon: "🎯" },
      { target: "right", label: "Far post", icon: "📍" }
    ]
  }
];

let footballRouletteTransition = null;

function clearFootballRouletteTransition() {
  clearTimeout(footballRouletteTransition);
  footballRouletteTransition = null;
}

footballRouletteDialog.addEventListener("close", clearFootballRouletteTransition);

function getFootballRouletteUnlockedRound() {
  const saved = Number(localStorage.getItem("football-roulette-unlocked-round") || 1);
  return Math.max(1, Math.min(footballRouletteRounds.length, Number.isFinite(saved) ? saved : 1));
}

function showFootballRouletteRounds() {
  clearFootballRouletteTransition();
  footballRouletteDialog.classList.remove(
    "race-dialog", "memory-dialog", "memory-won", "memory-lost",
    "treasure-dialog", "treasure-won", "treasure-lost",
    "animal-dialog", "animal-won", "animal-lost",
    "shape-builder-dialog", "builder-won", "builder-lost",
    "speed-speller-dialog", "speller-won", "speller-lost",
    "football-won", "football-lost"
  );
  footballRouletteDialog.classList.add("football-roulette-dialog");
  const unlocked = getFootballRouletteUnlockedRound();
  const best = Number(localStorage.getItem("football-roulette-best-score") || 0);
  footballRouletteDialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Football Roulette">×</button>
    <p class="section-kicker">⚽ SPIN THE PLAY · SCORE THE GOAL</p>
    <h2 id="dialog-title">Football Roulette</h2>
    <p class="football-intro">Spin for a penalty, free kick, or corner. Pick your shot, beat the keeper, and build your goal streak!</p>
    <div class="football-rounds" aria-label="Choose a cup">
      ${footballRouletteRounds.map((round, index) => {
        const roundNumber = index + 1;
        const available = roundNumber <= unlocked;
        return `<button class="football-round-card ${available ? "available" : "locked"}" type="button" data-football-round="${roundNumber}" ${available ? "" : "disabled"}>
          <span>${available ? round.icon : "🔒"}</span>
          <strong>${round.name}</strong>
          <small>${round.attempts} plays · ${round.target} goals to win</small>
          <b>${available ? `Kick off ${roundNumber}` : `Win Cup ${roundNumber - 1} to unlock`}</b>
        </button>`;
      }).join("")}
    </div>
    <div class="football-menu-tags"><span>🥅 Penalties</span><span>🌀 Free kicks</span><span>🚩 Corners</span><span>🔥 Goal streaks</span></div>
    <p class="football-best">🏆 Personal best: ${best} points</p>
  `;
  footballRouletteDialog.querySelector(".dialog-close").addEventListener("click", () => footballRouletteDialog.close());
  footballRouletteDialog.querySelectorAll(".football-round-card.available").forEach((button) => {
    button.addEventListener("click", () => startFootballRouletteRound(Number(button.dataset.footballRound)));
  });
}

function startFootballRouletteRound(roundNumber) {
  clearFootballRouletteTransition();
  footballRouletteDialog.classList.remove("football-won", "football-lost");
  const round = footballRouletteRounds[roundNumber - 1];
  let shots = 0;
  let goals = 0;
  let misses = 0;
  let streak = 0;
  let score = 0;
  let previousPlay = null;
  let activePlay = null;
  let roundOver = false;

  footballRouletteDialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close Football Roulette">×</button>
    <div class="football-game-header">
      <div><p class="section-kicker">CUP ${roundNumber} · FOOTBALL ROULETTE</p><h2 id="dialog-title">${round.name} <span aria-hidden="true">${round.icon}</span></h2></div>
      <button class="football-back" type="button">Cups</button>
    </div>
    <div class="football-stats">
      <div><strong class="football-goals">0</strong><span>Goals</span></div>
      <div><strong class="football-score">0</strong><span>Points</span></div>
      <div><strong class="football-shot-count">0 / ${round.attempts}</strong><span>Plays</span></div>
      <div><strong class="football-lives">💛💛💛</strong><span>Lives</span></div>
    </div>
    <div class="football-progress"><div class="football-progress-fill"></div></div>
    <p class="football-target">Score <strong>${round.target} goals</strong> to lift the cup · Streak <strong class="football-streak">0 🔥</strong></p>
    <div class="football-stadium">
      <div class="football-scoreboard"><span>HOME</span><strong class="football-board-score">0 — 0</strong><span>AWAY</span></div>
      <div class="football-goal">
        <div class="football-net"></div>
        <span class="football-keeper" aria-label="${round.keeper}">🧤</span>
        <span class="football-ball" aria-hidden="true">⚽</span>
      </div>
      <div class="football-pitch-lines"></div>
      <div class="football-crowd">🙌　🎉　🙌　⚽　🙌　🎉　🙌　⚽　🙌</div>
    </div>
    <div class="football-play-panel">
      <div class="football-roulette">
        <div class="football-wheel" aria-hidden="true"><span>🥅</span><span>🌀</span><span>🚩</span></div>
        <div class="football-roulette-copy"><strong class="football-play-name">The ball is yours!</strong><span class="football-play-instruction">Spin the roulette to find your next set piece.</span></div>
        <button class="football-spin" type="button">SPIN THE PLAY <span aria-hidden="true">🎡</span></button>
      </div>
      <div class="football-choices" hidden></div>
    </div>
    <p class="football-feedback" role="status" aria-live="polite">Ready to take your first kick? ⚽</p>
    <button class="football-action" type="button" hidden>Next Cup</button>
  `;

  const spinButton = footballRouletteDialog.querySelector(".football-spin");
  const wheel = footballRouletteDialog.querySelector(".football-wheel");
  const choicePanel = footballRouletteDialog.querySelector(".football-choices");
  const feedback = footballRouletteDialog.querySelector(".football-feedback");
  const action = footballRouletteDialog.querySelector(".football-action");
  const playName = footballRouletteDialog.querySelector(".football-play-name");
  const playInstruction = footballRouletteDialog.querySelector(".football-play-instruction");
  const stadium = footballRouletteDialog.querySelector(".football-stadium");
  const ball = footballRouletteDialog.querySelector(".football-ball");
  const keeper = footballRouletteDialog.querySelector(".football-keeper");

  footballRouletteDialog.querySelector(".dialog-close").addEventListener("click", () => footballRouletteDialog.close());
  footballRouletteDialog.querySelector(".football-back").addEventListener("click", showFootballRouletteRounds);

  function updateFootballStats() {
    footballRouletteDialog.querySelector(".football-goals").textContent = String(goals);
    footballRouletteDialog.querySelector(".football-score").textContent = String(score);
    footballRouletteDialog.querySelector(".football-shot-count").textContent = `${shots} / ${round.attempts}`;
    footballRouletteDialog.querySelector(".football-lives").textContent = "💛".repeat(3 - misses) + "🤍".repeat(misses);
    footballRouletteDialog.querySelector(".football-streak").textContent = `${streak} 🔥`;
    footballRouletteDialog.querySelector(".football-progress-fill").style.width = `${shots / round.attempts * 100}%`;
    footballRouletteDialog.querySelector(".football-board-score").textContent = `${goals} — 0`;
  }

  function finishFootballRound(won) {
    if (roundOver) return;
    roundOver = true;
    clearFootballRouletteTransition();
    spinButton.disabled = true;
    choicePanel.hidden = true;
    if (won) {
      const bonus = Math.max(0, round.attempts - shots) * 25 + streak * 50;
      score += bonus;
      const unlocked = Math.max(getFootballRouletteUnlockedRound(), Math.min(footballRouletteRounds.length, roundNumber + 1));
      localStorage.setItem("football-roulette-unlocked-round", String(unlocked));
      const best = Number(localStorage.getItem("football-roulette-best-score") || 0);
      if (score > best) localStorage.setItem("football-roulette-best-score", String(score));
      footballRouletteDialog.classList.add("football-won");
      feedback.textContent = `Cup champions! ${goals} goals and +${bonus} bonus points! 🏆`;
      action.textContent = roundNumber < footballRouletteRounds.length ? "Next Cup →" : "Choose Another Cup";
    } else {
      footballRouletteDialog.classList.add("football-lost");
      feedback.textContent = misses >= 3 ? "The keeper got the better of you this time. Take a breath and try again!" : `So close! You needed ${round.target} goals. Have another go!`;
      action.textContent = "Rematch";
    }
    updateFootballStats();
    action.hidden = false;
    action.addEventListener("click", () => {
      if (won && roundNumber < footballRouletteRounds.length) startFootballRouletteRound(roundNumber + 1);
      else if (won) showFootballRouletteRounds();
      else startFootballRouletteRound(roundNumber);
    }, { once: true });
  }

  function resolveKick(target) {
    if (roundOver || !activePlay) return;
    choicePanel.querySelectorAll(".football-choice").forEach((button) => { button.disabled = true; });
    spinButton.disabled = true;
    shots += 1;
    const directions = ["left", "center", "right"];
    const keeperGuess = directions[Math.floor(Math.random() * directions.length)];
    let scored = false;
    let resultText = "";

    if (activePlay.name === "Penalty") {
      scored = target !== keeperGuess;
      resultText = scored ? "GOAL! You sent the keeper the wrong way!" : "Saved! The keeper guessed your corner!";
    } else if (activePlay.name === "Free kick") {
      const wallBlock = Math.random() < 0.18;
      scored = !wallBlock && target !== keeperGuess;
      resultText = wallBlock ? "The wall got in the way! Try a different curve next time." : scored ? "What a free kick! It curled right into the net!" : "The keeper read your curl and made the save!";
    } else {
      const defenderGuess = directions[Math.floor(Math.random() * directions.length)];
      const crossBlocked = target === defenderGuess;
      scored = !crossBlocked && target !== keeperGuess;
      resultText = crossBlocked ? "The defender cut out your cross!" : scored ? "Perfect delivery! Your teammate heads it home!" : "A great cross, but the keeper claims it!";
    }

    if (scored) {
      goals += 1;
      streak += 1;
      score += 150 + Math.min(streak - 1, 5) * 30;
      stadium.classList.add("football-goal-scored");
      keeper.textContent = "😵";
      ball.className = `football-ball ball-${target} scored`;
      feedback.textContent = `${resultText} +${150 + Math.min(streak - 1, 5) * 30} points! 🔥`;
    } else {
      misses += 1;
      streak = 0;
      stadium.classList.add("football-shot-saved");
      keeper.textContent = "🧤";
      ball.className = `football-ball ball-${target} saved`;
      feedback.textContent = resultText;
    }

    updateFootballStats();
    activePlay = null;
    if (goals >= round.target) {
      finishFootballRound(true);
    } else if (misses >= 3 || shots >= round.attempts) {
      finishFootballRound(false);
    } else {
      footballRouletteTransition = setTimeout(() => {
        stadium.classList.remove("football-goal-scored", "football-shot-saved");
        ball.className = "football-ball";
        keeper.textContent = "🧤";
        playName.textContent = "Pick your next play!";
        playInstruction.textContent = "Spin again for a penalty, free kick, or corner.";
        choicePanel.hidden = true;
        spinButton.hidden = false;
        spinButton.disabled = false;
        spinButton.textContent = "SPIN AGAIN ⚽";
      }, 850);
    }
  }

  spinButton.addEventListener("click", () => {
    if (roundOver) return;
    clearFootballRouletteTransition();
    spinButton.disabled = true;
    choicePanel.hidden = true;
    wheel.classList.remove("spinning");
    void wheel.offsetWidth;
    wheel.classList.add("spinning");
    playName.textContent = "The roulette is spinning…";
    playInstruction.textContent = "Which set piece will you get?";
    footballRouletteTransition = setTimeout(() => {
      const choices = footballRoulettePlays.filter((play) => play.name !== previousPlay);
      activePlay = choices[Math.floor(Math.random() * choices.length)];
      previousPlay = activePlay.name;
      wheel.classList.remove("spinning");
      playName.textContent = `${activePlay.icon} ${activePlay.name}!`;
      playInstruction.textContent = activePlay.instruction;
      choicePanel.innerHTML = activePlay.choices.map((choice) =>
        `<button class="football-choice" type="button" data-target="${choice.target}"><span>${choice.icon}</span><strong>${choice.label}</strong></button>`
      ).join("");
      choicePanel.hidden = false;
      spinButton.hidden = true;
      choicePanel.querySelectorAll(".football-choice").forEach((button) => {
        button.addEventListener("click", () => resolveKick(button.dataset.target));
      });
    }, 750);
  });
}

window.addEventListener("football-roulette-open", showFootballRouletteRounds);
