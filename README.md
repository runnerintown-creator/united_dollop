# 3D Chess with AI

A beautiful 3D chess application with a smart AI opponent and support for multiple chess variants. Built with React, TypeScript, and Three.js.

## Features

### Core Features
- **3D Visualization**: Full 3D chess board with interactive pieces rendered using Three.js
- **Smart AI Opponent**: AI powered by minimax algorithm with alpha-beta pruning
- **Multiple Difficulty Levels**: Easy, Medium, and Hard AI difficulty settings
- **Custom Chess Variants**: Play different chess variants including:
  - Standard Chess (8x8)
  - Mini Chess (5x5)
  - Rapid Chess (No Castling)
  - Pawns & Kings Only
  - Horde (White has only pawns vs full black army)

### Game Modes
- **Player vs AI**: Play against the computer
- **Player vs Player**: Play locally with a friend

### Game Features
- Move validation with visual highlighting
- Check and checkmate detection
- Stalemate detection
- En passant support
- Castling support
- Move history tracking
- Captured pieces display
- Undo move functionality
- Chess notation display

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd united_dollop
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## How to Play

1. **Select Game Mode**: Choose between Player vs AI or Player vs Player
2. **Choose a Variant**: Select from the available chess variants
3. **Configure AI** (if playing vs AI):
   - Choose difficulty level (Easy/Medium/Hard)
   - Select which color you want to play as
4. **Make Moves**: Click on a piece to select it, then click on a valid square to move
5. **Track Progress**: View move history, captured pieces, and game status in the sidebar

## Game Controls

- **New Game**: Start a fresh game with current settings
- **Undo Move**: Take back the last move (or last 2 moves in AI mode)
- **Select Piece**: Click on a piece to see valid moves (highlighted in green)
- **Make Move**: Click on a highlighted square to move the selected piece

## Chess Variants

### Standard Chess
Classic 8x8 chess with all standard rules including castling and en passant.

### Mini Chess (5x5)
A faster version played on a 5x5 board with reduced pieces. No castling or pawn double moves.

### Rapid Chess
Standard chess without castling ability, for faster-paced games.

### Pawns & Kings Only
Strategic variant with only pawns and kings. Focus on pawn structure and king positioning.

### Horde
Asymmetric variant where White has 32 pawns against Black's standard army. White wins by checkmating the black king.

## AI Implementation

The AI uses:
- **Minimax algorithm** with alpha-beta pruning for efficient move searching
- **Position evaluation** based on:
  - Material value (piece worth)
  - Positional bonuses (piece placement)
  - Mobility (number of available moves)
  - King safety
  - Check/checkmate detection

Difficulty levels:
- **Easy**: 2-ply search depth
- **Medium**: 3-ply search depth
- **Hard**: 4-ply search depth

## Technology Stack

- **React**: UI framework
- **TypeScript**: Type-safe JavaScript
- **Three.js**: 3D graphics rendering
- **Vite**: Build tool and dev server

## Project Structure

```
src/
├── types.ts           # TypeScript type definitions
├── chessEngine.ts     # Chess game logic and rules
├── chessAI.ts         # AI implementation with minimax
├── variants.ts        # Chess variant definitions
├── ChessBoard3D.tsx   # 3D board rendering component
├── App.tsx            # Main application component
├── App.css            # Application styles
└── main.tsx           # Application entry point
```

## Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

## License

MIT License