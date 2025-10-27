import { Piece, Position, Move, GameState, PieceType, PieceColor, ChessVariant } from './types';

export class ChessEngine {
  private variant: ChessVariant;

  constructor(variant: ChessVariant) {
    this.variant = variant;
  }

  createInitialBoard(): (Piece | null)[][] {
    if (this.variant.customSetup) {
      return this.variant.customSetup;
    }

    const { rows, cols } = this.variant.boardSize;
    const board: (Piece | null)[][] = Array(rows).fill(null).map(() => Array(cols).fill(null));

    // Standard chess setup
    const backRow: PieceType[] = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'];

    // Set up white pieces
    for (let col = 0; col < 8 && col < cols; col++) {
      board[7][col] = { type: backRow[col], color: 'white', position: { row: 7, col }, hasMoved: false };
      board[6][col] = { type: 'pawn', color: 'white', position: { row: 6, col }, hasMoved: false };
    }

    // Set up black pieces
    for (let col = 0; col < 8 && col < cols; col++) {
      board[0][col] = { type: backRow[col], color: 'black', position: { row: 0, col }, hasMoved: false };
      board[1][col] = { type: 'pawn', color: 'black', position: { row: 1, col }, hasMoved: false };
    }

    return board;
  }

  createInitialState(): GameState {
    return {
      board: this.createInitialBoard(),
      currentPlayer: 'white',
      moveHistory: [],
      capturedPieces: [],
      isCheck: false,
      isCheckmate: false,
      isStalemate: false,
    };
  }

  isValidPosition(pos: Position): boolean {
    return pos.row >= 0 && pos.row < this.variant.boardSize.rows &&
           pos.col >= 0 && pos.col < this.variant.boardSize.cols;
  }

  getPieceAt(board: (Piece | null)[][], pos: Position): Piece | null {
    if (!this.isValidPosition(pos)) return null;
    return board[pos.row][pos.col];
  }

  getValidMoves(piece: Piece, board: (Piece | null)[][], gameState: GameState): Position[] {
    const moves: Position[] = [];
    const { row, col } = piece.position;

    switch (piece.type) {
      case 'pawn':
        moves.push(...this.getPawnMoves(piece, board, gameState));
        break;
      case 'knight':
        moves.push(...this.getKnightMoves(piece, board));
        break;
      case 'bishop':
        moves.push(...this.getBishopMoves(piece, board));
        break;
      case 'rook':
        moves.push(...this.getRookMoves(piece, board));
        break;
      case 'queen':
        moves.push(...this.getQueenMoves(piece, board));
        break;
      case 'king':
        moves.push(...this.getKingMoves(piece, board, gameState));
        break;
    }

    // Filter out moves that would put own king in check
    return moves.filter(move => !this.wouldBeInCheck(piece, move, board, piece.color));
  }

  private getPawnMoves(piece: Piece, board: (Piece | null)[][], gameState: GameState): Position[] {
    const moves: Position[] = [];
    const { row, col } = piece.position;
    const direction = piece.color === 'white' ? -1 : 1;
    const startRow = piece.color === 'white' ? 6 : 1;

    // Forward move
    const forward = { row: row + direction, col };
    if (this.isValidPosition(forward) && !this.getPieceAt(board, forward)) {
      moves.push(forward);

      // Double move from start
      if (row === startRow && this.variant.customRules?.pawnDoubleMove !== false) {
        const doubleForward = { row: row + direction * 2, col };
        if (!this.getPieceAt(board, doubleForward)) {
          moves.push(doubleForward);
        }
      }
    }

    // Captures
    for (const colOffset of [-1, 1]) {
      const capturePos = { row: row + direction, col: col + colOffset };
      if (this.isValidPosition(capturePos)) {
        const targetPiece = this.getPieceAt(board, capturePos);
        if (targetPiece && targetPiece.color !== piece.color) {
          moves.push(capturePos);
        }
        // En passant
        if (this.variant.customRules?.allowEnPassant !== false &&
            gameState.enPassantTarget &&
            capturePos.row === gameState.enPassantTarget.row &&
            capturePos.col === gameState.enPassantTarget.col) {
          moves.push(capturePos);
        }
      }
    }

    return moves;
  }

  private getKnightMoves(piece: Piece, board: (Piece | null)[][]): Position[] {
    const moves: Position[] = [];
    const { row, col } = piece.position;
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1]
    ];

    for (const [dr, dc] of offsets) {
      const newPos = { row: row + dr, col: col + dc };
      if (this.isValidPosition(newPos)) {
        const targetPiece = this.getPieceAt(board, newPos);
        if (!targetPiece || targetPiece.color !== piece.color) {
          moves.push(newPos);
        }
      }
    }

    return moves;
  }

  private getBishopMoves(piece: Piece, board: (Piece | null)[][]): Position[] {
    return this.getDirectionalMoves(piece, board, [[-1, -1], [-1, 1], [1, -1], [1, 1]]);
  }

  private getRookMoves(piece: Piece, board: (Piece | null)[][]): Position[] {
    return this.getDirectionalMoves(piece, board, [[-1, 0], [1, 0], [0, -1], [0, 1]]);
  }

  private getQueenMoves(piece: Piece, board: (Piece | null)[][]): Position[] {
    return this.getDirectionalMoves(piece, board, [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1], [0, 1],
      [1, -1], [1, 0], [1, 1]
    ]);
  }

  private getKingMoves(piece: Piece, board: (Piece | null)[][], gameState: GameState): Position[] {
    const moves: Position[] = [];
    const { row, col } = piece.position;

    // Normal king moves
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const newPos = { row: row + dr, col: col + dc };
        if (this.isValidPosition(newPos)) {
          const targetPiece = this.getPieceAt(board, newPos);
          if (!targetPiece || targetPiece.color !== piece.color) {
            moves.push(newPos);
          }
        }
      }
    }

    // Castling
    if (this.variant.customRules?.allowCastling !== false && !piece.hasMoved && !gameState.isCheck) {
      // King-side castling
      const kingSideRook = this.getPieceAt(board, { row, col: 7 });
      if (kingSideRook && !kingSideRook.hasMoved &&
          !this.getPieceAt(board, { row, col: 5 }) &&
          !this.getPieceAt(board, { row, col: 6 })) {
        moves.push({ row, col: 6 });
      }

      // Queen-side castling
      const queenSideRook = this.getPieceAt(board, { row, col: 0 });
      if (queenSideRook && !queenSideRook.hasMoved &&
          !this.getPieceAt(board, { row, col: 1 }) &&
          !this.getPieceAt(board, { row, col: 2 }) &&
          !this.getPieceAt(board, { row, col: 3 })) {
        moves.push({ row, col: 2 });
      }
    }

    return moves;
  }

  private getDirectionalMoves(piece: Piece, board: (Piece | null)[][], directions: number[][]): Position[] {
    const moves: Position[] = [];
    const { row, col } = piece.position;

    for (const [dr, dc] of directions) {
      let newRow = row + dr;
      let newCol = col + dc;

      while (this.isValidPosition({ row: newRow, col: newCol })) {
        const targetPiece = this.getPieceAt(board, { row: newRow, col: newCol });

        if (!targetPiece) {
          moves.push({ row: newRow, col: newCol });
        } else {
          if (targetPiece.color !== piece.color) {
            moves.push({ row: newRow, col: newCol });
          }
          break;
        }

        newRow += dr;
        newCol += dc;
      }
    }

    return moves;
  }

  private wouldBeInCheck(piece: Piece, move: Position, board: (Piece | null)[][], color: PieceColor): boolean {
    // Simulate the move
    const newBoard = board.map(row => [...row]);
    const oldPos = piece.position;

    newBoard[move.row][move.col] = { ...piece, position: move };
    newBoard[oldPos.row][oldPos.col] = null;

    // Find king position
    let kingPos: Position | null = null;
    for (let r = 0; r < newBoard.length; r++) {
      for (let c = 0; c < newBoard[r].length; c++) {
        const p = newBoard[r][c];
        if (p && p.type === 'king' && p.color === color) {
          kingPos = { row: r, col: c };
          break;
        }
      }
      if (kingPos) break;
    }

    if (!kingPos) return false;

    // Check if any opponent piece can attack the king
    return this.isUnderAttack(kingPos, newBoard, color);
  }

  isUnderAttack(pos: Position, board: (Piece | null)[][], defendingColor: PieceColor): boolean {
    const attackingColor = defendingColor === 'white' ? 'black' : 'white';

    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        const piece = board[r][c];
        if (piece && piece.color === attackingColor) {
          const tempPiece = { ...piece, position: { row: r, col: c } };
          const moves = this.getBasicMoves(tempPiece, board);
          if (moves.some(m => m.row === pos.row && m.col === pos.col)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  private getBasicMoves(piece: Piece, board: (Piece | null)[][]): Position[] {
    // Get moves without check validation to avoid infinite recursion
    switch (piece.type) {
      case 'pawn': {
        const moves: Position[] = [];
        const { row, col } = piece.position;
        const direction = piece.color === 'white' ? -1 : 1;

        for (const colOffset of [-1, 1]) {
          const capturePos = { row: row + direction, col: col + colOffset };
          if (this.isValidPosition(capturePos)) {
            moves.push(capturePos);
          }
        }
        return moves;
      }
      case 'knight':
        return this.getKnightMoves(piece, board);
      case 'bishop':
        return this.getBishopMoves(piece, board);
      case 'rook':
        return this.getRookMoves(piece, board);
      case 'queen':
        return this.getQueenMoves(piece, board);
      case 'king': {
        const moves: Position[] = [];
        const { row, col } = piece.position;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const newPos = { row: row + dr, col: col + dc };
            if (this.isValidPosition(newPos)) {
              moves.push(newPos);
            }
          }
        }
        return moves;
      }
    }
  }

  makeMove(gameState: GameState, from: Position, to: Position): GameState | null {
    const piece = this.getPieceAt(gameState.board, from);
    if (!piece || piece.color !== gameState.currentPlayer) return null;

    const validMoves = this.getValidMoves(piece, gameState.board, gameState);
    if (!validMoves.some(m => m.row === to.row && m.col === to.col)) return null;

    const newBoard = gameState.board.map(row => [...row]);
    const capturedPiece = this.getPieceAt(newBoard, to);
    const newCapturedPieces = [...gameState.capturedPieces];

    if (capturedPiece) {
      newCapturedPieces.push(capturedPiece);
    }

    // Handle en passant
    let enPassantTarget: Position | undefined = undefined;
    if (piece.type === 'pawn' && Math.abs(to.row - from.row) === 2) {
      enPassantTarget = { row: (from.row + to.row) / 2, col: from.col };
    }

    if (piece.type === 'pawn' && gameState.enPassantTarget &&
        to.row === gameState.enPassantTarget.row && to.col === gameState.enPassantTarget.col) {
      const capturedRow = piece.color === 'white' ? to.row + 1 : to.row - 1;
      const capturedPawn = newBoard[capturedRow][to.col];
      if (capturedPawn) {
        newCapturedPieces.push(capturedPawn);
        newBoard[capturedRow][to.col] = null;
      }
    }

    // Handle castling
    if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
      const rookFromCol = to.col > from.col ? 7 : 0;
      const rookToCol = to.col > from.col ? 5 : 3;
      const rook = newBoard[from.row][rookFromCol];
      if (rook) {
        newBoard[from.row][rookToCol] = { ...rook, position: { row: from.row, col: rookToCol }, hasMoved: true };
        newBoard[from.row][rookFromCol] = null;
      }
    }

    // Move piece
    newBoard[to.row][to.col] = { ...piece, position: to, hasMoved: true };
    newBoard[from.row][from.col] = null;

    const nextPlayer = gameState.currentPlayer === 'white' ? 'black' : 'white';

    // Check for check/checkmate
    const isCheck = this.isInCheck(newBoard, nextPlayer);
    const isCheckmate = isCheck && this.isCheckmate(newBoard, nextPlayer, { ...gameState, board: newBoard, currentPlayer: nextPlayer });
    const isStalemate = !isCheck && this.isCheckmate(newBoard, nextPlayer, { ...gameState, board: newBoard, currentPlayer: nextPlayer });

    return {
      board: newBoard,
      currentPlayer: nextPlayer,
      moveHistory: [...gameState.moveHistory, { from, to, piece, captured: capturedPiece }],
      capturedPieces: newCapturedPieces,
      isCheck,
      isCheckmate,
      isStalemate,
      enPassantTarget,
    };
  }

  isInCheck(board: (Piece | null)[][], color: PieceColor): boolean {
    // Find king
    let kingPos: Position | null = null;
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'king' && piece.color === color) {
          kingPos = { row: r, col: c };
          break;
        }
      }
      if (kingPos) break;
    }

    if (!kingPos) return false;
    return this.isUnderAttack(kingPos, board, color);
  }

  isCheckmate(board: (Piece | null)[][], color: PieceColor, gameState: GameState): boolean {
    // Check if there are any valid moves
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        const piece = board[r][c];
        if (piece && piece.color === color) {
          const moves = this.getValidMoves({ ...piece, position: { row: r, col: c } }, board, gameState);
          if (moves.length > 0) return false;
        }
      }
    }
    return true;
  }

  getAllPieces(board: (Piece | null)[][], color?: PieceColor): Piece[] {
    const pieces: Piece[] = [];
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board[r].length; c++) {
        const piece = board[r][c];
        if (piece && (!color || piece.color === color)) {
          pieces.push({ ...piece, position: { row: r, col: c } });
        }
      }
    }
    return pieces;
  }
}
