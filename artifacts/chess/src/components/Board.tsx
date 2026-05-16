import { useState, useLayoutEffect, useRef } from 'react';
import { Square, Move } from 'chess.js';
import { pieceImg } from '@/lib/pieces';
import { BoardTheme } from '@/lib/themes';
import { AnimMove, PreMove, UseChessReturn } from '@/hooks/useChess';
import { EngineMove } from '@/hooks/useStockfish';

interface BoardProps {
  game: UseChessReturn;
  theme: BoardTheme;
  engineThinking: boolean;
  hint: EngineMove | null;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export default function Board({ game, theme, engineThinking, hint }: BoardProps) {
  const {
    chess, playerColor, boardFlipped, selectedSquare, hoveredSquare,
    validMoves, lastMove, animMove, preMove, inCheck,
    selectSquare, hoverSquare, doPlayerMove, setPreMove
  } = game;

  const boardRef = useRef<HTMLDivElement>(null);
  const [animStyles, setAnimStyles] = useState<{ x: number, y: number } | null>(null);

  const getSquareName = (r: number, c: number): Square => {
    const rank = boardFlipped ? 7 - r : r;
    const file = boardFlipped ? 7 - c : c;
    return `${FILES[file]}${RANKS[rank]}` as Square;
  };

  useLayoutEffect(() => {
    if (animMove && boardRef.current) {
      const squares = Array.from(boardRef.current.children);
      const fromEl = squares.find(el => el.getAttribute('data-square') === animMove.from) as HTMLElement;
      const toEl = squares.find(el => el.getAttribute('data-square') === animMove.to) as HTMLElement;
      if (fromEl && toEl) {
        const fromRect = fromEl.getBoundingClientRect();
        const toRect = toEl.getBoundingClientRect();
        setAnimStyles({ x: fromRect.left - toRect.left, y: fromRect.top - toRect.top });
        // After 1 frame, transition to 0,0
        requestAnimationFrame(() => {
          setAnimStyles({ x: 0, y: 0 });
        });
      }
    } else {
      setAnimStyles(null);
    }
  }, [animMove]);

  const handleDragStart = (e: React.DragEvent, sq: Square) => {
    e.dataTransfer.setData('text/plain', sq);
    selectSquare(sq);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetSq: Square) => {
    e.preventDefault();
    const sourceSq = e.dataTransfer.getData('text/plain') as Square;
    if (sourceSq !== targetSq) {
      const moves = chess.moves({ square: sourceSq, verbose: true }) as Move[];
      const isPromo = moves.some(m => m.to === targetSq && m.flags.includes('p'));
      
      if (engineThinking) {
        setPreMove(sourceSq, targetSq, isPromo ? 'q' : undefined);
      } else {
        if (isPromo) {
          selectSquare(targetSq); // Triggers promotion modal in hook logic
        } else {
          doPlayerMove(sourceSq, targetSq);
        }
      }
    }
  };

  const renderSquares = () => {
    const squares = [];
    const boardState = chess.board();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = getSquareName(r, c);
        const rankIdx = RANKS.indexOf(sq[1]);
        const fileIdx = FILES.indexOf(sq[0]);
        const piece = boardState[rankIdx][fileIdx];

        const isLight = (r + c) % 2 === 0;
        const bgColor = isLight ? theme.light : theme.dark;

        const isSelected = selectedSquare === sq;
        const isLastMove = lastMove?.from === sq || lastMove?.to === sq;
        const isPreMove = preMove?.from === sq || preMove?.to === sq;
        const isHint = hint?.from === sq || hint?.to === sq;
        const isKingInCheck = inCheck && piece?.type === 'k' && piece.color === chess.turn();
        
        const validMove = validMoves.find(m => m.to === sq);
        const isValid = !!validMove;
        const isCapture = validMove && (piece || validMove.flags.includes('e'));

        let overlayClass = '';
        if (isSelected) overlayClass = 'bg-yellow-400/50';
        else if (isPreMove) overlayClass = 'bg-purple-500/40';
        else if (isLastMove) overlayClass = 'bg-green-400/30';
        else if (isHint) overlayClass = 'bg-cyan-400/40';
        else if (isKingInCheck) overlayClass = 'bg-red-500/60';

        const isAnimTarget = animMove?.to === sq;
        const isAnimSource = animMove?.from === sq;

        squares.push(
          <div
            key={sq}
            data-square={sq}
            className="w-[72px] h-[72px] relative flex items-center justify-center select-none"
            style={{ backgroundColor: bgColor }}
            onClick={() => {
              if (engineThinking) {
                if (selectedSquare) {
                  const moves = chess.moves({ square: selectedSquare, verbose: true }) as Move[];
                  const promo = moves.some(m => m.to === sq && m.flags.includes('p'));
                  setPreMove(selectedSquare, sq, promo ? 'q' : undefined);
                } else {
                  selectSquare(sq);
                }
              } else {
                selectSquare(sq);
              }
            }}
            onMouseEnter={() => hoverSquare(sq)}
            onMouseLeave={() => hoverSquare(null)}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, sq)}
          >
            {overlayClass && <div className={`absolute inset-0 ${overlayClass}`} />}
            
            {isValid && !isCapture && (
              <div className="absolute w-4 h-4 rounded-full bg-black/20 z-10" />
            )}
            {isValid && isCapture && (
              <div className="absolute inset-0 border-4 border-black/20 rounded-full z-10 scale-90" />
            )}

            {(c === (boardFlipped ? 7 : 0)) && (
              <span className={`absolute top-1 left-1 text-xs font-semibold ${isLight ? 'text-black/50' : 'text-white/60'}`}>
                {sq[1]}
              </span>
            )}
            {(r === (boardFlipped ? 0 : 7)) && (
              <span className={`absolute bottom-0 right-1 text-xs font-semibold ${isLight ? 'text-black/50' : 'text-white/60'}`}>
                {sq[0]}
              </span>
            )}

            {piece && !isAnimSource && (
              <div
                draggable={piece.color === playerColor}
                onDragStart={(e) => handleDragStart(e, sq)}
                className={`w-full h-full bg-contain bg-center bg-no-repeat z-20 ${piece.color === playerColor ? 'cursor-grab active:cursor-grabbing' : ''}`}
                style={{
                  backgroundImage: `url(${pieceImg(piece.color, piece.type)})`,
                  transform: isAnimTarget && animStyles ? `translate(${animStyles.x}px, ${animStyles.y}px)` : 'none',
                  transition: isAnimTarget && animStyles && animStyles.x === 0 ? 'transform 300ms ease-out' : 'none'
                }}
              />
            )}
          </div>
        );
      }
    }
    return squares;
  };

  return (
    <div 
      ref={boardRef}
      className="grid grid-cols-8 grid-rows-8 border-[12px] border-[#2b2b2b] rounded-md shadow-2xl overflow-hidden"
      data-testid="chess-board"
    >
      {renderSquares()}
    </div>
  );
}