document.addEventListener('DOMContentLoaded', () => {
    // Authentication Check
    const loggedInUser = sessionStorage.getItem('loggedInUser');
    if (!loggedInUser) {
        window.location.href = 'login.html';
        return;
    } else {
        document.getElementById('welcome-message').textContent = `Welcome, ${loggedInUser}!`;
    }

    const logoutBtn = document.getElementById('logout-btn');
    logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem('loggedInUser');
        window.location.href = 'login.html';
    });

    // Game Elements
    const gameBoard = document.getElementById('game-board');
    const restartBtn = document.getElementById('restart-btn');
    const levelEl = document.getElementById('level');
    const timeEl = document.getElementById('time');
    const scoreEl = document.getElementById('score');
    const hintBtn = document.getElementById('hint-btn');
    const hintCountEl = document.getElementById('hint-count');
    const leaderboardBtn = document.getElementById('leaderboard-btn');
    const leaderboardModal = document.getElementById('leaderboard-modal');
    const leaderboardList = document.getElementById('leaderboard-list');
    const clearLeaderboardBtn = document.getElementById('clear-leaderboard-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');

    // Score Card Elements
    const scoreCardModal = document.getElementById('score-card-modal');
    const finalScoreEl = document.getElementById('final-score');
    const finalTimeEl = document.getElementById('final-time');
    const finalLevelEl = document.getElementById('final-level');
    const playAgainBtn = document.getElementById('play-again-btn');
    const viewLeaderboardFromScorecardBtn = document.getElementById('view-leaderboard-from-scorecard-btn');


    // Game State
    let cardImages = [];
    let flippedCards = [];
    let matchedPairs = 0;
    let level = 1;
    let score = 0;
    let time = 0;
    let timerInterval = null;
    let hintsRemaining = 3;
    const MAX_LEVELS = 3; // Define maximum number of levels

    function createCard(imageSrc) {
        const card = document.createElement('div');
        card.classList.add('card');
        card.dataset.value = imageSrc;

        const cardInner = document.createElement('div');
        cardInner.classList.add('card-inner');

        const cardFront = document.createElement('div');
        cardFront.classList.add('card-front');

        const cardBack = document.createElement('div');
        cardBack.classList.add('card-back');
        const img = document.createElement('img');
        img.src = imageSrc;
        cardBack.appendChild(img);


        cardInner.appendChild(cardFront);
        cardInner.appendChild(cardBack);
        card.appendChild(cardInner);

        card.addEventListener('click', () => {
            if (flippedCards.length < 2 && !card.classList.contains('flipped') && !card.classList.contains('matched')) {
                flipCard(card);
            }
        });

        return card;
    }

    function flipCard(card) {
        card.classList.add('flipped');
        flippedCards.push(card);

        if (flippedCards.length === 2) {
            checkForMatch();
        }
    }

    function checkForMatch() {
        const [card1, card2] = flippedCards;
        const value1 = card1.dataset.value;
        const value2 = card2.dataset.value;

        if (value1 === value2) {
            card1.classList.add('matched');
            card2.classList.add('matched');
            matchedPairs++;
            score += 10;
            updateScore();
            
            if (matchedPairs === cardImages.length) {
                stopTimer();
                // Save score to leaderboard before checking for game over
                saveLeaderboard(loggedInUser, score);

                setTimeout(() => {
                    if (level < MAX_LEVELS) {
                        alert(`Level ${level} complete! Final Score: ${score}`);
                        level++;
                        startGame();
                    } else {
                        // Game Over! Show score card.
                        showScoreCard();
                    }
                }, 1000);
            }
        } else {
            score = Math.max(0, score - 2);
            updateScore();
            setTimeout(() => {
                card1.classList.remove('flipped');
                card2.classList.remove('flipped');
            }, 1200);
        }

        flippedCards = [];
    }
    
    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    async function startGame() {
        // Hide any modals if they were open
        leaderboardModal.style.display = 'none';
        scoreCardModal.style.display = 'none';

        stopTimer();
        gameBoard.innerHTML = '<h2>Loading images...</h2>';
        flippedCards = [];
        matchedPairs = 0;
        time = 0;
        
        levelEl.textContent = level;
        updateScore();
        timeEl.textContent = time;

        // Reset hints for new game/level
        hintsRemaining = 3;
        updateHintCount();
        hintBtn.disabled = false;


        try {
            const response = await fetch(`https://picsum.photos/v2/list?page=${level}&limit=8`);
            const images = await response.json();
            cardImages = images.map(image => image.download_url);

            gameBoard.innerHTML = '';
            const cardDeck = shuffle([...cardImages, ...cardImages]);

            for (const value of cardDeck) {
                const card = createCard(value);
                gameBoard.appendChild(card);
            }
            
            startTimer();
        } catch (error) {
            gameBoard.innerHTML = '<h2>Failed to load images. Please try again.</h2>';
            console.error('Failed to fetch images:', error);
        }
    }

    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            time++;
            timeEl.textContent = time;
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    function updateScore() {
        scoreEl.textContent = score;
    }

    function updateHintCount() {
        hintCountEl.textContent = hintsRemaining;
        if (hintsRemaining <= 0) {
            hintBtn.disabled = true;
        } else {
            hintBtn.disabled = false;
        }
    }

    hintBtn.addEventListener('click', () => {
        if (hintsRemaining > 0) {
            hintsRemaining--;
            updateHintCount();
            giveHint();
        }
    });

    function giveHint() {
        const unmatchedCards = Array.from(gameBoard.children).filter(card => !card.classList.contains('matched'));
        if (unmatchedCards.length > 0) {
            const randomCardIndex = Math.floor(Math.random() * unmatchedCards.length);
            const cardToHint = unmatchedCards[randomCardIndex];
            const cardToHintValue = cardToHint.dataset.value;

            const partnerCard = unmatchedCards.find(card => card !== cardToHint && card.dataset.value === cardToHintValue);

            if (partnerCard) {
                // Temporarily flip the cards
                cardToHint.classList.add('flipped');
                partnerCard.classList.add('flipped');

                // Flip them back after a delay
                setTimeout(() => {
                    cardToHint.classList.remove('flipped');
                    partnerCard.classList.remove('flipped');
                }, 1500); // Reveal for 1.5 seconds
            }
        }
    }

    // Leaderboard Functions
    function loadLeaderboard() {
        const leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
        return leaderboard;
    }

    function saveLeaderboard(username, newScore) {
        let leaderboard = loadLeaderboard();
        leaderboard.push({ username: username, score: newScore });
        leaderboard.sort((a, b) => b.score - a.score); // Sort by score, highest first
        leaderboard = leaderboard.slice(0, 10); // Keep only top 10
        localStorage.setItem('leaderboard', JSON.stringify(leaderboard));
    }

    function displayLeaderboard() {
        leaderboardList.innerHTML = ''; // Clear current list
        const leaderboard = loadLeaderboard();
        if (leaderboard.length === 0) {
            const li = document.createElement('li');
            li.textContent = 'No scores yet!';
            leaderboardList.appendChild(li);
        } else {
            leaderboard.forEach((entry, index) => {
                const li = document.createElement('li');
                li.innerHTML = `<span>${index + 1}. ${entry.username}</span><span>${entry.score}</span>`;
                leaderboardList.appendChild(li);
            });
        }
        leaderboardModal.style.display = 'flex'; // Show modal
    }

    function clearLeaderboard() {
        localStorage.removeItem('leaderboard');
        displayLeaderboard(); // Refresh display
    }

    // Score Card Function
    function showScoreCard() {
        finalScoreEl.textContent = score;
        finalTimeEl.textContent = time;
        finalLevelEl.textContent = level; // This will be MAX_LEVELS
        scoreCardModal.style.display = 'flex';
    }

    // Leaderboard Event Listeners
    leaderboardBtn.addEventListener('click', displayLeaderboard);
    closeModalBtn.addEventListener('click', () => {
        leaderboardModal.style.display = 'none'; // Hide modal
    });
    clearLeaderboardBtn.addEventListener('click', clearLeaderboard);

    // Score Card Event Listeners
    playAgainBtn.addEventListener('click', () => {
        level = 1;
        score = 0;
        startGame();
    });

    viewLeaderboardFromScorecardBtn.addEventListener('click', () => {
        scoreCardModal.style.display = 'none';
        displayLeaderboard();
    });
    
    restartBtn.addEventListener('click', () => {
        level = 1;
        score = 0;
        startGame();
    });

    // Initial game start
    startGame();
});
