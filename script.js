const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextContext = nextCanvas.getContext('2d');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 28;

context.scale(BLOCK_SIZE, BLOCK_SIZE);
nextContext.scale(BLOCK_SIZE, BLOCK_SIZE);

const colors = [
    null, '#2BBFB9', '#FC6262', '#3CB3DB', '#FFCC00', '#FF9933', '#9B59B6', '#2ECC71'
];
const shapes = [
    [], // 索引0为空
    [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
    [[2,0,0],[2,2,2],[0,0,0]], // J
    [[0,0,3],[3,3,3],[0,0,0]], // L
    [[4,4],[4,4]], // O
    [[0,5,5],[5,5,0],[0,0,0]], // S
    [[0,6,0],[6,6,6],[0,0,0]], // T
    [[7,7,0],[0,7,7],[0,0,0]] // Z
];

let grid = createGrid();
let player = resetPlayer();
let score = 0;
let highScore = localStorage.getItem('tetrisHighScore') || 0;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let isGameOver = false;

document.getElementById('score').innerText = score;
document.getElementById('high-score').innerText = highScore;

function createGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function draw() {
    context.fillStyle = '#F5F5F5';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(grid, { x: 0, y: 0 }, context);
    drawMatrix(player.matrix, player.pos, context);
}

function drawMatrix(matrix, offset, ctx) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                ctx.fillStyle = colors[value];
                ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

function drawNext() {
    nextContext.fillStyle = '#F0F2F5';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    drawMatrix(player.next, {x: 0.5, y: 0.5}, nextContext);
}

function merge(grid, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                grid[y + player.pos.y][x + player.pos.x] = value;
            }
        });
    });
}

function collide(grid, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 && (grid[y + o.y] && grid[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) {
        matrix.forEach(row => row.reverse());
    } else {
        matrix.reverse();
    }
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(grid, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(grid, player)) {
        player.pos.x -= dir;
    }
}

function playerDrop() {
    player.pos.y++;
    if (collide(grid, player)) {
        player.pos.y--;
        merge(grid, player);
        sweep();
        player = resetPlayer();
    }
    dropCounter = 0;
}

function resetPlayer() {
    const newShapeIndex = Math.floor(Math.random() * (shapes.length - 1)) + 1;
    const nextShapeIndex = Math.floor(Math.random() * (shapes.length - 1)) + 1;
    const newPlayer = {
        pos: { x: Math.floor(COLS / 2) - 1, y: 0 },
        matrix: shapes[newShapeIndex],
        next: shapes[nextShapeIndex]
    };
    if (collide(grid, newPlayer)) {
        gameOver();
    }
    return newPlayer;
}

function sweep() {
    let rowCount = 1;
    outer: for (let y = grid.length - 1; y > 0; --y) {
        for (let x = 0; x < grid[y].length; ++x) {
            if (grid[y][x] === 0) {
                continue outer;
            }
        }
        const row = grid.splice(y, 1)[0].fill(0);
        grid.unshift(row);
        ++y;
        score += rowCount * 10;
        rowCount *= 2;
    }
    document.getElementById('score').innerText = score;
}

function update(time = 0) {
    if (isGameOver) return;
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) {
        playerDrop();
    }
    draw();
    drawNext();
    requestAnimationFrame(update);
}

function gameOver() {
    isGameOver = true;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('tetrisHighScore', highScore);
        document.getElementById('high-score').innerText = highScore;
    }
    document.getElementById('final-score').innerText = score;
    document.getElementById('game-over').style.display = 'flex';
}

function restartGame() {
    grid = createGrid();
    player = resetPlayer();
    score = 0;
    isGameOver = false;
    document.getElementById('score').innerText = score;
    document.getElementById('game-over').style.display = 'none';
    update();
}


document.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') playerMove(-1);
    else if (event.key === 'ArrowRight') playerMove(1);
    else if (event.key === 'ArrowDown') playerDrop();
    else if (event.key === 'ArrowUp') playerRotate(1);
});

document.getElementById('left').addEventListener('click', () => playerMove(-1));
document.getElementById('right').addEventListener('click', () => playerMove(1));
document.getElementById('down').addEventListener('click', () => playerDrop());
document.getElementById('rotate').addEventListener('click', () => playerRotate(1));
document.getElementById('restart').addEventListener('click', restartGame);

update();