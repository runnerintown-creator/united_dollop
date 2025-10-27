import { ChessEngine } from './chessEngine';
import { GameState, Piece, Position, PieceType, PieceColor } from './types';

export class ChessAI {
  private engine: ChessEngine;
  private maxDepth: number;
  private pieceValues: Record<PieceType, number> = {
    pawn: 100,
    knight: 320,
    bishop: 330,
    rook: 500,
    queen: 900,
    king: 20000,
  };

  private positionBonuses: Record<PieceType, number[][]> = {
    pawn: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [50, 50, 50, 50, 50, 50, 50, 50],
      [10, 10, 20, 30, 30, 20, 10, 10],
      [5, 5, 10, 25, 25, 10, 5, 5],
      [0, 0, 0, 20, 20, 0, 0, 0],
      [5, -5, -10, 0, 0, -10, -5, 5],
      [5, 10, 10, -20, -20, 10, 10, 5],
      [0, 0, 0, 0, 0, 0, 0, 0],
    ],
    knight: [
      [-50, -40, -30, -30, -30, -30, -40, -50],
      [-40, -20, 0, 0, 0, 0, -20, -40],
      [-30, 0, 10, 15, 15, 10, 0, -30],
      [-30, 5, 15, 20, 20, 15, 5, -30],
      [-30, 0, 15, 20, 20, 15, 0, -30],
      [-30, 5, 10, 15, 15, 10, 5, -30],
      [-40, -20, 0, 5, 5, 0, -20, -40],
      [-50, -40, -30, -30, -30, -30, -40, -50],
    ],
    bishop: [
      [-20, -10, -10, -10, -10, -10, -10, -20],
      [-10, 0, 0, 0, 0, 0, 0, -10],
      [-10, 0, 5, 10, 10, 5, 0, -10],
      [-10, 5, 5, 10, 10, 5, 5, -10],
      [-10, 0, 10, 10, 10, 10, 0, -10],
      [-10, 10, 10, 10, 10, 10, 10, -10],
      [-10, 5, 0, 0, 0, 0, 5, -10],
      [-20, -10, -10, -10, -10, -10, -10, -20],
    ],
    rook: [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [5, 10, 10, 10, 10, 10, 10, 5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [-5, 0, 0, 0, 0, 0, 0, -5],
      [0, 0, 0, 5, 5, 0, 0, 0],
    ],
    queen: [
      [-20, -10, -10, -5, -5, -10, -10, -20],
      [-10, 0, 0, 0, 0, 0, 0, -10],
      [-10, 0, 5, 5, 5, 5, 0, -10],
      [-5, 0, 5, 5, 5, 5, 0, -5],
      [0, 0, 5, 5, 5, 5, 0, -5],
      [-10, 5, 5, 5, 5, 5, 0, -10],
      [-10, 0, 5, 0, 0, 0, 0, -10],
      [-20, -10, -10, -5, -5, -10, -10, -20],
    ],
    king: [
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-30, -40, -40, -50, -50, -40, -40, -30],
      [-20, -30, -30, -40, -40, -30, -30, -20],
      [-10, -20, -20, -20, -20, -20, -20, -10],
      [20, 20, 0, 0, 0, 0, 20, 20],
      [20, 30, 10, 0, 0, 10, 30, 20],
    ],
  };

  constructor(engine: ChessEngine, difficulty: 'easy' | 'medium' | 'hard' = 'medium') {
    this.engine = engine;
    this.maxDepth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
  }

  setDifficulty(difficulty: 'easy' | 'medium' | 'hard') {
    this.maxDepth = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
  }

  getBestMove(gameState: GameState): { from: Position; to: Position } | null {
    let bestMove: { from: Position; to: Position } | null = null;
    let bestScore = -Infinity;
    const color = gameState.currentPlayer;

    const pieces = this.engine.getAllPieces(gameState.board, color);

    for (const piece of pieces) {
      const validMoves = this.engine.getValidMoves(piece, gameState.board, gameState);

      for (const move of validMoves) {
        const newState = this.engine.makeMove(gameState, piece.position, move);
        if (!newState) continue;

        const score = this.minimax(newState, this.maxDepth - 1, -Infinity, Infinity, false, color);

        if (score > bestScore) {
          bestScore = score;
          bestMove = { from: piece.position, to: move };
        }
      }
    }

    return bestMove;
  }

  private minimax(
    gameState: GameState,
    depth: number,
    alpha: number,
    beta: number,
    maximizingPlayer: boolean,
    aiColor: PieceColor
  ): number {
    if (depth === 0 || gameState.isCheckmate || gameState.isStalemate) {
      return this.evaluateBoard(gameState, aiColor);
    }

    const currentColor = gameState.currentPlayer;
    const pieces = this.engine.getAllPieces(gameState.board, currentColor);

    if (maximizingPlayer) {
      let maxEval = -Infinity;

      for (const piece of pieces) {
        const validMoves = this.engine.getValidMoves(piece, gameState.board, gameState);

        for (const move of validMoves) {
          const newState = this.engine.makeMove(gameState, piece.position, move);
          if (!newState) continue;

          const evaluation = this.minimax(newState, depth - 1, alpha, beta, false, aiColor);
          maxEval = Math.max(maxEval, evaluation);
          alpha = Math.max(alpha, evaluation);

          if (beta <= alpha) break;
        }
        if (beta <= alpha) break;
      }

      return maxEval;
    } else {
      let minEval = Infinity;

      for (const piece of pieces) {
        const validMoves = this.engine.getValidMoves(piece, gameState.board, gameState);

        for (const move of validMoves) {
          const newState = this.engine.makeMove(gameState, piece.position, move);
          if (!newState) continue;

          const evaluation = this.minimax(newState, depth - 1, alpha, beta, true, aiColor);
          minEval = Math.min(minEval, evaluation);
          beta = Math.min(beta, evaluation);

          if (beta <= alpha) break;
        }
        if (beta <= alpha) break;
      }

      return minEval;
    }
  }

  private evaluateBoard(gameState: GameState, aiColor: PieceColor): number {
    if (gameState.isCheckmate) {
      return gameState.currentPlayer === aiColor ? -Infinity : Infinity;
    }

    if (gameState.isStalemate) {
      return 0;
    }

    let score = 0;

    // Material and position evaluation
    for (let row = 0; row < gameState.board.length; row++) {
      for (let col = 0; col < gameState.board[row].length; col++) {
        const piece = gameState.board[row][col];
        if (!piece) continue;

        const pieceValue = this.pieceValues[piece.type];
        const positionBonus = this.getPositionBonus(piece, row, col);
        const totalValue = pieceValue + positionBonus;

        if (piece.color === aiColor) {
          score += totalValue;
        } else {
          score -= totalValue;
        }
      }
    }

    // Bonus for check
    if (gameState.isCheck) {
      score += gameState.currentPlayer === aiColor ? -50 : 50;
    }

    // Mobility bonus (number of possible moves)
    const aiPieces = this.engine.getAllPieces(gameState.board, aiColor);
    const opponentColor = aiColor === 'white' ? 'black' : 'white';
    const opponentPieces = this.engine.getAllPieces(gameState.board, opponentColor);

    let aiMobility = 0;
    let opponentMobility = 0;

    for (const piece of aiPieces) {
      aiMobility += this.engine.getValidMoves(piece, gameState.board, gameState).length;
    }

    for (const piece of opponentPieces) {
      opponentMobility += this.engine.getValidMoves(piece, gameState.board, gameState).length;
    }

    score += (aiMobility - opponentMobility) * 10;

    return score;
  }

  private getPositionBonus(piece: Piece, row: number, col: number): number {
    const table = this.positionBonuses[piece.type];
    if (!table || row >= 8 || col >= 8) return 0;

    // Flip the table for black pieces
    const tableRow = piece.color === 'white' ? 7 - row : row;
    return table[tableRow][col];
  }
}
