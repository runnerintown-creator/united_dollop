export type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';
export type PieceColor = 'white' | 'black';

export interface Position {
  row: number;
  col: number;
}

export interface Piece {
  type: PieceType;
  color: PieceColor;
  position: Position;
  hasMoved?: boolean;
}

export interface Move {
  from: Position;
  to: Position;
  piece: Piece;
  captured?: Piece;
  isEnPassant?: boolean;
  isCastling?: boolean;
  promotionType?: PieceType;
}

export interface GameState {
  board: (Piece | null)[][];
  currentPlayer: PieceColor;
  moveHistory: Move[];
  capturedPieces: Piece[];
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  enPassantTarget?: Position;
}

export interface ChessVariant {
  name: string;
  boardSize: { rows: number; cols: number };
  customRules?: {
    allowCastling?: boolean;
    allowEnPassant?: boolean;
    pawnDoubleMove?: boolean;
    customPieceMovement?: Record<PieceType, (piece: Piece, board: (Piece | null)[][]) => Position[]>;
  };
  customSetup?: (Piece | null)[][];
}
