import { ChessVariant, Piece } from './types';

export const CHESS_VARIANTS: Record<string, ChessVariant> = {
  standard: {
    name: 'Standard Chess',
    boardSize: { rows: 8, cols: 8 },
    customRules: {
      allowCastling: true,
      allowEnPassant: true,
      pawnDoubleMove: true,
    },
  },

  mini: {
    name: 'Mini Chess (5x5)',
    boardSize: { rows: 5, cols: 5 },
    customRules: {
      allowCastling: false,
      allowEnPassant: false,
      pawnDoubleMove: false,
    },
    customSetup: [
      [
        { type: 'rook', color: 'black', position: { row: 0, col: 0 } },
        { type: 'knight', color: 'black', position: { row: 0, col: 1 } },
        { type: 'king', color: 'black', position: { row: 0, col: 2 } },
        { type: 'knight', color: 'black', position: { row: 0, col: 3 } },
        { type: 'rook', color: 'black', position: { row: 0, col: 4 } },
      ],
      [
        { type: 'pawn', color: 'black', position: { row: 1, col: 0 } },
        { type: 'pawn', color: 'black', position: { row: 1, col: 1 } },
        { type: 'pawn', color: 'black', position: { row: 1, col: 2 } },
        { type: 'pawn', color: 'black', position: { row: 1, col: 3 } },
        { type: 'pawn', color: 'black', position: { row: 1, col: 4 } },
      ],
      [null, null, null, null, null],
      [
        { type: 'pawn', color: 'white', position: { row: 3, col: 0 } },
        { type: 'pawn', color: 'white', position: { row: 3, col: 1 } },
        { type: 'pawn', color: 'white', position: { row: 3, col: 2 } },
        { type: 'pawn', color: 'white', position: { row: 3, col: 3 } },
        { type: 'pawn', color: 'white', position: { row: 3, col: 4 } },
      ],
      [
        { type: 'rook', color: 'white', position: { row: 4, col: 0 } },
        { type: 'knight', color: 'white', position: { row: 4, col: 1 } },
        { type: 'king', color: 'white', position: { row: 4, col: 2 } },
        { type: 'knight', color: 'white', position: { row: 4, col: 3 } },
        { type: 'rook', color: 'white', position: { row: 4, col: 4 } },
      ],
    ],
  },

  rapid: {
    name: 'Rapid Chess (No Castling)',
    boardSize: { rows: 8, cols: 8 },
    customRules: {
      allowCastling: false,
      allowEnPassant: true,
      pawnDoubleMove: true,
    },
  },

  pawnsOnly: {
    name: 'Pawns & Kings Only',
    boardSize: { rows: 8, cols: 8 },
    customRules: {
      allowCastling: false,
      allowEnPassant: true,
      pawnDoubleMove: true,
    },
    customSetup: (() => {
      const board: (Piece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));

      // Black pieces
      board[0][4] = { type: 'king', color: 'black', position: { row: 0, col: 4 } };
      for (let col = 0; col < 8; col++) {
        board[1][col] = { type: 'pawn', color: 'black', position: { row: 1, col } };
      }

      // White pieces
      board[7][4] = { type: 'king', color: 'white', position: { row: 7, col: 4 } };
      for (let col = 0; col < 8; col++) {
        board[6][col] = { type: 'pawn', color: 'white', position: { row: 6, col } };
      }

      return board;
    })(),
  },

  horde: {
    name: 'Horde (White has only pawns)',
    boardSize: { rows: 8, cols: 8 },
    customRules: {
      allowCastling: false,
      allowEnPassant: true,
      pawnDoubleMove: true,
    },
    customSetup: (() => {
      const board: (Piece | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));

      // Black pieces (normal setup)
      const backRow = ['rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook'] as const;
      for (let col = 0; col < 8; col++) {
        board[0][col] = { type: backRow[col], color: 'black', position: { row: 0, col } };
        board[1][col] = { type: 'pawn', color: 'black', position: { row: 1, col } };
      }

      // White pieces (all pawns)
      for (let col = 0; col < 8; col++) {
        board[7][col] = { type: 'pawn', color: 'white', position: { row: 7, col } };
        board[6][col] = { type: 'pawn', color: 'white', position: { row: 6, col } };
        board[5][col] = { type: 'pawn', color: 'white', position: { row: 5, col } };
        board[4][col] = { type: 'pawn', color: 'white', position: { row: 4, col } };
      }

      return board;
    })(),
  },
};

export function getVariantNames(): string[] {
  return Object.keys(CHESS_VARIANTS);
}

export function getVariant(name: string): ChessVariant {
  return CHESS_VARIANTS[name] || CHESS_VARIANTS.standard;
}
