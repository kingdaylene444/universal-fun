const educationalDialog = document.querySelector(".game-dialog");

const educationalGames = {
  "Number Adventure": {
    key: "number-adventure",
    icon: "🔢",
    levels: [
      { name: "Number Trail", icon: "🌱", seconds: 60, count: 8 },
      { name: "Big Brain Bridge", icon: "🌉", seconds: 70, count: 8 },
      { name: "Math Mountain", icon: "🏔️", seconds: 80, count: 8 }
    ]
  },
  "Space Explorer": {
    key: "space-explorer",
    icon: "🚀",
    levels: [
      {
        name: "Star Spotters", icon: "⭐", seconds: 60,
        questions: [
          { prompt: "Which planet is closest to the Sun?", answer: "Mercury", choices: ["Mercury", "Earth", "Mars", "Neptune"] },
          { prompt: "What is the Sun?", answer: "A star", choices: ["A star", "A planet", "A moon", "A comet"] },
          { prompt: "Which planet is known as the Red Planet?", answer: "Mars", choices: ["Venus", "Mars", "Saturn", "Mercury"] },
          { prompt: "What is Earth's natural satellite?", answer: "The Moon", choices: ["The Moon", "The Sun", "Mars", "Venus"] },
          { prompt: "Which planet is famous for its bright rings?", answer: "Saturn", choices: ["Earth", "Saturn", "Mercury", "Mars"] }
        ]
      },
      {
        name: "Planet Pioneers", icon: "🪐", seconds: 70,
        questions: [
          { prompt: "Which is the largest planet in our solar system?", answer: "Jupiter", choices: ["Jupiter", "Earth", "Venus", "Mars"] },
          { prompt: "What do we call a person trained to travel in space?", answer: "Astronaut", choices: ["Astronaut", "Geologist", "Pilot fish", "Meteorologist"] },
          { prompt: "What is the path a planet follows around a star called?", answer: "An orbit", choices: ["An orbit", "A crater", "A galaxy", "A tail"] },
          { prompt: "Which planet do we live on?", answer: "Earth", choices: ["Earth", "Jupiter", "Neptune", "Venus"] },
          { prompt: "What is the name of the galaxy that contains our solar system?", answer: "The Milky Way", choices: ["The Milky Way", "Andromeda", "Orion", "The Moon"] }
        ]
      },
      {
        name: "Cosmic Experts", icon: "🌌", seconds: 80,
        questions: [
          { prompt: "Which planet is the hottest on average?", answer: "Venus", choices: ["Venus", "Mercury", "Mars", "Neptune"] },
          { prompt: "How many planets orbit our Sun?", answer: "Eight", choices: ["Eight", "Seven", "Nine", "Ten"] },
          { prompt: "What force keeps planets in orbit around the Sun?", answer: "Gravity", choices: ["Gravity", "Magnetism", "Wind", "Sound"] },
          { prompt: "Which planet is farthest from the Sun?", answer: "Neptune", choices: ["Neptune", "Saturn", "Earth", "Jupiter"] },
          { prompt: "What is a small rocky object orbiting the Sun called?", answer: "An asteroid", choices: ["An asteroid", "A star", "A moonbeam", "A cloud"] }
        ]
      }
    ]
  },
  "World Wonders": {
    key: "world-wonders",
    icon: "🌍",
    levels: [
      {
        name: "Map Makers", icon: "🧭", seconds: 60,
        questions: [
          { prompt: "Which is the largest ocean on Earth?", answer: "Pacific Ocean", choices: ["Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean"] },
          { prompt: "On which continent is Egypt?", answer: "Africa", choices: ["Africa", "Europe", "Asia", "South America"] },
          { prompt: "What is the world's largest hot desert?", answer: "Sahara", choices: ["Sahara", "Gobi", "Mojave", "Kalahari"] },
          { prompt: "Which country is shaped like a boot?", answer: "Italy", choices: ["Italy", "Japan", "Canada", "Peru"] },
          { prompt: "Which is the smallest continent by land area?", answer: "Australia", choices: ["Australia", "Europe", "Antarctica", "South America"] }
        ]
      },
      {
        name: "Wonder Seekers", icon: "🏛️", seconds: 70,
        questions: [
          { prompt: "In which city would you find the Eiffel Tower?", answer: "Paris", choices: ["Paris", "Rome", "Cairo", "Lisbon"] },
          { prompt: "The Great Wall is in which country?", answer: "China", choices: ["China", "India", "Japan", "Thailand"] },
          { prompt: "Which city is home to the Colosseum?", answer: "Rome", choices: ["Rome", "Athens", "Madrid", "London"] },
          { prompt: "Machu Picchu is in which country?", answer: "Peru", choices: ["Peru", "Mexico", "Chile", "Brazil"] },
          { prompt: "The Taj Mahal is in which country?", answer: "India", choices: ["India", "Egypt", "Turkey", "Nepal"] }
        ]
      },
      {
        name: "Globe Trekkers", icon: "✈️", seconds: 80,
        questions: [
          { prompt: "What is the capital city of Japan?", answer: "Tokyo", choices: ["Tokyo", "Seoul", "Beijing", "Bangkok"] },
          { prompt: "Which river flows through London?", answer: "The Thames", choices: ["The Thames", "The Nile", "The Danube", "The Amazon"] },
          { prompt: "Which mountain range includes Mount Everest?", answer: "The Himalayas", choices: ["The Himalayas", "The Andes", "The Alps", "The Rockies"] },
          { prompt: "Which country is home to the city of Marrakech?", answer: "Morocco", choices: ["Morocco", "Greece", "Kenya", "Portugal"] },
          { prompt: "Which imaginary line divides Earth into Northern and Southern Hemispheres?", answer: "The Equator", choices: ["The Equator", "The Prime Meridian", "The Tropic of Cancer", "The Arctic Circle"] }
        ]
      }
    ]
  }
};

let educationalTimer = null;
let educationalTransition = null;

function clearEducationalTimers() {
  clearInterval(educationalTimer);
  clearTimeout(educationalTransition);
  educationalTimer = null;
  educationalTransition = null;
}

educationalDialog.addEventListener("close", clearEducationalTimers);

function shuffleEducationalItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]];
  }
  return shuffled;
}

function getEducationalProgress(game, kind) {
  const maximum = kind === "unlocked-level" ? game.levels.length : Number.MAX_SAFE_INTEGER;
  const saved = Number(localStorage.getItem(`${game.key}-${kind}`) || (kind === "unlocked-level" ? 1 : 0));
  return Math.max(kind === "unlocked-level" ? 1 : 0, Math.min(maximum, Number.isFinite(saved) ? saved : 0));
}

function getNumberAdventureQuestions(levelNumber, count) {
  return Array.from({ length: count }, () => {
    let first;
    let second;
    let answer;
    let operator;

    if (levelNumber === 1) {
      first = Math.floor(Math.random() * 10) + 1;
      second = Math.floor(Math.random() * 10) + 1;
      operator = Math.random() < 0.5 ? "+" : "−";
      if (operator === "−" && second > first) [first, second] = [second, first];
      answer = operator === "+" ? first + second : first - second;
    } else if (levelNumber === 2) {
      const operation = Math.floor(Math.random() * 3);
      if (operation === 2) {
        first = Math.floor(Math.random() * 9) + 2;
        second = Math.floor(Math.random() * 5) + 2;
        operator = "×";
        answer = first * second;
      } else {
        first = Math.floor(Math.random() * 30) + 10;
        second = Math.floor(Math.random() * 20) + 1;
        operator = operation === 0 ? "+" : "−";
        if (operator === "−" && second > first) [first, second] = [second, first];
        answer = operator === "+" ? first + second : first - second;
      }
    } else {
      const operation = Math.floor(Math.random() * 4);
      if (operation === 2) {
        first = Math.floor(Math.random() * 11) + 2;
        second = Math.floor(Math.random() * 11) + 2;
        operator = "×";
        answer = first * second;
      } else if (operation === 3) {
        second = Math.floor(Math.random() * 11) + 2;
        answer = Math.floor(Math.random() * 11) + 2;
        first = second * answer;
        operator = "÷";
      } else {
        first = Math.floor(Math.random() * 81) + 20;
        second = Math.floor(Math.random() * 40) + 1;
        operator = operation === 0 ? "+" : "−";
        if (operator === "−" && second > first) [first, second] = [second, first];
        answer = operator === "+" ? first + second : first - second;
      }
    }

    const options = new Set([answer]);
    while (options.size < 4) {
      const offset = Math.floor(Math.random() * 8) + 1;
      options.add(Math.max(0, answer + (Math.random() < 0.5 ? -offset : offset)));
    }
    return {
      prompt: `${first} ${operator} ${second} = ?`,
      answer: String(answer),
      choices: shuffleEducationalItems([...options].map(String))
    };
  });
}

function showEducationalGame(gameName) {
  const game = educationalGames[gameName];
  if (!game) return;
  clearEducationalTimers();
  educationalDialog.classList.remove(
    "race-dialog", "memory-dialog", "memory-won", "memory-lost",
    "treasure-dialog", "treasure-won", "treasure-lost",
    "animal-dialog", "animal-won", "animal-lost",
    "shape-builder-dialog", "builder-won", "builder-lost",
    "speed-speller-dialog", "speller-won", "speller-lost",
    "football-roulette-dialog", "football-won", "football-lost",
    "educational-game-won", "educational-game-lost"
  );
  educationalDialog.classList.add("educational-game-dialog");

  const unlocked = getEducationalProgress(game, "unlocked-level");
  const best = getEducationalProgress(game, "best-score");
  educationalDialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close ${gameName}">×</button>
    <p class="section-kicker">${game.icon} LEARN, PLAY, AND LEVEL UP</p>
    <h2 id="dialog-title">${gameName}</h2>
    <p class="edu-intro">Choose a round, answer as many as you can, and keep an eye on the clock!</p>
    <div class="edu-levels" aria-label="Choose a round">
      ${game.levels.map((level, index) => {
        const levelNumber = index + 1;
        const available = levelNumber <= unlocked;
        return `<button class="edu-level-card ${available ? "available" : "locked"}" type="button" data-edu-level="${levelNumber}" ${available ? "" : "disabled"}>
          <span>${available ? level.icon : "🔒"}</span>
          <strong>${level.name}</strong>
          <small>${level.questions ? level.questions.length : level.count} questions · ${level.seconds}s</small>
          <b>${available ? `Play Round ${levelNumber}` : `Clear Round ${levelNumber - 1} to unlock`}</b>
        </button>`;
      }).join("")}
    </div>
    <div class="edu-menu-footer"><span>💛 3 tries</span><span>🔥 Streak points</span><span>⏱️ Timed rounds</span></div>
    <p class="edu-best">🏆 Best score: ${best} points</p>
  `;

  educationalDialog.querySelector(".dialog-close").addEventListener("click", () => educationalDialog.close());
  educationalDialog.querySelectorAll(".edu-level-card.available").forEach((button) => {
    button.addEventListener("click", () => startEducationalRound(gameName, Number(button.dataset.eduLevel)));
  });
}

function startEducationalRound(gameName, levelNumber) {
  const game = educationalGames[gameName];
  const level = game.levels[levelNumber - 1];
  if (!level || levelNumber > getEducationalProgress(game, "unlocked-level")) return;
  clearEducationalTimers();
  educationalDialog.classList.remove("educational-game-won", "educational-game-lost");

  const questions = level.questions
    ? shuffleEducationalItems(level.questions)
    : getNumberAdventureQuestions(levelNumber, level.count);
  let timeLeft = level.seconds;
  let lives = 3;
  let streak = 0;
  let score = 0;
  let questionIndex = 0;
  let answerLocked = false;
  let finished = false;

  educationalDialog.innerHTML = `
    <button class="dialog-close" type="button" aria-label="Close ${gameName}">×</button>
    <div class="edu-game-header">
      <div><p class="section-kicker">ROUND ${levelNumber} · ${gameName.toUpperCase()}</p><h2 id="dialog-title">${level.name} <span aria-hidden="true">${level.icon}</span></h2></div>
      <button class="edu-back" type="button">Rounds</button>
    </div>
    <div class="edu-stats">
      <div><strong class="edu-clock">${timeLeft}</strong><span>Seconds</span></div>
      <div><strong class="edu-score">0</strong><span>Points</span></div>
      <div><strong class="edu-streak">0 🔥</strong><span>Streak</span></div>
      <div><strong class="edu-lives">💛💛💛</strong><span>Tries</span></div>
    </div>
    <div class="edu-progress"><div class="edu-progress-fill"></div></div>
    <p class="edu-question-count">Question <strong>1 / ${questions.length}</strong></p>
    <section class="edu-question-card" aria-label="Question">
      <span class="edu-question-icon" aria-hidden="true">${game.icon}</span>
      <h3 class="edu-question"></h3>
    </section>
    <div class="edu-answers" role="group" aria-label="Choose your answer"></div>
    <p class="edu-feedback" role="status" aria-live="polite">Choose the best answer!</p>
    <button class="edu-action" type="button" hidden>Continue</button>
  `;

  const feedback = educationalDialog.querySelector(".edu-feedback");
  const action = educationalDialog.querySelector(".edu-action");
  const answerPanel = educationalDialog.querySelector(".edu-answers");
  const closeButton = educationalDialog.querySelector(".dialog-close");
  closeButton.addEventListener("click", () => educationalDialog.close());
  educationalDialog.querySelector(".edu-back").addEventListener("click", () => showEducationalGame(gameName));

  function updateEducationalStats() {
    educationalDialog.querySelector(".edu-clock").textContent = String(timeLeft);
    educationalDialog.querySelector(".edu-score").textContent = String(score);
    educationalDialog.querySelector(".edu-streak").textContent = `${streak} 🔥`;
    educationalDialog.querySelector(".edu-lives").textContent = "💛".repeat(lives) + "🤍".repeat(3 - lives);
    educationalDialog.querySelector(".edu-question-count").innerHTML = `Question <strong>${Math.min(questionIndex + 1, questions.length)} / ${questions.length}</strong>`;
    educationalDialog.querySelector(".edu-progress-fill").style.width = `${questionIndex / questions.length * 100}%`;
  }

  function finishEducationalRound(won) {
    if (finished) return;
    finished = true;
    clearEducationalTimers();
    answerPanel.querySelectorAll("button").forEach((button) => { button.disabled = true; });
    if (won) {
      const unlocked = Math.max(getEducationalProgress(game, "unlocked-level"), Math.min(game.levels.length, levelNumber + 1));
      const bonus = timeLeft * 3 + lives * 50;
      score += bonus;
      localStorage.setItem(`${game.key}-unlocked-level`, String(unlocked));
      const best = Math.max(getEducationalProgress(game, "best-score"), score);
      localStorage.setItem(`${game.key}-best-score`, String(best));
      educationalDialog.classList.add("educational-game-won");
      feedback.textContent = `Round complete! +${bonus} bonus points. Great work! 🎉`;
      action.textContent = levelNumber < game.levels.length ? "Next Round →" : "Choose Another Game";
    } else {
      educationalDialog.classList.add("educational-game-lost");
      feedback.textContent = lives === 0 ? "Out of tries! Take a breath and give the round another go." : "Time's up! Ready for another try?";
      action.textContent = "Try Again";
    }
    action.hidden = false;
    updateEducationalStats();
    educationalDialog.querySelector(".edu-progress-fill").style.width = won ? "100%" : `${questionIndex / questions.length * 100}%`;
    action.addEventListener("click", () => {
      if (won && levelNumber < game.levels.length) startEducationalRound(gameName, levelNumber + 1);
      else if (won) showEducationalGame(gameName);
      else startEducationalRound(gameName, levelNumber);
    }, { once: true });
  }

  function showEducationalQuestion() {
    if (finished) return;
    answerLocked = false;
    const question = questions[questionIndex];
    educationalDialog.querySelector(".edu-question").textContent = question.prompt;
    answerPanel.innerHTML = shuffleEducationalItems(question.choices).map((choice) =>
      `<button class="edu-answer" type="button">${choice}</button>`
    ).join("");
    answerPanel.querySelectorAll(".edu-answer").forEach((button) => {
      button.addEventListener("click", () => {
        if (finished || answerLocked) return;
        if (button.textContent === question.answer) {
          answerLocked = true;
          streak += 1;
          const points = 100 + Math.min(streak - 1, 4) * 25;
          score += points;
          questionIndex += 1;
          feedback.textContent = `That's right! +${points} points${streak > 1 ? ` · ${streak} in a row! 🔥` : "!"}`;
          updateEducationalStats();
          answerPanel.querySelectorAll("button").forEach((answerButton) => { answerButton.disabled = true; });
          if (questionIndex === questions.length) {
            finishEducationalRound(true);
          } else {
            educationalTransition = setTimeout(showEducationalQuestion, 550);
          }
          return;
        }

        lives -= 1;
        streak = 0;
        feedback.textContent = "Not quite. Take another look and try a different answer!";
        button.disabled = true;
        updateEducationalStats();
        if (lives <= 0) finishEducationalRound(false);
      });
    });
    educationalDialog.querySelector(".edu-answer").focus();
    updateEducationalStats();
  }

  educationalTimer = setInterval(() => {
    timeLeft -= 1;
    const clock = educationalDialog.querySelector(".edu-clock");
    clock.textContent = String(timeLeft);
    if (timeLeft <= 10) clock.classList.add("urgent");
    if (timeLeft <= 0) finishEducationalRound(false);
  }, 1000);
  showEducationalQuestion();
}

window.addEventListener("educational-game-open", (event) => {
  showEducationalGame(event.detail && event.detail.game);
});
