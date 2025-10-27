import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Piece, Position } from './types';

interface ChessBoardProps {
  board: (Piece | null)[][];
  onSquareClick: (pos: Position) => void;
  selectedSquare: Position | null;
  validMoves: Position[];
}

export const ChessBoard3D: React.FC<ChessBoardProps> = ({
  board,
  onSquareClick,
  selectedSquare,
  validMoves,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.PerspectiveCamera>();
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const squareMeshesRef = useRef<THREE.Mesh[][]>([]);
  const pieceMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1a2e);
    sceneRef.current = scene;

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      60,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(4, 8, 10);
    camera.lookAt(3.5, 0, 3.5);
    cameraRef.current = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    const pointLight = new THREE.PointLight(0xffffff, 0.3);
    pointLight.position.set(-5, 5, -5);
    scene.add(pointLight);

    // Create board
    createBoard(scene, board.length, board[0].length);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Handle window resize
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // Mouse click handler
    const handleClick = (event: MouseEvent) => {
      if (!containerRef.current || !cameraRef.current || !sceneRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
      const intersects = raycasterRef.current.intersectObjects(
        squareMeshesRef.current.flat(),
        false
      );

      if (intersects.length > 0) {
        const mesh = intersects[0].object as THREE.Mesh;
        const userData = mesh.userData as { row: number; col: number };
        if (userData.row !== undefined && userData.col !== undefined) {
          onSquareClick({ row: userData.row, col: userData.col });
        }
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', handleClick);
      renderer.dispose();
      if (containerRef.current) {
        containerRef.current.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (!sceneRef.current) return;
    updatePieces(sceneRef.current, board);
  }, [board]);

  useEffect(() => {
    if (!sceneRef.current) return;
    highlightSquares(selectedSquare, validMoves);
  }, [selectedSquare, validMoves]);

  const createBoard = (scene: THREE.Scene, rows: number, cols: number) => {
    const squareSize = 1;
    const lightColor = 0xf0d9b5;
    const darkColor = 0xb58863;

    for (let row = 0; row < rows; row++) {
      squareMeshesRef.current[row] = [];
      for (let col = 0; col < cols; col++) {
        const isLight = (row + col) % 2 === 0;
        const geometry = new THREE.BoxGeometry(squareSize, 0.2, squareSize);
        const material = new THREE.MeshStandardMaterial({
          color: isLight ? lightColor : darkColor,
        });
        const square = new THREE.Mesh(geometry, material);
        square.position.set(col, -0.1, row);
        square.receiveShadow = true;
        square.userData = { row, col, originalColor: isLight ? lightColor : darkColor };
        scene.add(square);
        squareMeshesRef.current[row][col] = square;
      }
    }
  };

  const createPieceMesh = (piece: Piece): THREE.Group => {
    const group = new THREE.Group();
    const color = piece.color === 'white' ? 0xeeeeee : 0x333333;
    const material = new THREE.MeshStandardMaterial({ color });

    switch (piece.type) {
      case 'pawn':
        const pawnBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.2, 0.6, 16),
          material
        );
        pawnBody.position.y = 0.3;
        pawnBody.castShadow = true;
        const pawnTop = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 16, 16),
          material
        );
        pawnTop.position.y = 0.65;
        pawnTop.castShadow = true;
        group.add(pawnBody, pawnTop);
        break;

      case 'knight':
        const knightBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.3, 16),
          material
        );
        knightBase.position.y = 0.15;
        knightBase.castShadow = true;
        const knightHead = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.4, 0.3),
          material
        );
        knightHead.position.y = 0.5;
        knightHead.castShadow = true;
        group.add(knightBase, knightHead);
        break;

      case 'bishop':
        const bishopBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.25, 0.8, 16),
          material
        );
        bishopBody.position.y = 0.4;
        bishopBody.castShadow = true;
        const bishopTop = new THREE.Mesh(
          new THREE.ConeGeometry(0.15, 0.3, 16),
          material
        );
        bishopTop.position.y = 0.95;
        bishopTop.castShadow = true;
        group.add(bishopBody, bishopTop);
        break;

      case 'rook':
        const rookBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.6, 4),
          material
        );
        rookBody.position.y = 0.3;
        rookBody.castShadow = true;
        const rookTop = new THREE.Mesh(
          new THREE.BoxGeometry(0.35, 0.2, 0.35),
          material
        );
        rookTop.position.y = 0.7;
        rookTop.castShadow = true;
        group.add(rookBody, rookTop);
        break;

      case 'queen':
        const queenBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.3, 0.8, 16),
          material
        );
        queenBody.position.y = 0.4;
        queenBody.castShadow = true;
        const queenTop = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 16, 16),
          material
        );
        queenTop.position.y = 0.9;
        queenTop.castShadow = true;
        const queenCrown = new THREE.Mesh(
          new THREE.ConeGeometry(0.1, 0.2, 8),
          material
        );
        queenCrown.position.y = 1.1;
        queenCrown.castShadow = true;
        group.add(queenBody, queenTop, queenCrown);
        break;

      case 'king':
        const kingBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.3, 0.9, 16),
          material
        );
        kingBody.position.y = 0.45;
        kingBody.castShadow = true;
        const kingCross1 = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 0.05, 0.05),
          material
        );
        kingCross1.position.y = 1.0;
        kingCross1.castShadow = true;
        const kingCross2 = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.3, 0.05),
          material
        );
        kingCross2.position.y = 1.0;
        kingCross2.castShadow = true;
        group.add(kingBody, kingCross1, kingCross2);
        break;
    }

    return group;
  };

  const updatePieces = (scene: THREE.Scene, board: (Piece | null)[][]) => {
    const newPiecesMap = new Map<string, THREE.Group>();

    // Remove old pieces that are no longer on the board
    pieceMeshesRef.current.forEach((mesh, key) => {
      scene.remove(mesh);
    });
    pieceMeshesRef.current.clear();

    // Add current pieces
    for (let row = 0; row < board.length; row++) {
      for (let col = 0; col < board[row].length; col++) {
        const piece = board[row][col];
        if (piece) {
          const key = `${row}-${col}`;
          const mesh = createPieceMesh(piece);
          mesh.position.set(col, 0, row);
          scene.add(mesh);
          newPiecesMap.set(key, mesh);
        }
      }
    }

    pieceMeshesRef.current = newPiecesMap;
  };

  const highlightSquares = (selected: Position | null, valid: Position[]) => {
    // Reset all squares to original colors
    squareMeshesRef.current.forEach((row) => {
      row.forEach((square) => {
        const material = square.material as THREE.MeshStandardMaterial;
        material.color.setHex(square.userData.originalColor);
      });
    });

    // Highlight selected square
    if (selected) {
      const square = squareMeshesRef.current[selected.row]?.[selected.col];
      if (square) {
        const material = square.material as THREE.MeshStandardMaterial;
        material.color.setHex(0xffff00);
      }
    }

    // Highlight valid moves
    valid.forEach((pos) => {
      const square = squareMeshesRef.current[pos.row]?.[pos.col];
      if (square) {
        const material = square.material as THREE.MeshStandardMaterial;
        material.color.setHex(0x90ee90);
      }
    });
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: '600px',
        position: 'relative',
      }}
    />
  );
};
