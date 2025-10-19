const gameBoard = document.getElementById('game-board');
const messageDisplay = document.getElementById('message');
const resetButton = document.getElementById('reset-button');

const BOARD_SIZE = 15;
const WIN_COUNT = 5;

let board = [];
let currentPlayer = 'X'; // Pelaaja aloittaa
let gameOver = false;

function initializeGame() {
    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
    gameBoard.innerHTML = '';
    messageDisplay.textContent = `Pelaajan ${currentPlayer} vuoro`;
    gameOver = false;

    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = r;
            cell.dataset.col = c;
            cell.addEventListener('click', handleCellClick);
            gameBoard.appendChild(cell);
        }
    }
}

function handleCellClick(event) {
    if (gameOver) return;

    const row = parseInt(event.target.dataset.row);
    const col = parseInt(event.target.dataset.col);

    if (board[row][col] === null) {
        makeMove(row, col, currentPlayer);
        if (!gameOver) {
            setTimeout(computerMove, 500); // Tietokoneen siirto pienen viiveen jälkeen
        }
    }
}

function makeMove(row, col, player) {
    board[row][col] = player;
    const cell = gameBoard.children[row * BOARD_SIZE + col];
    cell.textContent = player; // <--- TÄMÄ RIVI ON TÄRKEÄ SYMBOLIN NÄYTTÄMISEKSI
    cell.classList.add(player);

    if (checkWin(row, col, player)) {
        messageDisplay.textContent = `Pelaaja ${player} voitti!`;
        gameOver = true;
    } else if (checkDraw()) {
        messageDisplay.textContent = 'Tasapeli!';
        gameOver = true;
    } else {
        currentPlayer = (player === 'X') ? 'O' : 'X';
        messageDisplay.textContent = `Pelaajan ${currentPlayer} vuoro`;
    }
}

function checkWin(row, col, player) {
    // Tarkista vaaka
    if (countConsecutive(row, col, player, 0, 1) + countConsecutive(row, col, player, 0, -1) >= WIN_COUNT - 1) return true;
    // Tarkista pysty
    if (countConsecutive(row, col, player, 1, 0) + countConsecutive(row, col, player, -1, 0) >= WIN_COUNT - 1) return true;
    // Tarkista vino (ylävasen -> alaoikea)
    if (countConsecutive(row, col, player, 1, 1) + countConsecutive(row, col, player, -1, -1) >= WIN_COUNT - 1) return true;
    // Tarkista vino (yläoikea -> alavasen)
    if (countConsecutive(row, col, player, 1, -1) + countConsecutive(row, col, player, -1, 1) >= WIN_COUNT - 1) return true;

    return false;
}

function countConsecutive(startRow, startCol, player, dr, dc) {
    let count = 0;
    let r = startRow + dr;
    let c = startCol + dc;

    while (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE && board[r][c] === player) {
        count++;
        r += dr;
        c += dc;
    }
    return count;
}

function checkDraw() {
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] === null) {
                return false; // Edelleen tyhjiä ruutuja, ei tasapeli
            }
        }
    }
    return true; // Kaikki ruudut täynnä, tasapeli
}

function computerMove() {
    if (gameOver) return;

    let bestMove = { row: -1, col: -1 };
    let bestScore = -Infinity;

    // Yksinkertainen tekoäly: etsii parhaan siirron estääkseen pelaajaa voittamasta tai voittaakseen itse
    for (let r = 0; r < BOARD_SIZE; r++) {
        for (let c = 0; c < BOARD_SIZE; c++) {
            if (board[r][c] === null) {
                // Kokeile siirtoa tietokoneelle
                board[r][c] = 'O';
                let score = evaluateBoard(r, c, 'O');
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { row: r, col: c };
                }
                board[r][c] = null; // Kumoa siirto

                // Kokeile siirtoa pelaajalle (estääkseen pelaajaa voittamasta)
                board[r][c] = 'X';
                score = evaluateBoard(r, c, 'X') * 0.9; // Annetaan hieman vähemmän prioriteettia
                if (score > bestScore) {
                    bestScore = score;
                    bestMove = { row: r, col: c };
                }
                board[r][c] = null; // Kumoa siirto
            }
        }
    }

    // Jos paras siirto on edelleen (-1, -1), valitse satunnainen tyhjä ruutu
    if (bestMove.row === -1) {
        const emptyCells = [];
        for (let r = 0; r < BOARD_SIZE; r++) {
            for (let c = 0; c < BOARD_SIZE; c++) {
                if (board[r][c] === null) {
                    emptyCells.push({ row: r, col: c });
                }
            }
        }
        if (emptyCells.length > 0) {
            const randomIndex = Math.floor(Math.random() * emptyCells.length);
            bestMove = emptyCells[randomIndex];
        }
    }

    if (bestMove.row !== -1) {
        makeMove(bestMove.row, bestMove.col, 'O');
    }
}

// Funktio arvioimaan tietyn siirron hyvyyttä
function evaluateBoard(row, col, player) {
    let score = 0;

    // Tarkista vaaka
    score += calculateLineScore(row, col, player, 0, 1) + calculateLineScore(row, col, player, 0, -1);
    // Tarkista pysty
    score += calculateLineScore(row, col, player, 1, 0) + calculateLineScore(row, col, player, -1, 0);
    // Tarkista vino (ylävasen -> alaoikea)
    score += calculateLineScore(row, col, player, 1, 1) + calculateLineScore(row, col, player, -1, -1);
    // Tarkista vino (yläoikea -> alavasen)
    score += calculateLineScore(row, col, player, 1, -1) + calculateLineScore(row, col, player, -1, 1);

    return score;
}

function calculateLineScore(startRow, startCol, player, dr, dc) {
    let currentCount = 0;
    let opponentBlocking = 0;
    let score = 0;

    // Tarkista eteenpäin
    for (let i = 1; i < WIN_COUNT; i++) {
        const r = startRow + dr * i;
        const c = startCol + dc * i;
        if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
            if (board[r][c] === player) {
                currentCount++;
            } else if (board[r][c] !== null) {
                opponentBlocking++;
                break;
            } else {
                break; // Tyhjä ruutu
            }
        } else {
            opponentBlocking++; // Reuna estää
            break;
        }
    }

    // Tarkista taaksepäin
    for (let i = 1; i < WIN_COUNT; i++) {
        const r = startRow - dr * i;
        const c = startCol - dc * i;
        if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
            if (board[r][c] === player) {
                currentCount++;
            } else if (board[r][c] !== null) {
                opponentBlocking++;
                break;
            } else {
                break; // Tyhjä ruutu
            }
        } else {
            opponentBlocking++; // Reuna estää
            break;
        }
    }

    if (currentCount >= WIN_COUNT - 1) { // Jos melkein voittolinja
        score += 10000;
    } else if (currentCount === WIN_COUNT - 2 && opponentBlocking === 0) { // Kaksi vapaata päätä
        score += 100;
    } else if (currentCount === WIN_COUNT - 3 && opponentBlocking === 0) {
        score += 10;
    } else if (currentCount === WIN_COUNT - 4 && opponentBlocking === 0) {
        score += 1;
    }


    return score;
}


resetButton.addEventListener('click', initializeGame);

initializeGame(); // Käynnistä peli sivun latautuessa