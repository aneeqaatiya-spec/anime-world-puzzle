/* =====================================
   SHADOW PUZZLE - GAME JAVASCRIPT
===================================== */

const $ = id => document.getElementById(id);

const screens = [
    "welcomeScreen",
    "levelScreen",
    "gameScreen",
    "winScreen",
    "finalScreen"
];

let currentLevel = 1;
let gridSize = 3;
let tiles = [];
let moves = 0;
let seconds = 0;
let timerInterval = null;
let gameStarted = false;
let unlockedLevel = Number(localStorage.getItem("puzzleUnlocked")) || 1;
let completedLevels = JSON.parse(
    localStorage.getItem("puzzleCompleted") || "[]"
);

const levelNames = [
    "Moonlight Warrior", "Crimson Dream", "Silent Guardian",
    "Mystic Soul", "Shadow Princess", "Blue Phantom",
    "Eternal Flame", "Lost Samurai", "Frozen Heart",
    "Dark Angel", "Night Hunter", "Celestial Spirit",
    "Phantom Blade", "Star Guardian", "Final Legend"
];

const difficultyNames = {
    easy: "EASY CHALLENGE",
    moderate: "MODERATE CHALLENGE",
    hard: "HARD CHALLENGE"
};

/* =====================================
   SCREEN CONTROL
===================================== */

function showScreen(screenId) {
    screens.forEach(id => {
        $(id).classList.add("hidden");
    });

    $(screenId).classList.remove("hidden");
    window.scrollTo(0, 0);
}

function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function formatTime(value) {
    const min = Math.floor(value / 60);
    const sec = value % 60;

    return String(min).padStart(2, "0") + ":" +
           String(sec).padStart(2, "0");
}

/* =====================================
   START AND HOME BUTTONS
===================================== */

$("startBtn").addEventListener("click", () => {
    renderLevels();
    showScreen("levelScreen");
});

$("homeBtn").addEventListener("click", () => {
    showScreen("welcomeScreen");
});

$("homeGameBtn").addEventListener("click", () => {
    stopTimer();
    showScreen("welcomeScreen");
});

$("allLevelsBtn").addEventListener("click", () => {
    stopTimer();
    renderLevels();
    showScreen("levelScreen");
});

$("allLevelsBtnWin").addEventListener("click", () => {
    renderLevels();
    showScreen("levelScreen");
});

/* =====================================
   LEVEL SELECTION
===================================== */

function renderLevels() {
    const groups = {
        easy: $("easyLevels"),
        moderate: $("moderateLevels"),
        hard: $("hardLevels")
    };

    groups.easy.innerHTML = "";
    groups.moderate.innerHTML = "";
    groups.hard.innerHTML = "";

    for (let level = 1; level <= 15; level++) {
        let group;

        if (level <= 5) {
            group = groups.easy;
        } else if (level <= 10) {
            group = groups.moderate;
        } else {
            group = groups.hard;
        }

        const isLocked = level > unlockedLevel;
        const isCompleted = completedLevels.includes(level);

        const card = document.createElement("button");

        card.className = `level-card image-level-${level}`;

        if (isCompleted) {
            card.classList.add("completed");
        }

        card.disabled = isLocked;

        card.innerHTML = `
            <div class="level-thumbnail">
                <span class="level-number">${level}</span>
            </div>
            <div class="level-info">
                <strong>LEVEL ${level}</strong>
                <small>${levelNames[level - 1]}</small>
                <small>${isLocked ? "LOCKED" :
                    isCompleted ? "✓ COMPLETED" : "PLAY NOW"}</small>
            </div>
        `;

        if (!isLocked) {
            card.addEventListener("click", () => {
                startLevel(level);
            });
        }

        group.appendChild(card);
    }

    updateProgress();
}

function updateProgress() {
    const count = completedLevels.length;

    $("progressText").textContent =
        `${count} / 15 LEVELS COMPLETED`;

    $("progressBar").style.width =
        (count / 15 * 100) + "%";
}

/* =====================================
   START LEVEL
===================================== */

function startLevel(level) {
    currentLevel = level;

    if (level <= 5) {
        gridSize = 3;
        $("gameDifficulty").textContent = difficultyNames.easy;
    } else if (level <= 10) {
        gridSize = 4;
        $("gameDifficulty").textContent = difficultyNames.moderate;
    } else {
        gridSize = 5;
        $("gameDifficulty").textContent = difficultyNames.hard;
    }

    stopTimer();

    moves = 0;
    seconds = 0;
    gameStarted = true;

    $("gameTitle").textContent = levelNames[level - 1];
    $("levelNumber").textContent = `${level} / 15`;
    $("moves").textContent = "0";
    $("timer").textContent = "00:00";
    $("gameMessage").textContent =
        "Tap a tile next to the empty space to move it.";

    const board = $("puzzleBoard");

    board.className = `puzzle-board image-level-${level}`;
    board.style.gridTemplateColumns =
        `repeat(${gridSize}, minmax(0, 1fr))`;
    board.style.gridTemplateRows =
        `repeat(${gridSize}, minmax(0, 1fr))`;

    const total = gridSize * gridSize;

    tiles = [];

    for (let i = 1; i < total; i++) {
        tiles.push(i);
    }

    tiles.push(0);

    shufflePuzzle();
    renderPuzzle();

    showScreen("gameScreen");
    startTimer();
}

/* =====================================
   SHUFFLE - LEGAL MOVES ONLY
   IS SE TILES HAMESHA SOLVABLE RAHENGE
===================================== */

function getNeighbors(index) {
    const neighbors = [];

    const row = Math.floor(index / gridSize);
    const col = index % gridSize;

    if (row > 0) neighbors.push(index - gridSize);
    if (row < gridSize - 1) neighbors.push(index + gridSize);
    if (col > 0) neighbors.push(index - 1);
    if (col < gridSize - 1) neighbors.push(index + 1);

    return neighbors;
}

function shufflePuzzle() {
    const total = gridSize * gridSize;
    let empty = total - 1;
    let previous = -1;

    const shuffleMoves = gridSize === 3 ? 100 :
                         gridSize === 4 ? 180 : 280;

    for (let i = 0; i < shuffleMoves; i++) {
        let options = getNeighbors(empty);

        options = options.filter(position =>
            position !== previous
        );

        if (options.length === 0) {
            options = getNeighbors(empty);
        }

        const chosen =
            options[Math.floor(Math.random() * options.length)];

        [tiles[empty], tiles[chosen]] =
            [tiles[chosen], tiles[empty]];

        previous = empty;
        empty = chosen;
    }

    moves = 0;
    $("moves").textContent = "0";
    $("gameMessage").textContent =
        "Puzzle shuffled! Start solving.";
}

/* =====================================
   DISPLAY PUZZLE TILES
===================================== */

function renderPuzzle() {
    const board = $("puzzleBoard");

    board.innerHTML = "";

    const total = gridSize * gridSize;

    tiles.forEach((tile, position) => {
        const button = document.createElement("button");

        button.className = "puzzle-tile";

        if (tile === 0) {
            button.classList.add("empty");
            button.setAttribute("aria-label", "Empty space");
        } else {
            const originalIndex = tile - 1;

            const row = Math.floor(originalIndex / gridSize);
            const col = originalIndex % gridSize;

            const x = gridSize === 1 ? 0 :
                (col / (gridSize - 1)) * 100;

            const y = gridSize === 1 ? 0 :
                (row / (gridSize - 1)) * 100;

            button.style.backgroundSize =
                `${gridSize * 100}% ${gridSize * 100}%`;

            button.style.backgroundPosition =
                `${x}% ${y}%`;

            button.setAttribute("aria-label", `Tile ${tile}`);

            button.addEventListener("click", () => {
                moveTile(position);
            });
        }

        board.appendChild(button);
    });
}

/* =====================================
   MOVE TILES
===================================== */

function moveTile(position) {
    if (!gameStarted) return;

    const emptyPosition = tiles.indexOf(0);
    const neighbors = getNeighbors(emptyPosition);

    if (!neighbors.includes(position)) {
        return;
    }

    [tiles[position], tiles[emptyPosition]] =
        [tiles[emptyPosition], tiles[position]];

    moves++;

    $("moves").textContent = moves;

    renderPuzzle();

    if (isSolved()) {
        finishLevel();
    }
}

function isSolved() {
    const total = gridSize * gridSize;

    for (let i = 0; i < total - 1; i++) {
        if (tiles[i] !== i + 1) {
            return false;
        }
    }

    return tiles[total - 1] === 0;
}

/* =====================================
   TIMER
===================================== */

function startTimer() {
    stopTimer();

    timerInterval = setInterval(() => {
        seconds++;
        $("timer").textContent = formatTime(seconds);
    }, 1000);
}

/* =====================================
   FINISH LEVEL
===================================== */

function finishLevel() {
    gameStarted = false;
    stopTimer();

    if (!completedLevels.includes(currentLevel)) {
        completedLevels.push(currentLevel);
    }

    if (currentLevel < 15) {
        unlockedLevel = Math.max(
            unlockedLevel,
            currentLevel + 1
        );
    }

    localStorage.setItem(
        "puzzleUnlocked",
        unlockedLevel
    );

    localStorage.setItem(
        "puzzleCompleted",
        JSON.stringify(completedLevels)
    );

    $("finalTime").textContent = formatTime(seconds);
    $("finalMoves").textContent = moves;

    if (currentLevel === 15) {
        showScreen("finalScreen");
    } else {
        $("winTitle").textContent = "LEVEL COMPLETE!";
        $("winMessage").textContent =
            `${levelNames[currentLevel - 1]} conquered!`;

        showScreen("winScreen");
    }
}

/* =====================================
   NEXT LEVEL
===================================== */

$("nextLevelBtn").addEventListener("click", () => {
    if (currentLevel < 15) {
        startLevel(currentLevel + 1);
    }
});

/* =====================================
   RESTART AND SHUFFLE
===================================== */

$("restartBtn").addEventListener("click", () => {
    startLevel(currentLevel);
});

$("shuffleBtn").addEventListener("click", () => {
    if (!gameStarted) return;

    shufflePuzzle();
    renderPuzzle();

    seconds = 0;
    $("timer").textContent = "00:00";
    startTimer();
});

/* =====================================
   FINAL SCREEN BUTTONS
===================================== */

$("finishBtn").addEventListener("click", () => {
    completedLevels = [];
    unlockedLevel = 1;

    localStorage.removeItem("puzzleCompleted");
    localStorage.removeItem("puzzleUnlocked");

    renderLevels();
    showScreen("levelScreen");
});

$("finalHomeBtn").addEventListener("click", () => {
    showScreen("welcomeScreen");
});

/* =====================================
   INITIAL GAME SETUP
===================================== */

renderLevels();
showScreen("welcomeScreen");
