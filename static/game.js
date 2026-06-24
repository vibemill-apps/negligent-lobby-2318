const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const scoreDisplay = document.getElementById('score-display');
const timerDisplay = document.getElementById('timer-display');
const streakDisplay = document.getElementById('streak-display');
const leftBtn = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');
const overlay = document.getElementById('gameover-overlay');
const finalScoreText = document.getElementById('final-score-text');
const finalStreakText = document.getElementById('final-streak-text');
const playerNameInput = document.getElementById('player-name');
const submitScoreBtn = document.getElementById('submit-score-btn');
const restartBtn = document.getElementById('restart-btn');
const lbTableBody = document.querySelector('#lb-table tbody');

// Game state
let state = {
    score: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: 2.0,
    direction: '', // 'left' or 'right'
    isOver: false,
    round: 0,
    animationId: null,
    arrowY: 0,
    arrowDirection: 1,
};

function randomDirection() {
    return Math.random() < 0.5 ? 'left' : 'right';
}

function resetRound() {
    state.direction = randomDirection();
    state.timeLeft = Math.max(0.8, 2.0 - state.round * 0.05);
    state.round++;
    state.arrowY = 0;
    state.arrowDirection = 1;
}

function startGame() {
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.isOver = false;
    state.round = 0;
    overlay.classList.add('hidden');
    resetRound();
    updateHUD();
    if (state.animationId) {
        cancelAnimationFrame(state.animationId);
    }
    gameLoop();
}

function gameOver() {
    state.isOver = true;
    if (state.animationId) {
        cancelAnimationFrame(state.animationId);
        state.animationId = null;
    }
    finalScoreText.textContent = 'Score: ' + state.score;
    finalStreakText.textContent = 'Best Streak: ' + state.bestStreak;
    overlay.classList.remove('hidden');
    playerNameInput.value = '';
    playerNameInput.focus();
}

function handlePrediction(prediction) {
    if (state.isOver) return;
    if (prediction === state.direction) {
        let bonus = Math.floor(state.timeLeft * 10);
        state.score += 10 + bonus;
        state.streak++;
        if (state.streak > state.bestStreak) {
            state.bestStreak = state.streak;
        }
        updateHUD();
        resetRound();
    } else {
        gameOver();
    }
}

function updateHUD() {
    scoreDisplay.textContent = 'Score: ' + state.score;
    timerDisplay.textContent = 'Time: ' + state.timeLeft.toFixed(1);
    streakDisplay.textContent = 'Streak: ' + state.streak;
}

function drawArrow() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const size = 80;

    // Draw pulsing arrow
    const pulse = Math.sin(Date.now() / 300) * 5;
    state.arrowY += state.arrowDirection * 0.5;
    if (Math.abs(state.arrowY) > 3) state.arrowDirection *= -1;

    ctx.save();
    ctx.translate(cx, cy + state.arrowY);

    ctx.font = 'bold 100px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ffcc00';
    ctx.shadowBlur = 15;

    if (state.direction === 'left') {
        ctx.fillStyle = '#ff6666';
        ctx.fillText('\u25C0', 0, 0);
    } else {
        ctx.fillStyle = '#66ff66';
        ctx.fillText('\u25B6', 0, 0);
    }
    ctx.restore();

    // Timer bar at bottom
    const barWidth = (state.timeLeft / 2.0) * canvas.width;
    ctx.fillStyle = state.timeLeft < 0.5 ? '#ff3333' : '#33ff33';
    ctx.fillRect(0, canvas.height - 10, barWidth, 10);
}

function gameLoop() {
    if (state.isOver) return;

    // Update timer
    state.timeLeft -= 1/60;
    if (state.timeLeft <= 0) {
        gameOver();
        return;
    }
    updateHUD();
    drawArrow();
    state.animationId = requestAnimationFrame(gameLoop);
}

// Event listeners
document.addEventListener('keydown', function(e) {
    if (state.isOver) {
        if (e.key === 'Enter' && !overlay.classList.contains('hidden')) {
            if (playerNameInput.value.trim()) {
                submitScore();
            }
        }
        if (e.key === 'r' || e.key === 'R') {
            startGame();
        }
        return;
    }
    if (e.key === 'ArrowLeft') {
        handlePrediction('left');
    } else if (e.key === 'ArrowRight') {
        handlePrediction('right');
    }
});

leftBtn.addEventListener('click', function() {
    handlePrediction('left');
});
rightBtn.addEventListener('click', function() {
    handlePrediction('right');
});

restartBtn.addEventListener('click', startGame);

submitScoreBtn.addEventListener('click', submitScore);

function submitScore() {
    let name = playerNameInput.value.trim();
    if (name === '') {
        name = '???';
    }
    fetch('/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, score: state.score })
    })
    .then(r => r.json())
    .then(data => {
        if (data.success) {
            refreshLeaderboard();
        }
    })
    .catch(() => {});
}

function refreshLeaderboard() {
    fetch('/highscores')
    .then(r => r.json())
    .then(scores => {
        lbTableBody.innerHTML = '';
        scores.forEach((entry, idx) => {
            let tr = document.createElement('tr');
            tr.innerHTML = '<td>' + (idx+1) + '</td><td>' + entry.name + '</td><td>' + entry.score + '</td>';
            lbTableBody.appendChild(tr);
        });
    })
    .catch(() => {});
}

// Start automatically
startGame();
