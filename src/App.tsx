import React, { useState, useEffect } from 'react';
import { ChessBoard3D } from './ChessBoard3D';
import { ChessEngine } from './chessEngine';
import { ChessAI } from './chessAI';
import { GameState, Position } from './types';
import { getVariant, getVariantNames, CHESS_VARIANTS } from './variants';
import './App.css';

export const App: React.FC = () => {
  const [variantName, setVariantName] = useState('standard');
  const [engine, setEngine] = useState(() => new ChessEngine(getVariant('standard')));
  const [ai, setAi] = useState(() => new ChessAI(new ChessEngine(getVariant('standard')), 'medium'));
  const [gameState, setGameState] = useState<GameState>(() => engine.createInitialState());
  const [selectedSquare, setSelectedSquare] = useState<Position | null>(null);
  const [validMoves, setValidMoves] = useState<Position[]>([]);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [playerColor, setPlayerColor] = useState<'white' | 'black'>('white');
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [gameMode, setGameMode] = useState<'pvp' | 'pve'>('pve');

  useEffect(() => {
    const newEngine = new ChessEngine(getVariant(variantName));
    const newAi = new ChessAI(new ChessEngine(getVariant(variantName)), difficulty);
    setEngine(newEngine);
    setAi(newAi);
    setGameState(newEngine.createInitialState());
    setSelectedSquare(null);
    setValidMoves([]);
  }, [variantName]);

  useEffect(() => {
    ai.setDifficulty(difficulty);
  }, [difficulty]);

  useEffect(() => {
    if (
      gameMode === 'pve' &&
      gameState.currentPlayer !== playerColor &&
      !gameState.isCheckmate &&
      !gameState.isStalemate &&
      !isAIThinking
    ) {
      setIsAIThinking(true);
      // Small delay to make AI move visible
      setTimeout(() => {
        const aiMove = ai.getBestMove(gameState);
        if (aiMove) {
          const newState = engine.makeMove(gameState, aiMove.from, aiMove.to);
          if (newState) {
            setGameState(newState);
          }
        }
        setIsAIThinking(false);
      }, 500);
    }
  }, [gameState, playerColor, gameMode, isAIThinking]);

  const handleSquareClick = (pos: Position) => {
    if (gameState.isCheckmate || gameState.isStalemate) return;
    if (gameMode === 'pve' && gameState.currentPlayer !== playerColor) return;

    const clickedPiece = engine.getPieceAt(gameState.board, pos);

    if (selectedSquare) {
      // Try to make a move
      const isValidMove = validMoves.some(m => m.row === pos.row && m.col === pos.col);

      if (isValidMove) {
        const newState = engine.makeMove(gameState, selectedSquare, pos);
        if (newState) {
          setGameState(newState);
          setSelectedSquare(null);
          setValidMoves([]);
        }
      } else if (clickedPiece && clickedPiece.color === gameState.currentPlayer) {
        // Select a different piece
        setSelectedSquare(pos);
        const moves = engine.getValidMoves(clickedPiece, gameState.board, gameState);
        setValidMoves(moves);
      } else {
        // Deselect
        setSelectedSquare(null);
        setValidMoves([]);
      }
    } else {
      // Select a piece
      if (clickedPiece && clickedPiece.color === gameState.currentPlayer) {
        setSelectedSquare(pos);
        const moves = engine.getValidMoves(clickedPiece, gameState.board, gameState);
        setValidMoves(moves);
      }
    }
  };

  const handleNewGame = () => {
    const newEngine = new ChessEngine(getVariant(variantName));
    setEngine(newEngine);
    setGameState(newEngine.createInitialState());
    setSelectedSquare(null);
    setValidMoves([]);
    setIsAIThinking(false);
  };

  const handleUndoMove = () => {
    if (gameState.moveHistory.length === 0) return;

    const moveCount = gameMode === 'pve' ? 2 : 1; // Undo 2 moves in PvE to undo both player and AI
    let currentState = gameState;

    for (let i = 0; i < moveCount && currentState.moveHistory.length > 0; i++) {
      // Recreate game state by replaying all moves except the last one
      const newEngine = new ChessEngine(getVariant(variantName));
      let newState = newEngine.createInitialState();

      const movesToReplay = currentState.moveHistory.slice(0, -1);
      for (const move of movesToReplay) {
        const nextState = newEngine.makeMove(newState, move.from, move.to);
        if (nextState) {
          newState = nextState;
        }
      }

      currentState = newState;
    }

    setGameState(currentState);
    setSelectedSquare(null);
    setValidMoves([]);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>3D Chess with AI</h1>
        <p className="subtitle">Play chess in 3D with custom variants and smart AI opponent</p>
      </div>

      <div className="main-content">
        <div className="sidebar">
          <div className="panel">
            <h2>Game Settings</h2>

            <div className="setting-group">
              <label>Game Mode</label>
              <select
                value={gameMode}
                onChange={(e) => {
                  setGameMode(e.target.value as 'pvp' | 'pve');
                  handleNewGame();
                }}
              >
                <option value="pve">Player vs AI</option>
                <option value="pvp">Player vs Player</option>
              </select>
            </div>

            <div className="setting-group">
              <label>Chess Variant</label>
              <select value={variantName} onChange={(e) => setVariantName(e.target.value)}>
                {getVariantNames().map((name) => (
                  <option key={name} value={name}>
                    {CHESS_VARIANTS[name].name}
                  </option>
                ))}
              </select>
            </div>

            {gameMode === 'pve' && (
              <>
                <div className="setting-group">
                  <label>AI Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div className="setting-group">
                  <label>Play as</label>
                  <select
                    value={playerColor}
                    onChange={(e) => {
                      setPlayerColor(e.target.value as 'white' | 'black');
                      handleNewGame();
                    }}
                  >
                    <option value="white">White</option>
                    <option value="black">Black</option>
                  </select>
                </div>
              </>
            )}

            <div className="button-group">
              <button onClick={handleNewGame} className="btn-primary">
                New Game
              </button>
              <button
                onClick={handleUndoMove}
                className="btn-secondary"
                disabled={gameState.moveHistory.length === 0}
              >
                Undo Move
              </button>
            </div>
          </div>

          <div className="panel">
            <h2>Game Status</h2>
            <div className="status-info">
              <div className="status-item">
                <span className="status-label">Current Turn:</span>
                <span className={`status-value ${gameState.currentPlayer}`}>
                  {gameState.currentPlayer.toUpperCase()}
                </span>
              </div>

              {isAIThinking && (
                <div className="status-item">
                  <span className="status-value thinking">AI is thinking...</span>
                </div>
              )}

              {gameState.isCheck && !gameState.isCheckmate && (
                <div className="status-item alert">
                  <span className="status-value">CHECK!</span>
                </div>
              )}

              {gameState.isCheckmate && (
                <div className="status-item alert">
                  <span className="status-value">
                    CHECKMATE! {gameState.currentPlayer === 'white' ? 'Black' : 'White'} wins!
                  </span>
                </div>
              )}

              {gameState.isStalemate && (
                <div className="status-item alert">
                  <span className="status-value">STALEMATE! It's a draw!</span>
                </div>
              )}

              <div className="status-item">
                <span className="status-label">Moves:</span>
                <span className="status-value">{gameState.moveHistory.length}</span>
              </div>
            </div>
          </div>

          <div className="panel">
            <h2>Captured Pieces</h2>
            <div className="captured-pieces">
              <div className="captured-group">
                <h3>White</h3>
                <div className="pieces-list">
                  {gameState.capturedPieces
                    .filter((p) => p.color === 'white')
                    .map((p, i) => (
                      <span key={i} className="captured-piece">
                        {getPieceSymbol(p.type, p.color)}
                      </span>
                    ))}
                </div>
              </div>
              <div className="captured-group">
                <h3>Black</h3>
                <div className="pieces-list">
                  {gameState.capturedPieces
                    .filter((p) => p.color === 'black')
                    .map((p, i) => (
                      <span key={i} className="captured-piece">
                        {getPieceSymbol(p.type, p.color)}
                      </span>
                    ))}
                </div>
              </div>
            </div>
          </div>

          <div className="panel">
            <h2>Move History</h2>
            <div className="move-history">
              {gameState.moveHistory.map((move, i) => (
                <div key={i} className="move-item">
                  {Math.floor(i / 2) + 1}. {i % 2 === 0 ? '' : '...'}
                  {getPieceSymbol(move.piece.type, move.piece.color)}
                  {posToChessNotation(move.from)} → {posToChessNotation(move.to)}
                  {move.captured ? ` x${getPieceSymbol(move.captured.type, move.captured.color)}` : ''}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="board-container">
          <ChessBoard3D
            board={gameState.board}
            onSquareClick={handleSquareClick}
            selectedSquare={selectedSquare}
            validMoves={validMoves}
          />
        </div>
      </div>
    </div>
  );
};

function getPieceSymbol(type: string, color: string): string {
  const symbols: Record<string, Record<string, string>> = {
    white: { king: '♔', queen: '♕', rook: '♖', bishop: '♗', knight: '♘', pawn: '♙' },
    black: { king: '♚', queen: '♛', rook: '♜', bishop: '♝', knight: '♞', pawn: '♟' },
  };
  return symbols[color]?.[type] || '?';
}

function posToChessNotation(pos: Position): string {
  return `${String.fromCharCode(97 + pos.col)}${8 - pos.row}`;
}
