/**
 * Neon Omok Arena - Game Logic & AI Algorithm
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. DOM Elements
    const introScreen = document.getElementById('intro-screen');
    const gameScreen = document.getElementById('game-screen');
    const resultScreen = document.getElementById('result-screen');
    
    const startBtn = document.getElementById('start-btn');
    const resignBtn = document.getElementById('resign-btn');
    const resetBtn = document.getElementById('reset-btn');
    const restartBtn = document.getElementById('restart-btn');
    const homeBtn = document.getElementById('home-btn');
    
    const board = document.getElementById('board');
    const turnCountEl = document.getElementById('turn-count');
    const gameTimerEl = document.getElementById('game-timer');
    
    const indicatorUser = document.getElementById('indicator-user');
    const indicatorCpu = document.getElementById('indicator-cpu');
    
    const resultIconBox = document.getElementById('result-icon-box');
    const resultIcon = document.getElementById('result-icon');
    const resultTitle = document.getElementById('result-title');
    const resultMessage = document.getElementById('result-message');
    const resTimeEl = document.getElementById('res-time');
    const resTurnsEl = document.getElementById('res-turns');
    const resStoneTypeEl = document.getElementById('res-stone-type');

    // 2. Game Constants & States
    const BOARD_SIZE = 10;
    const PLAYER_USER = 1; // 흑돌 (Black)
    const PLAYER_CPU = 2;  // 백돌 (White)
    const EMPTY = 0;

    let boardState = [];
    let currentPlayer = PLAYER_USER;
    let turnCount = 1;
    let isGameOver = false;
    let isCpuThinking = false;
    
    // Timer Variables
    let timerInterval = null;
    let secondsElapsed = 0;

    // SVG Layer for winning line
    let winningLineSvg = null;

    // Star points for 10x10 board (0-indexed: (2,2), (2,7), (7,2), (7,7))
    const starPoints = [
        { r: 2, c: 2 },
        { r: 2, c: 7 },
        { r: 7, c: 2 },
        { r: 7, c: 7 }
    ];

    // 3. Screen Navigation
    function showScreen(screen) {
        introScreen.classList.remove('active');
        gameScreen.classList.remove('active');
        resultScreen.classList.remove('active');
        screen.classList.add('active');
    }

    // 4. Initialize Game Board Markup
    function createBoard() {
        board.innerHTML = '';
        
        // Remove existing SVG winning line
        if (winningLineSvg) {
            winningLineSvg.remove();
            winningLineSvg = null;
        }

        // Generate Grid Cells
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                const cell = document.createElement('div');
                cell.classList.add('board-cell');
                cell.dataset.row = r;
                cell.dataset.col = c;
                
                // Add star points
                const isStar = starPoints.some(p => p.r === r && p.c === c);
                if (isStar) {
                    const starDot = document.createElement('span');
                    starDot.classList.add('star-dot');
                    cell.appendChild(starDot);
                }

                // Add ghost stone for previewing hover
                const preview = document.createElement('div');
                preview.classList.add('stone-preview');
                cell.appendChild(preview);

                // Add Click Event Listener
                cell.addEventListener('click', () => handleCellClick(r, c));
                board.appendChild(cell);
            }
        }
        
        // Append SVG Overlay for winning line animation
        winningLineSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        winningLineSvg.setAttribute('id', 'winning-line-svg');
        board.appendChild(winningLineSvg);
    }

    // 5. Game Control Functions
    function startNewGame() {
        // Reset states
        boardState = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY));
        currentPlayer = PLAYER_USER;
        turnCount = 1;
        isGameOver = false;
        isCpuThinking = false;
        secondsElapsed = 0;
        
        // Reset DOM elements
        turnCountEl.textContent = '1';
        gameTimerEl.textContent = '00:00';
        updateTurnIndicators();
        
        // Create Visual Board
        createBoard();
        
        // Start Timer
        clearInterval(timerInterval);
        timerInterval = setInterval(updateTimer, 1000);
        
        showScreen(gameScreen);
    }

    function updateTimer() {
        secondsElapsed++;
        const mins = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
        const secs = (secondsElapsed % 60).toString().padStart(2, '0');
        gameTimerEl.textContent = `${mins}:${secs}`;
    }

    function updateTurnIndicators() {
        if (currentPlayer === PLAYER_USER) {
            indicatorUser.classList.add('active');
            indicatorCpu.classList.remove('active');
        } else {
            indicatorUser.classList.remove('active');
            indicatorCpu.classList.add('active');
        }
    }

    // 6. Handle Clicks and Turn Processing
    function handleCellClick(r, c) {
        // Block interaction if game is over, CPU is thinking, or cell is occupied
        if (isGameOver || isCpuThinking || boardState[r][c] !== EMPTY) return;
        
        if (currentPlayer === PLAYER_USER) {
            placeStone(r, c, PLAYER_USER);
            
            // Check victory condition for user
            const winSequence = checkWin(r, c, PLAYER_USER);
            if (winSequence) {
                endGame(PLAYER_USER, winSequence);
                return;
            }

            if (checkDraw()) {
                endGame(null);
                return;
            }
            
            // Switch to CPU
            currentPlayer = PLAYER_CPU;
            updateTurnIndicators();
            
            // CPU AI Execution (with delay for natural interaction feeling)
            isCpuThinking = true;
            setTimeout(executeCpuTurn, 600);
        }
    }

    function placeStone(r, c, player) {
        boardState[r][c] = player;
        
        // Visual updates
        const cell = board.querySelector(`[data-row="${r}"][data-col="${c}"]`);
        cell.classList.add('has-stone');
        
        // Clear hover previews inside the cell
        const preview = cell.querySelector('.stone-preview');
        if (preview) preview.remove();
        
        // Add stone element
        const stone = document.createElement('div');
        stone.classList.add('stone-element');
        stone.classList.add(player === PLAYER_USER ? 'black' : 'white');
        cell.appendChild(stone);

        // Preview styling adjust (for adjacent previews)
        updateAllPreviews();
    }

    function updateAllPreviews() {
        const nextPlayerClass = (currentPlayer === PLAYER_USER) ? 'black' : 'white';
        const cells = board.querySelectorAll('.board-cell:not(.has-stone)');
        cells.forEach(cell => {
            const preview = cell.querySelector('.stone-preview');
            if (preview) {
                preview.className = `stone-preview ${nextPlayerClass}`;
            }
        });
    }

    // Dynamic hover styling refresh after placing stone
    function updateCurrentPreviewForTurn() {
        const nextPlayerClass = (currentPlayer === PLAYER_USER) ? 'black' : 'white';
        const cells = board.querySelectorAll('.board-cell');
        cells.forEach(cell => {
            const preview = cell.querySelector('.stone-preview');
            if (preview) {
                preview.className = `stone-preview ${nextPlayerClass}`;
            }
        });
    }

    // 7. Win Condition Logic (가로, 세로, 대각선 5개 연속)
    function checkWin(r, c, player) {
        const directions = [
            { dy: 0, dx: 1 },  // 가로 (Horizontal)
            { dy: 1, dx: 0 },  // 세로 (Vertical)
            { dy: 1, dx: 1 },  // 우하향 대각선 (Diagonal Down-Right)
            { dy: 1, dx: -1 }  // 우상향 대각선 (Diagonal Down-Left)
        ];

        for (let i = 0; i < directions.length; i++) {
            const { dy, dx } = directions[i];
            let sequence = [{ r, c }];

            // Positive direction search
            let step = 1;
            while (true) {
                const nr = r + dy * step;
                const nc = c + dx * step;
                if (isValidCoord(nr, nc) && boardState[nr][nc] === player) {
                    sequence.push({ r: nr, c: nc });
                    step++;
                } else {
                    break;
                }
            }

            // Negative direction search
            step = 1;
            while (true) {
                const nr = r - dy * step;
                const nc = c - dx * step;
                if (isValidCoord(nr, nc) && boardState[nr][nc] === player) {
                    sequence.push({ r: nr, c: nc });
                    step++;
                } else {
                    break;
                }
            }

            // 오목 완성 조건: 정확히 5개 이상 연속되었을 때 (일반적으로 5개 이상이면 승리 처리)
            if (sequence.length >= 5) {
                return sequence; // 승리한 돌들의 좌표 배열 반환
            }
        }
        return null;
    }

    function isValidCoord(r, c) {
        return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
    }

    function checkDraw() {
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (boardState[r][c] === EMPTY) return false;
            }
        }
        return true;
    }

    // 8. End Game and Render Results
    function endGame(winner, winSequence = null) {
        isGameOver = true;
        clearInterval(timerInterval);
        
        if (winner && winSequence) {
            // Highlight winning stones
            winSequence.forEach(pos => {
                const cell = board.querySelector(`[data-row="${pos.r}"][data-col="${pos.c}"]`);
                const stone = cell.querySelector('.stone-element');
                if (stone) stone.classList.add('winning');
            });

            // Draw SVG connection line
            drawWinningLine(winSequence, winner);
        }

        // Wait a short bit before transitioning to Result Screen so players can see the winning line
        setTimeout(() => {
            renderResultScreen(winner);
        }, 1200);
    }

    function drawWinningLine(winSequence, winner) {
        if (!winningLineSvg || winSequence.length < 5) return;

        // Sort sequence to find endpoints (depending on direction, coordinates will sort naturally)
        winSequence.sort((a, b) => (a.r === b.r) ? a.c - b.c : a.r - b.r);
        const start = winSequence[0];
        const end = winSequence[winSequence.length - 1];

        // Retrieve pixel coordinates of cell centers
        const startCell = board.querySelector(`[data-row="${start.r}"][data-col="${start.c}"]`);
        const endCell = board.querySelector(`[data-row="${end.r}"][data-col="${end.c}"]`);
        
        const boardRect = board.getBoundingClientRect();
        const startRect = startCell.getBoundingClientRect();
        const endRect = endCell.getBoundingClientRect();

        const x1 = (startRect.left + startRect.width / 2) - boardRect.left;
        const y1 = (startRect.top + startRect.height / 2) - boardRect.top;
        const x2 = (endRect.left + endRect.width / 2) - boardRect.left;
        const y2 = (endRect.top + endRect.height / 2) - boardRect.top;

        // Create line element
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        
        const cssClass = winner === PLAYER_CPU ? 'win-path cpu-win' : 'win-path';
        line.setAttribute('class', cssClass);
        
        // Calculate length for dash effect
        const length = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        line.style.strokeDasharray = length;
        line.style.strokeDashoffset = length;
        
        winningLineSvg.appendChild(line);
    }

    function renderResultScreen(winner) {
        // Setup stats text
        const mins = Math.floor(secondsElapsed / 60).toString().padStart(2, '0');
        const secs = (secondsElapsed % 60).toString().padStart(2, '0');
        resTimeEl.textContent = `${mins}:${secs}`;
        resTurnsEl.textContent = `${turnCount} 턴`;

        if (winner === PLAYER_USER) {
            // User Win Setup
            resultIconBox.innerHTML = '<i class="fa-solid fa-trophy result-icon trophy-glow"></i>';
            resultTitle.textContent = 'YOU WIN!';
            resultTitle.className = 'result-title win';
            resultMessage.textContent = '훌륭합니다! 스마트 인공지능을 격파하셨습니다.';
            resStoneTypeEl.textContent = '흑돌 (Player)';
        } else if (winner === PLAYER_CPU) {
            // CPU Win Setup
            resultIconBox.innerHTML = '<i class="fa-solid fa-robot result-icon robot-glow"></i>';
            resultTitle.textContent = 'GAME OVER';
            resultTitle.className = 'result-title lose';
            resultMessage.textContent = 'AI 컴퓨터가 오목을 먼저 완성했습니다. 다시 대결해 보세요!';
            resStoneTypeEl.textContent = '백돌 (CPU)';
        } else {
            // Draw
            resultIconBox.innerHTML = '<i class="fa-solid fa-handshake result-icon text-gray"></i>';
            resultTitle.textContent = '무승부 (DRAW)';
            resultTitle.className = 'result-title';
            resultMessage.textContent = '보드판이 꽉 찼습니다! 팽팽한 승부였습니다.';
            resStoneTypeEl.textContent = '없음';
        }

        showScreen(resultScreen);
    }

    // 9. CPU AI Logic (Heuristic Score Based Evaluation)
    function executeCpuTurn() {
        if (isGameOver) return;

        let bestMove = selectBestMove();
        
        if (bestMove) {
            placeStone(bestMove.r, bestMove.c, PLAYER_CPU);
            
            // Check victory condition for CPU
            const winSequence = checkWin(bestMove.r, bestMove.c, PLAYER_CPU);
            if (winSequence) {
                endGame(PLAYER_CPU, winSequence);
                return;
            }

            if (checkDraw()) {
                endGame(null);
                return;
            }
            
            // Switch back to User
            currentPlayer = PLAYER_USER;
            turnCount++;
            turnCountEl.textContent = turnCount;
            updateTurnIndicators();
            updateCurrentPreviewForTurn();
        }
        
        isCpuThinking = false;
    }

    /**
     * AI Decision Core
     * 격자의 모든 빈칸에 점수를 평가하여 가장 최적의 위치 반환
     */
    function selectBestMove() {
        let bestScore = -1;
        let candidateMoves = [];

        // 1. Evaluate every single empty cell
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (boardState[r][c] !== EMPTY) continue;

                // Evaluate score if CPU places a stone here (Attack)
                const attackScore = evaluateCellForPlayer(r, c, PLAYER_CPU);
                
                // Evaluate score if PLAYER places a stone here (Defense)
                const defenseScore = evaluateCellForPlayer(r, c, PLAYER_USER);

                // AI 가중치 공식: 공격 점수를 방어 점수보다 아주 약간 우선시하거나, 위급도에 맞춰 선택
                // 5개 완성(오목) 자리는 두 플레이어 모두에게 최우선이어야 함.
                let totalScore = 0;

                // 즉시 승리할 수 있는 위치가 있다면 최고 가중치 부여
                if (attackScore >= 50000) {
                    totalScore = attackScore * 2; // AI 자신의 승리를 최우선
                } else if (defenseScore >= 50000) {
                    totalScore = defenseScore * 1.5; // 상대 승리 차단이 차선
                } else {
                    // 일반적인 가중치 합산
                    // 10x10 맵이므로 중앙 지향적인 가산점을 줌으로써 중심부 빌드업을 유도
                    const centerBonus = (5 - Math.abs(4.5 - r)) + (5 - Math.abs(4.5 - c));
                    totalScore = (attackScore * 1.1) + defenseScore + centerBonus;
                }

                if (totalScore > bestScore) {
                    bestScore = totalScore;
                    candidateMoves = [{ r, c }];
                } else if (totalScore === bestScore) {
                    candidateMoves.push({ r, c });
                }
            }
        }

        // 만약 후보지가 많다면 랜덤하게 하나 선택해서 기보의 단조로움을 피함
        if (candidateMoves.length > 0) {
            const randomIndex = Math.floor(Math.random() * candidateMoves.length);
            return candidateMoves[randomIndex];
        }

        return null;
    }

    /**
     * 특정 빈칸 (r, c)에 특정 플레이어가 돌을 놓았을 때 4방향 가치 합산 평가
     */
    function evaluateCellForPlayer(r, c, player) {
        const directions = [
            { dy: 0, dx: 1 },  // 가로
            { dy: 1, dx: 0 },  // 세로
            { dy: 1, dx: 1 },  // 우하향 대각선
            { dy: 1, dx: -1 }  // 우상향 대각선
        ];

        let totalScore = 0;

        for (let i = 0; i < directions.length; i++) {
            const { dy, dx } = directions[i];
            
            // (r,c)에 돌을 놓았다고 가정하고 이 방향의 라인을 분석
            totalScore += getLineShapeScore(r, c, player, dy, dx);
        }

        return totalScore;
    }

    /**
     * 임의의 방향에 대하여 (r,c) 중심으로 형성되는 돌 배치 스코어 매기기
     */
    function getLineShapeScore(r, c, player, dy, dx) {
        let count = 1; // 착수했다고 가정하므로 1개로 시작
        let openEnds = 0; // 양방향으로 뚫린 공간 개수 (0, 1, 2)

        // Positive direction 탐색
        let step = 1;
        let rPos = r + dy * step;
        let cPos = c + dx * step;
        while (isValidCoord(rPos, cPos) && boardState[rPos][cPos] === player) {
            count++;
            step++;
            rPos = r + dy * step;
            cPos = c + dx * step;
        }
        // 끝이 뚫려있는가?
        if (isValidCoord(rPos, cPos) && boardState[rPos][cPos] === EMPTY) {
            openEnds++;
        }

        // Negative direction 탐색
        step = 1;
        let rNeg = r - dy * step;
        let cNeg = c - dx * step;
        while (isValidCoord(rNeg, cNeg) && boardState[rNeg][cNeg] === player) {
            count++;
            step++;
            rNeg = r - dy * step;
            cNeg = c - dx * step;
        }
        // 끝이 뚫려있는가?
        if (isValidCoord(rNeg, cNeg) && boardState[rNeg][cNeg] === EMPTY) {
            openEnds++;
        }

        // 오목 스코어 시스템
        if (count >= 5) {
            return 100000; // 승리 (5개 완성)
        }
        
        if (count === 4) {
            if (openEnds === 2) return 50000; // 열린 4 (매우 강력)
            if (openEnds === 1) return 10000; // 닫힌 4 (방어/공격 기회)
        }
        
        if (count === 3) {
            if (openEnds === 2) return 7000;  // 열린 3 (매우 강력)
            if (openEnds === 1) return 1000;  // 닫힌 3
        }
        
        if (count === 2) {
            if (openEnds === 2) return 600;   // 열린 2
            if (openEnds === 1) return 100;   // 닫힌 2
        }

        if (count === 1) {
            if (openEnds === 2) return 10;
        }

        return 0;
    }

    // 10. Event Listeners Connection
    startBtn.addEventListener('click', startNewGame);
    restartBtn.addEventListener('click', startNewGame);
    
    resignBtn.addEventListener('click', () => {
        if (confirm('기권하시겠습니까? CPU의 승리로 게임이 종료됩니다.')) {
            endGame(PLAYER_CPU);
        }
    });

    resetBtn.addEventListener('click', () => {
        if (confirm('게임을 처음부터 다시 시작하시겠습니까? 현재 진행 상황은 사라집니다.')) {
            startNewGame();
        }
    });

    homeBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        showScreen(introScreen);
    });

    // Make sure SVG scaling matches viewport changes
    window.addEventListener('resize', () => {
        // Redraw SVG if game is over and win line exists, to prevent coordinate mismatch on resize
        if (isGameOver && winningLineSvg) {
            // Find current winning stones
            const winningStones = [];
            for (let r = 0; r < BOARD_SIZE; r++) {
                for (let c = 0; c < BOARD_SIZE; c++) {
                    const cell = board.querySelector(`[data-row="${r}"][data-col="${c}"]`);
                    if (cell && cell.querySelector('.stone-element.winning')) {
                        winningStones.push({ r, c });
                    }
                }
            }
            
            // Clear current SVG child nodes
            winningLineSvg.innerHTML = '';
            
            // Re-render line if winning sequence exists
            if (winningStones.length >= 5) {
                // Determine who won to set color
                const firstStone = boardState[winningStones[0].r][winningStones[0].c];
                drawWinningLine(winningStones, firstStone);
            }
        }
    });
});
