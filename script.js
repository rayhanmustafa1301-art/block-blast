document.addEventListener('DOMContentLoaded', () => {
    const gridElement = document.getElementById('grid');
    const dragPreview = document.getElementById('drag-preview');
    const scoreElement = document.getElementById('score');
    const overlay = document.getElementById('overlay');
    const statusText = document.getElementById('status-text');
    const messageBox = document.getElementById('message-box');

    let score = 0;
    const gridSize = 5;
    let board = Array(gridSize * gridSize).fill(0);
    let activePiece = null;
    let currentPieces = [null, null, null]; // Menyimpan data shape di tiap slot

    const SHAPES = [
        { name: 'dot', cells: [[0, 0]], rows: 1, cols: 1 },
        { name: 'line2h', cells: [[0, 0], [0, 1]], rows: 1, cols: 2 },
        { name: 'line2v', cells: [[0, 0], [1, 0]], rows: 2, cols: 1 },
        { name: 'square', cells: [[0, 0], [0, 1], [1, 0], [1, 1]], rows: 2, cols: 2 },
        { name: 'l-shape', cells: [[0, 0], [1, 0], [1, 1]], rows: 2, cols: 2 }
    ];

    document.getElementById('play-btn').onclick = () => {
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('game-screen').classList.remove('hidden');
        initGame();
    };

    function initGame() {
        gridElement.innerHTML = '';
        board.fill(0);
        for (let i = 0; i < gridSize * gridSize; i++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            gridElement.appendChild(cell);
        }
        generatePieces();
    }

    function generatePieces() {
        for (let i = 0; i < 3; i++) {
            const slot = document.getElementById(`slot-${i}`);
            const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
            currentPieces[i] = shape;
            renderPieceInSlot(slot, shape, i);
        }
        checkGameOver(); // Cek apakah dari awal sudah tidak bisa jalan
    }

    function renderPieceInSlot(slot, shape, index) {
        slot.innerHTML = '';
        const container = document.createElement('div');
        container.classList.add('shape-container');
        container.style.gridTemplateColumns = `repeat(${shape.cols}, 20px)`;

        for (let r = 0; r < shape.rows; r++) {
            for (let c = 0; c < shape.cols; c++) {
                const block = document.createElement('div');
                if (shape.cells.some(cell => cell[0] === r && cell[1] === c)) {
                    block.classList.add('block');
                }
                container.appendChild(block);
            }
        }
        slot.appendChild(container);

        slot.onmousedown = slot.ontouchstart = (e) => handleStart(e, shape, slot, index);
    }

    function handleStart(e, shape, slot, index) {
        if (slot.innerHTML === '') return;
        activePiece = { shape, slot, index };
        dragPreview.innerHTML = slot.innerHTML;
        dragPreview.style.gridTemplateColumns = slot.firstChild.style.gridTemplateColumns;
        dragPreview.classList.remove('hidden');
        movePreview(e);
        document.onmousemove = document.ontouchmove = (ev) => movePreview(ev);
        document.onmouseup = document.ontouchend = (ev) => handleEnd(ev);
    }

    function movePreview(e) {
        const x = e.touches ? e.touches[0].clientX : e.clientX;
        const y = e.touches ? e.touches[0].clientY : e.clientY;
        dragPreview.style.left = (x - 40) + 'px';
        dragPreview.style.top = (y - 80) + 'px';
    }

    function handleEnd(e) {
        const x = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
        const y = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
        dragPreview.classList.add('hidden');
        document.onmousemove = document.ontouchmove = null;

        const cellBelow = document.elementFromPoint(x, y);
        const cells = Array.from(document.querySelectorAll('.cell'));
        const idx = cells.indexOf(cellBelow);

        if (idx !== -1) tryPlacePiece(idx);
    }

    function tryPlacePiece(index) {
        const row = Math.floor(index / gridSize);
        const col = index % gridSize;
        const shape = activePiece.shape;

        let canPlace = true;
        shape.cells.forEach(([dr, dc]) => {
            const r = row + dr, c = col + dc;
            if (r >= gridSize || c >= gridSize || board[r * gridSize + c] === 1) canPlace = false;
        });

        if (canPlace) {
            shape.cells.forEach(([dr, dc]) => board[(row + dr) * gridSize + (col + dc)] = 1);
            activePiece.slot.innerHTML = '';
            currentPieces[activePiece.index] = null; // Tandai shape di slot ini sudah hilang
            updateGrid();
            checkLines();
        }
    }

    function updateGrid() {
        const cells = document.querySelectorAll('.cell');
        board.forEach((v, i) => v ? cells[i].classList.add('filled') : cells[i].classList.remove('filled'));
        scoreElement.innerText = score;
    }

    function checkLines() {
        let toClear = [];
        for (let i = 0; i < gridSize; i++) {
            let row = [], col = [];
            for (let j = 0; j < gridSize; j++) {
                row.push(i * gridSize + j);
                col.push(j * gridSize + i);
            }
            if (row.every(idx => board[idx] === 1)) toClear.push(...row);
            if (col.every(idx => board[idx] === 1)) toClear.push(...col);
        }

        if (toClear.length > 0) {
            [...new Set(toClear)].forEach(idx => board[idx] = 0);
            score += toClear.length * 10;
            setTimeout(() => {
                updateGrid();
                // Fitur 2: Cek Menang (Jika papan kosong total)
                if (board.every(val => val === 0)) showEndGame(true);
            }, 200);
        }

        // Cek apakah slot sudah kosong semua untuk generate baru
        if (currentPieces.every(p => p === null)) {
            generatePieces();
        } else {
            checkGameOver(); // Fitur 1: Cek apakah sisa piece masih punya tempat
        }
    }

    // Fitur 1: Logika Cek Kekalahan
    function checkGameOver() {
        const availablePieces = currentPieces.filter(p => p !== null);
        let anyPieceCanFit = false;

        availablePieces.forEach(shape => {
            for (let i = 0; i < board.length; i++) {
                const r = Math.floor(i / gridSize);
                const c = i % gridSize;
                
                let canFit = true;
                shape.cells.forEach(([dr, dc]) => {
                    const tr = r + dr, tc = c + dc;
                    if (tr >= gridSize || tc >= gridSize || board[tr * gridSize + tc] === 1) canFit = false;
                });
                if (canFit) anyPieceCanFit = true;
            }
        });

        if (!anyPieceCanFit && availablePieces.length > 0) {
            showEndGame(false);
        }
    }

    function showEndGame(isWin) {
        overlay.classList.remove('hidden');
        if (isWin) {
            statusText.innerText = "HEBAT! PAPAN BERSIH TOTAL!";
            messageBox.className = "menang";
        } else {
            statusText.innerText = "BOT-BOT,GAUSAH MAIN KALAU BOT!";
            messageBox.className = "kalah";
        }
    }
});
