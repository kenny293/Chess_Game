
// PLAYING AGAINST COMPUTER, LOG FOR ALL THE MOVES, UNDO BUTTON?, SWAP PIECES, MAYBE TRAIN AI MODEL AFTER MY OWN GAMES
// initializing the board, pieces, piece images, and legal square for chess game
let boardState = new Map();
let legalSquares = [];
let isWhiteTurn = true; // Variable to track whose turn it is
let enPassantTargetSquare = null; // Variable to track en passant target square
let draggedPieceStartSquare = null; // Variable to track the starting square of the dragged piece
const board = document.getElementsByClassName('square');
const pieces = document.getElementsByClassName('piece');
const piecesimg = document.getElementsByTagName('img');

// Function to set up 2D array representation of the board
function createBoardState() {
    const prev = new Map(boardState); 
    boardState.clear();
    for (const square of board) {
        const pieceElement = square.querySelector('.piece');
        if (pieceElement) {
            const squareId = square.id;
            const prevData = prev.get(squareId);
            boardState.set(squareId, {
                type: pieceElement.className.split(' ')[1],
                color: pieceElement.getAttribute('color'),
                id: pieceElement.id,
                hasMoved: prevData ? !!prevData.hasMoved : false
            });
        } else {
            boardState.set(square.id, null);
        }
    }
}

// Seting up the board and pieces
setupBoard();
setupPieces();
createBoardState();

// Function that gives the board squares an id and sets up event listeners for drag and drop
function setupBoard() {
    for (let i = 0; i < board.length; i++) {
        board[i].addEventListener('dragover', allowDrop);
        board[i].addEventListener('drop', drop);
        let row = 8 - Math.floor(i / 8);
        let col = String.fromCharCode(97 + (i % 8));
        let square = board[i];
        square.id = col + row;
    }
}

// Function to allow dropping on the squares and ensure that drag happens on piece element not the image
function setupPieces() {
    for (let i=0; i < pieces.length; i++) {
        pieces[i].addEventListener('dragstart', drag);
        pieces[i].setAttribute('draggable', true);
        pieces[i].id = pieces[i].className.split(' ')[1] + pieces[i].parentElement.id;
    }

    for (let i=0; i < piecesimg.length; i++) {
        piecesimg[i].setAttribute('draggable', false);
    }
}

// Function to allow dropping on the squares by preventing default behavior
function allowDrop(ev) {
    ev.preventDefault();
}

// Function to handle the drag event, setting the piece's id in the dataTransfer object
function drag(ev) {
    const piece = ev.target;
    const pieceColor = piece.getAttribute('color');
    if ((pieceColor === 'white' && isWhiteTurn) || (pieceColor === 'black' && !isWhiteTurn)) {
        ev.dataTransfer.setData('text', piece.id);
        const startingSquareID = piece.parentNode.id;
        draggedPieceStartSquare = startingSquareID;
        const pseudoLegalMoves = getPseudoLegalMoves(draggedPieceStartSquare, piece, boardState);
        legalSquares = [];
        for (const move of pseudoLegalMoves) {
            const tempBoardState = new Map(boardState);
            const pieceData = tempBoardState.get(startingSquareID);
            tempBoardState.set(move, pieceData); 
            tempBoardState.set(startingSquareID, null);   
            const kingPosition = getKingPosition(pieceColor, tempBoardState); 
            const opponentColor = pieceColor === 'white' ? 'black' : 'white';
            if (!isSquareAttacked(kingPosition, opponentColor, tempBoardState)) {
                legalSquares.push(move);
            }
        }
        // DELETE THIS AFTER
        console.log(legalSquares);
        // DELETE THIS AFTER
    }

}

// Function to handle the drop event, moving the piece to the target square
function drop(ev) {
    ev.preventDefault();
    let data = ev.dataTransfer.getData('text');
    const piece = document.getElementById(data);
    const targetSquare = ev.currentTarget;
    let targetSquareId = targetSquare.id;

    if (piece.classList.contains('king') && Math.abs(draggedPieceStartSquare.charAt(0).charCodeAt(0) - targetSquareId.charAt(0).charCodeAt(0)) === 2) {
        let rookElement = null;
        let rookTargetSquare = null;
        const rank = targetSquareId.charAt(1);

        if (targetSquareId.charAt(0) === 'g') { // Kingside
            // find the rook by square id 'h' + rank, then get the piece inside that square
            const rookSquare = document.getElementById('h' + rank);
            if (rookSquare) rookElement = rookSquare.querySelector('.piece');
            rookTargetSquare = document.getElementById('f' + rank);
        }
        else if (targetSquareId.charAt(0) === 'c') { // Queenside
            const rookSquare = document.getElementById('a' + rank);
            if (rookSquare) rookElement = rookSquare.querySelector('.piece');
            rookTargetSquare = document.getElementById('d' + rank);
        }

        if (rookElement && rookTargetSquare) {
            rookTargetSquare.appendChild(rookElement);

            // Optionally mark rook as moved in boardState if you use hasMoved flags
            const rookStartSquareId = rookElement.parentElement ? rookElement.parentElement.id : null;
            if (rookStartSquareId && boardState.has(rookStartSquareId)) {
                const rd = boardState.get(rookStartSquareId);
                if (rd) rd.hasMoved = true;
            }
        }
    }
 
    // Check for en passant captures
    if (piece.classList.contains('pawn') && targetSquareId === enPassantTargetSquare) {
        const capturedPawnRank = isWhiteTurn ? 5 : 4;
        const capturedPawnFile = targetSquareId.charAt(0);
        const capturedPawnSquareId = capturedPawnFile + capturedPawnRank;
        const capturedPawnSquare = document.getElementById(capturedPawnSquareId);
        if (capturedPawnSquare && capturedPawnSquare.firstChild) {
            capturedPawnSquare.removeChild(capturedPawnSquare.firstChild);
        }
    }

    let isPawnTwoStep = false;
    if (piece.classList.contains('pawn')) {
        const startRank = parseInt(draggedPieceStartSquare.charAt(1));
        const endRank = parseInt(targetSquareId.charAt(1));
        if (Math.abs(startRank - endRank) === 2) {
            const file = draggedPieceStartSquare.charAt(0);
            const rank = isWhiteTurn ? 3 : 6;
            enPassantTargetSquare = file + rank;
            isPawnTwoStep = true;
        }
    }
    if (!isPawnTwoStep) {
        enPassantTargetSquare = null;
    }


    // Moving Pieces
    if ((isOccupied(targetSquare) == 'blank') && (legalSquares.includes(targetSquareId))) {
        targetSquare.appendChild(piece);
        isWhiteTurn = !isWhiteTurn; // Toggle turn after a piece is moved
        legalSquares.length = 0;
        draggedPieceStartSquare = null;
        createBoardState();
        return;
    }

    // Captures
    if ((isOccupied(targetSquare) != 'blank') && (legalSquares.includes(targetSquareId))) {
        while(targetSquare.firstChild) {
            targetSquare.removeChild(targetSquare.firstChild);
        }
        targetSquare.appendChild(piece);
        isWhiteTurn = !isWhiteTurn; // Toggle turn after a piece is moved
        legalSquares.length = 0;
        draggedPieceStartSquare = null;
        createBoardState();
        return;
    }
}

// Function to check if a square is occupied by a piece and return its color or 'blank' if empty
function isOccupied(square) {
    if (square.querySelector('.piece')) {
        const color = square.querySelector('.piece').getAttribute('color');
        return color;
    } else {
        return 'blank';
    }
}

// Function to check if a square is occupied from a given board state
function isOccupiedFromState(squareID, state) {
    const pieceData = state.get(squareID);
    if (pieceData) {
        return pieceData.color;
    } else {
        return 'blank';
    }
}

// Function that Calls the pseudo legal moves for each piece
function getPseudoLegalMoves(startingSquareID, piece, boardState) {
    const pieceColor = piece.getAttribute('color');
    const pieceType = piece.classList.contains('pawn') ? 'pawn' :
                      piece.classList.contains('rook') ? 'rook' :   
                      piece.classList.contains('knight') ? 'knight' :
                      piece.classList.contains('bishop') ? 'bishop' :
                      piece.classList.contains('queen') ? 'queen' : 'king';
    switch (pieceType) {
        case 'pawn': return getPawnMoves(startingSquareID, pieceColor, boardState);
        case 'rook': return getRookMoves(startingSquareID, pieceColor, boardState);
        case 'knight': return getKnightMoves(startingSquareID, pieceColor, boardState);
        case 'bishop': return getBishopMoves(startingSquareID, pieceColor, boardState);
        case 'queen': return getQueenMoves(startingSquareID, pieceColor, boardState);
        case 'king': return getKingMoves(startingSquareID, pieceColor, boardState);
    }
    return [];
}

function getPawnMoves(startingSquareID, pieceColor, boardState) {
    const moves = [];
    const file = startingSquareID.charAt(0);
    const rank = parseInt(startingSquareID.charAt(1));
    const direction = pieceColor === 'white' ? 1 : -1;
    const startingRank = pieceColor === 'white' ? 2 : 7;

    // Moving the pawn one square forward
    let oneSquareForwardId = file + (rank + direction);
    if (boardState.has(oneSquareForwardId) && isOccupiedFromState(oneSquareForwardId, boardState) === 'blank') {
        moves.push(oneSquareForwardId);


        if (rank === startingRank) {
            let twoSquaresForwardId = file + (rank + 2 * direction);
            if (boardState.has(twoSquaresForwardId) && isOccupiedFromState(twoSquaresForwardId, boardState) === 'blank') {
                moves.push(twoSquaresForwardId);
            }
        }
    }

    // Captures Diagonally
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const fileIndex = files.indexOf(file);

    for (let i = -1; i <= 1; i += 2) {
        if (fileIndex + i >= 0 && fileIndex + i < files.length) {
            let adjacentFile = files[fileIndex + i];
            let diagonalSquareId = adjacentFile + (rank + direction);
            if (boardState.has(diagonalSquareId) && isOccupiedFromState(diagonalSquareId, boardState) !== 'blank' && isOccupiedFromState(diagonalSquareId, boardState) !== pieceColor) {
                moves.push(diagonalSquareId);
            }
        }
    }

    // Captures En Passant
    if (enPassantTargetSquare) {
        const enPassantRank = pieceColor === 'white' ? 5 : 4;
        if (rank === enPassantRank) {
            const targetFile = enPassantTargetSquare.charAt(0);
            const targetFileIndex = files.indexOf(targetFile);
            if (Math.abs(fileIndex - targetFileIndex) === 1) {
                moves.push(enPassantTargetSquare)
            }
        }
    }

    return moves;
}

function getRookMoves (startingSquareID, pieceColor, boardState) {
    const moves = [];
    const file = startingSquareID.charAt(0);
    const rank = parseInt(startingSquareID.charAt(1));
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const fileIndex = files.indexOf(file);

    const directions = [
        { x: 0, y: 1 },   // Up
        { x: 0, y: -1 },  // Down
        { x: 1, y: 0 },   // Right
        { x: -1, y: 0 }   // Left
    ];

    directions.forEach(dir => {
        for (let i = 1; i < 8; i++) {
            const newFileIndex = fileIndex + (dir.x * i);
            const newRank = rank + (dir.y * i);

            if (newFileIndex >= 0 && newFileIndex < 8 && newRank >= 1 && newRank <= 8) {
                const newFile = files[newFileIndex];
                const newSquareId = newFile + newRank;
                const occupiedState = isOccupiedFromState(newSquareId, boardState);

                if (occupiedState === 'blank') {
                    moves.push(newSquareId);
                } else {
                    if (occupiedState !== pieceColor) {
                        moves.push(newSquareId); 
                    }
                    break; 
                }
            } else {
                break; 
            }
        }
    });
    return moves;
}

function getKnightMoves (startingSquareID, pieceColor, boardState) {
    const moves = [];
    const file = startingSquareID.charAt(0);
    const rank = parseInt(startingSquareID.charAt(1));
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const fileIndex = files.indexOf(file);

    const directions = [
        { x: 1, y: 2 },   
        { x: 2, y: 1 },  
        { x: 2, y: -1 },   
        { x: 1, y: -2 },   
        { x: -1, y: -2 },
        { x: -2, y: -1 },
        { x: -2, y: 1 },
        { x: -1, y: 2 },
    ];

    directions.forEach(dir => {
            const newFileIndex = fileIndex + dir.x;
            const newRank = rank + dir.y;

            if (newFileIndex >= 0 && newFileIndex < 8 && newRank >= 1 && newRank <= 8) {
                const newFile = files[newFileIndex];
                const newSquareId = newFile + newRank;
                const occupiedState = isOccupiedFromState(newSquareId, boardState);

                if (occupiedState === 'blank') {
                    moves.push(newSquareId);
                } else {
                    if (occupiedState !== pieceColor) {
                        moves.push(newSquareId); 
                    }
                }
            }
        });
        return moves;
    }

function getBishopMoves (startingSquareID, pieceColor, boardState) {
    const moves = [];
    const file = startingSquareID.charAt(0);
    const rank = parseInt(startingSquareID.charAt(1));
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const fileIndex = files.indexOf(file);

    const directions = [
        { x: 1, y: 1 },   // Up - right
        { x: 1, y: -1 },  // Down - right
        { x: -1, y: 1 },   // Up - left
        { x: -1, y: -1 }   // Down - left
    ];

    directions.forEach(dir => {
        for (let i = 1; i < 8; i++) {
            const newFileIndex = fileIndex + (dir.x * i);
            const newRank = rank + (dir.y * i);

            if (newFileIndex >= 0 && newFileIndex < 8 && newRank >= 1 && newRank <= 8) {
                const newFile = files[newFileIndex];
                const newSquareId = newFile + newRank;
                const occupiedState = isOccupiedFromState(newSquareId, boardState);

                if (occupiedState === 'blank') {
                    moves.push(newSquareId);
                } else {
                    if (occupiedState !== pieceColor) {
                        moves.push(newSquareId); 
                    }
                    break; 
                }
            } else {
                break; 
            }
        }
    });
    return moves;
}

function getQueenMoves (startingSquareID, pieceColor, boardState) {
    const rookMoves = getRookMoves(startingSquareID, pieceColor, boardState);
    const bishopMoves = getBishopMoves(startingSquareID, pieceColor, boardState);
    return rookMoves.concat(bishopMoves);
}

function getKingMoves (startingSquareID, pieceColor, boardState) {
    const moves = [];
    const file = startingSquareID.charAt(0);
    const rank = parseInt(startingSquareID.charAt(1));
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const fileIndex = files.indexOf(file);

    const directions = [
        { x: 0, y: 1 },   // Up
        { x: 0, y: -1 },  // Down
        { x: 1, y: 0 },   // Right
        { x: -1, y: 0 },   // Left
        { x: 1, y: 1 },   // Up - right
        { x: 1, y: -1 },  // Down - right
        { x: -1, y: 1 },   // Up - left
        { x: -1, y: -1 }   // Down - left
    ];

    directions.forEach(dir => {
            const newFileIndex = fileIndex + dir.x;
            const newRank = rank + dir.y;

            if (newFileIndex >= 0 && newFileIndex < 8 && newRank >= 1 && newRank <= 8) {
                const newFile = files[newFileIndex];
                const newSquareId = newFile + newRank;
                const occupiedState = isOccupiedFromState(newSquareId, boardState);

                if (occupiedState === 'blank') {
                    moves.push(newSquareId);
                } else {
                    if (occupiedState !== pieceColor) {
                        moves.push(newSquareId); 
                    }
                }
            }
        });

    // Castling
    const kingData = boardState.get(startingSquareID);
    if (kingData && !kingData.hasMoved) {
        const rank = startingSquareID.charAt(1);
        const opponentColor = pieceColor === 'white' ? 'black' : 'white';

        // Check if king is currently in check
        if (!isSquareAttacked(startingSquareID, opponentColor, boardState)) {
            // Kingside (O-O)
            const kingsideRook = boardState.get('h' + rank);
            if (kingsideRook && !kingsideRook.hasMoved && kingsideRook.type === 'rook') {
                if (isOccupiedFromState('f' + rank, boardState) === 'blank' && isOccupiedFromState('g' + rank, boardState) === 'blank') {
                    if (!isSquareAttacked('f' + rank, opponentColor, boardState) && !isSquareAttacked('g' + rank, opponentColor, boardState)) {
                        moves.push('g' + rank);
                    }
                }
            }
            // Queenside (O-O-O)
            const queensideRook = boardState.get('a' + rank);
            if (queensideRook && !queensideRook.hasMoved && queensideRook.type === 'rook') {
                if (isOccupiedFromState('b' + rank, boardState) === 'blank' && isOccupiedFromState('c' + rank, boardState) === 'blank' && isOccupiedFromState('d' + rank, boardState) === 'blank') {
                    if (!isSquareAttacked('c' + rank, opponentColor, boardState) && !isSquareAttacked('d' + rank, opponentColor, boardState)) {
                        moves.push('c' + rank);
                    }
                }
            }
        }
    }

    return moves;
}

function getKingPosition(color, state) {
    for (const [squareID, piece] of state.entries()) {
        if (piece && piece.type === 'king' && piece.color === color) {
            return squareID;
        }
    }
    return null;
}

function isSquareAttacked(attackedSquareID, attackerColor, currentBoardState) {
    for (const [startSquare, piece] of currentBoardState.entries()) {
        if (!piece || piece.color !== attackerColor) continue;
        if (piece.type === 'pawn') {
            const file = startSquare.charAt(0);
            const rank = parseInt(startSquare.charAt(1));
            const direction = attackerColor === 'white' ? 1 : -1;
            const files = ['a','b','c','d','e','f','g','h'];
            const fileIndex = files.indexOf(file);

            for (let i = -1; i <= 1; i += 2) {
                if (fileIndex + i >= 0 && fileIndex + i < files.length) {
                    const adjacentFile = files[fileIndex + i];
                    const diagonalSquareId = adjacentFile + (rank + direction);
                    if (diagonalSquareId === attackedSquareID) return true;
                }
            }
            continue;
        }
        if (piece.type === 'king') {
            const file = startSquare.charAt(0);
            const rank = parseInt(startSquare.charAt(1));
            const files = ['a','b','c','d','e','f','g','h'];
            const fileIndex = files.indexOf(file);

            for (let df = -1; df <= 1; df++) {
                for (let dr = -1; dr <= 1; dr++) {
                    if (df === 0 && dr === 0) continue;
                    const fIdx = fileIndex + df;
                    const r = rank + dr;
                    if (fIdx >= 0 && fIdx < 8 && r >= 1 && r <= 8) {
                        const adjacentFile = files[fIdx];
                        const sq = adjacentFile + r;
                        if (sq === attackedSquareID) return true;
                    }
                }
            }
            continue;
        }
        const tempPieceElement = {
            getAttribute: (attr) => piece[attr] || piece.type,
            classList: { contains: (cls) => piece.type === cls }
        };
        const possibleMoves = getPseudoLegalMoves(startSquare, tempPieceElement, currentBoardState);
        if (possibleMoves.includes(attackedSquareID)) return true;
    }
    return false;
}
