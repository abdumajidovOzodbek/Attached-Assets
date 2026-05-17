import { useState, useCallback, useRef, useEffect } from 'react';
import { Chess } from 'chess.js';
import type { Move, Square, PieceSymbol, Color } from 'chess.js';
import { PIECE_VALUES } from '@/lib/pieces';
import { detectOpening } from '@/lib/openings';
import { playMoveSound, playGameOverSound } from '@/lib/sounds';
import type { EngineMove } from '@/hooks/useStockfish';

export interface CapturedPieces {
  byWhite: PieceSymbol[];  // pieces white has captured (black pieces)
  byBlack: PieceSymbol[];  // pieces black has captured (white pieces)
}

export interface AnimMove {
  from: Square;
  to: Square;
}

export interface PreMove {
  from: Square;
  to: Square;
  promotion?: string;
}

export interface UseChessReturn {
  chess: Chess;
  playerColor: Color;
  boardFlipped: boolean;
  selectedSquare: Square | null;
  hoveredSquare: Square | null;
  validMoves: Move[];
  lastMove: { from: Square; to: Square } | null;
  animMove: AnimMove | null;
  preMove: PreMove | null;
  captured: CapturedPieces;
  openingName: string | null;
  pendingPromotion: { from: Square; to: Square } | null;
  isGameOver: boolean;
  gameResult: string;
  inCheck: boolean;
  materialScore: number; // positive = player is ahead

  selectSquare: (sq: Square) => void;
  hoverSquare: (sq: Square | null) => void;
  doPlayerMove: (from: Square, to: Square, promotion?: string) => boolean;
  doEngineMove: (move: EngineMove) => boolean;
  setPreMove: (from: Square, to: Square, promotion?: string) => void;
  clearPreMove: () => void;
  cancelPromotion: () => void;
  completePromotion: (piece: string) => void;
  startNewGame: (color: Color) => void;
  undoMove: () => void;
  flipBoard: () => void;
}

function buildGameResult(chess: Chess, playerColor: Color): string {
  if (chess.isCheckmate()) {
    return chess.turn() === playerColor ? 'Checkmate — You lose.' : 'Checkmate — You win!';
  }
  if (chess.isStalemate())            return 'Stalemate — Draw.';
  if (chess.isInsufficientMaterial()) return 'Insufficient material — Draw.';
  if (chess.isThreefoldRepetition())  return 'Threefold repetition — Draw.';
  if (chess.isDraw())                 return 'Draw by rule.';
  return '';
}

function extractCaptures(chess: Chess): CapturedPieces {
  const byWhite: PieceSymbol[] = [];
  const byBlack: PieceSymbol[] = [];
  chess.history({ verbose: true }).forEach(m => {
    if (m.captured) {
      if (m.color === 'w') byWhite.push(m.captured as PieceSymbol);
      else                 byBlack.push(m.captured as PieceSymbol);
    }
  });
  byWhite.sort((a, b) => (PIECE_VALUES[b] ?? 0) - (PIECE_VALUES[a] ?? 0));
  byBlack.sort((a, b) => (PIECE_VALUES[b] ?? 0) - (PIECE_VALUES[a] ?? 0));
  return { byWhite, byBlack };
}

function calcMaterial(chess: Chess, playerColor: Color): number {
  let score = 0;
  chess.board().flat().forEach(sq => {
    if (!sq) return;
    const v = PIECE_VALUES[sq.type] ?? 0;
    if (sq.color === playerColor) score += v;
    else score -= v;
  });
  return score;
}

export function useChess(): UseChessReturn {
  const chessRef            = useRef(new Chess());
  const [, forceRender]     = useState(0);
  const rerender = () => forceRender(n => n + 1);

  const [playerColor, setPlayerColor]     = useState<Color>('w');
  const [boardFlipped, setBoardFlipped]   = useState(false);
  const [selectedSquare, setSelected]     = useState<Square | null>(null);
  const [hoveredSquare, setHovered]       = useState<Square | null>(null);
  const [validMoves, setValidMoves]       = useState<Move[]>([]);
  const [lastMove, setLastMove]           = useState<{ from: Square; to: Square } | null>(null);
  const [animMove, setAnimMove]           = useState<AnimMove | null>(null);
  const [preMove, setPreMoveState]        = useState<PreMove | null>(null);
  const [captured, setCaptured]           = useState<CapturedPieces>({ byWhite: [], byBlack: [] });
  const [openingName, setOpeningName]     = useState<string | null>(null);
  const [pendingPromotion, setPromotion]  = useState<{ from: Square; to: Square } | null>(null);
  const [isGameOver, setIsGameOver]       = useState(false);
  const [gameResult, setGameResult]       = useState('');
  const [inCheck, setInCheck]             = useState(false);
  const [materialScore, setMaterial]      = useState(0);

  const updateDerivedState = useCallback((chess: Chess, pc: Color) => {
    setCaptured(extractCaptures(chess));
    setOpeningName(detectOpening(chess.history()));
    setIsGameOver(chess.isGameOver());
    setGameResult(buildGameResult(chess, pc));
    setInCheck(chess.isCheck());
    setMaterial(calcMaterial(chess, pc));
    rerender();
  }, []);

  const selectSquare = useCallback((sq: Square) => {
    const chess = chessRef.current;
    if (chess.isGameOver() || chess.turn() !== playerColor) return;

    const piece = chess.get(sq);
    if (piece && piece.color === playerColor) {
      setSelected(sq);
      setValidMoves(chess.moves({ square: sq, verbose: true }) as Move[]);
      return;
    }

    const vm = validMoves.find(m => m.to === sq);
    if (vm && selectedSquare) {
      if (vm.flags.includes('p')) {
        setPromotion({ from: selectedSquare, to: sq });
        setSelected(null);
        setValidMoves([]);
      } else {
        doPlayerMove(selectedSquare, sq);
      }
      return;
    }

    setSelected(null);
    setValidMoves([]);
  }, [playerColor, selectedSquare, validMoves]);

  const hoverSquare = useCallback((sq: Square | null) => {
    setHovered(sq);
    // Show hover moves only when no square selected
    if (sq && !selectedSquare) {
      const chess = chessRef.current;
      if (chess.turn() !== playerColor) return;
      const piece = chess.get(sq);
      if (piece && piece.color === playerColor) {
        setValidMoves(chess.moves({ square: sq, verbose: true }) as Move[]);
        return;
      }
    }
    if (!selectedSquare) setValidMoves([]);
  }, [playerColor, selectedSquare]);

  const doPlayerMove = useCallback((from: Square, to: Square, promotion?: string): boolean => {
    const chess = chessRef.current;
    const moveObj: { from: Square; to: Square; promotion?: string } = { from, to };
    if (promotion) moveObj.promotion = promotion;
    let result;
    try { result = chess.move(moveObj); } catch { return false; }
    if (!result) return false;

    playMoveSound(!!result.captured);
    if (chess.isGameOver()) playGameOverSound();

    setLastMove({ from, to });
    setSelected(null);
    setValidMoves([]);
    setPromotion(null);
    setPreMoveState(null);
    updateDerivedState(chess, playerColor);
    return true;
  }, [playerColor, updateDerivedState]);

  const doEngineMove = useCallback((move: EngineMove): boolean => {
    const chess = chessRef.current;
    const moveObj: { from: string; to: string; promotion?: string } = {
      from: move.from, to: move.to,
    };
    if (move.promotion) moveObj.promotion = move.promotion;
    let result;
    try { result = chess.move(moveObj); } catch { return false; }
    if (!result) return false;

    playMoveSound(!!result.captured);
    if (chess.isGameOver()) playGameOverSound();

    setAnimMove({ from: move.from as Square, to: move.to as Square });
    setLastMove({ from: move.from as Square, to: move.to as Square });
    setTimeout(() => setAnimMove(null), 350);

    updateDerivedState(chess, playerColor);
    return true;
  }, [playerColor, updateDerivedState]);

  // Execute pre-move after the engine responds
  const preMoveRef = useRef<PreMove | null>(null);
  preMoveRef.current = preMove;

  const executePremove = useCallback(() => {
    const pm = preMoveRef.current;
    if (!pm) return;
    setPreMoveState(null);
    const chess = chessRef.current;
    // Only execute if the pre-move is legal from the new position
    const moves = chess.moves({ verbose: true }) as Move[];
    const legal = moves.find(m => m.from === pm.from && m.to === pm.to);
    if (legal) {
      setTimeout(() => doPlayerMove(pm.from, pm.to, pm.promotion), 50);
    }
  }, [doPlayerMove]);

  const doEngineMoveAndPremove = useCallback((move: EngineMove): boolean => {
    const ok = doEngineMove(move);
    if (ok) executePremove();
    return ok;
  }, [doEngineMove, executePremove]);

  const setPreMove = useCallback((from: Square, to: Square, promotion?: string) => {
    setPreMoveState({ from, to, promotion });
    setSelected(null);
    setValidMoves([]);
  }, []);

  const clearPreMove = useCallback(() => setPreMoveState(null), []);

  const cancelPromotion = useCallback(() => {
    setPromotion(null);
    setSelected(null);
    setValidMoves([]);
  }, []);

  const completePromotion = useCallback((piece: string) => {
    if (!pendingPromotion) return;
    doPlayerMove(pendingPromotion.from, pendingPromotion.to, piece);
  }, [pendingPromotion, doPlayerMove]);

  const startNewGame = useCallback((color: Color) => {
    chessRef.current = new Chess();
    setPlayerColor(color);
    setBoardFlipped(color === 'b');
    setSelected(null);
    setHovered(null);
    setValidMoves([]);
    setLastMove(null);
    setAnimMove(null);
    setPreMoveState(null);
    setCaptured({ byWhite: [], byBlack: [] });
    setOpeningName(null);
    setPromotion(null);
    setIsGameOver(false);
    setGameResult('');
    setInCheck(false);
    setMaterial(0);
    rerender();
  }, []);

  const undoMove = useCallback(() => {
    const chess = chessRef.current;
    // Undo engine move + player move
    chess.undo();
    chess.undo();
    const history = chess.history({ verbose: true });
    setLastMove(
      history.length > 0
        ? { from: history[history.length - 1].from as Square, to: history[history.length - 1].to as Square }
        : null
    );
    setSelected(null);
    setValidMoves([]);
    setPreMoveState(null);
    updateDerivedState(chess, playerColor);
  }, [playerColor, updateDerivedState]);

  const flipBoard = useCallback(() => {
    setBoardFlipped(f => !f);
  }, []);

  return {
    chess: chessRef.current,
    playerColor,
    boardFlipped,
    selectedSquare,
    hoveredSquare,
    validMoves,
    lastMove,
    animMove,
    preMove,
    captured,
    openingName,
    pendingPromotion,
    isGameOver,
    gameResult,
    inCheck,
    materialScore,
    selectSquare,
    hoverSquare,
    doPlayerMove,
    doEngineMove: doEngineMoveAndPremove,
    setPreMove,
    clearPreMove,
    cancelPromotion,
    completePromotion,
    startNewGame,
    undoMove,
    flipBoard,
  };
}
