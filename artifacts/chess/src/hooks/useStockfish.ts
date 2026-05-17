import { useEffect, useRef, useState, useCallback } from 'react';

// Stockfish 15 files are copied to public/ at build time (see vite.config.ts).
// Use absolute URL so the blob worker can importScripts() them.
const SF_BASE   = location.origin + import.meta.env.BASE_URL;
const SF15_JS   = `${SF_BASE}stockfish.js`;
const SF15_WASM = `${SF_BASE}stockfish.wasm`;
const SF10_JS   = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';

export interface EngineMove {
  from: string;
  to: string;
  promotion?: string;
}

export interface UseStockfishReturn {
  engineReady: boolean;
  engineLabel: string;
  thinking: boolean;
  /** Evaluation in pawns from white's perspective. Null if not available. */
  evalPawns: number | null;
  /** If it's forced mate, how many moves. Null otherwise. */
  mateIn: number | null;
  /** Whether the eval represents a mate sequence. */
  isMate: boolean;
  /** Current hint move (from player's perspective). */
  hint: EngineMove | null;
  hintActive: boolean;
  requestHint: (fen: string) => void;
  clearHint: () => void;
  triggerEngine: (fen: string, playerColor: string) => void;
  stopEngine: () => void;
  resetEngine: () => void;
  onEngineMove: (cb: (move: EngineMove) => void) => void;
}

export function useStockfish(): UseStockfishReturn {
  const workerRef     = useRef<Worker | null>(null);
  const readyRef      = useRef(false);
  const thinkingRef   = useRef(false);
  const hintModeRef   = useRef(false);
  const engineMoveRef = useRef<((move: EngineMove) => void) | null>(null);

  const [engineReady, setEngineReady] = useState(false);
  const [engineLabel, setEngineLabel] = useState('Loading Stockfish 15…');
  const [thinking, setThinking]       = useState(false);
  const [evalPawns, setEvalPawns]     = useState<number | null>(null);
  const [mateIn, setMateIn]           = useState<number | null>(null);
  const [isMate, setIsMate]           = useState(false);
  const [hint, setHint]               = useState<EngineMove | null>(null);
  const [hintActive, setHintActive]   = useState(false);

  const handleMessage = useCallback((msg: string) => {
    // Parse eval from info lines
    if (msg.startsWith('info') && msg.includes('score')) {
      const cpMatch   = msg.match(/score cp (-?\d+)/);
      const mateMatch = msg.match(/score mate (-?\d+)/);
      if (mateMatch) {
        const m = parseInt(mateMatch[1]);
        setMateIn(Math.abs(m));
        setIsMate(true);
        setEvalPawns(m > 0 ? 99 : -99);
      } else if (cpMatch) {
        setIsMate(false);
        setMateIn(null);
        const cp = parseInt(cpMatch[1]);
        setEvalPawns(Math.max(-15, Math.min(15, cp / 100)));
      }
    }

    if (msg === 'uciok') {
      workerRef.current?.postMessage('setoption name Skill Level value 20');
      workerRef.current?.postMessage('setoption name Hash value 128');
      workerRef.current?.postMessage('isready');
    }

    if (msg === 'readyok') {
      readyRef.current = true;
      setEngineReady(true);
    }

    if (msg.startsWith('bestmove')) {
      const parts   = msg.split(' ');
      const uciMove = parts[1];
      thinkingRef.current = false;
      setThinking(false);

      if (!uciMove || uciMove === '(none)') return;

      const move: EngineMove = {
        from:      uciMove.slice(0, 2),
        to:        uciMove.slice(2, 4),
        promotion: uciMove.length === 5 ? uciMove[4] : undefined,
      };

      if (hintModeRef.current) {
        hintModeRef.current = false;
        setHint(move);
        setHintActive(true);
      } else {
        engineMoveRef.current?.(move);
      }
    }
  }, []);

  const spawnWorker = useCallback(async () => {
    const src = `
      try {
        self.Module = { locateFile: function(p){ return p.endsWith('.wasm') ? '${SF15_WASM}' : p; } };
        importScripts('${SF15_JS}');
      } catch(e) {
        self.postMessage('__sf_load_error__');
      }
    `;
    const blob = new Blob([src], { type: 'application/javascript' });
    const w = new Worker(URL.createObjectURL(blob));
    w.onmessage = (e) => {
      if (e.data === '__sf_load_error__') { spawnFallback(); return; }
      handleMessage(e.data);
    };
    w.onerror = (e) => {
      e.preventDefault();
      spawnFallback();
    };
    workerRef.current = w;
    w.postMessage('uci');
    // Update label after ready (readyok sets engineReady)
    const check = setInterval(() => {
      if (readyRef.current) {
        setEngineLabel('Stockfish 15 (Skill 20)');
        clearInterval(check);
      }
    }, 200);
    setTimeout(() => clearInterval(check), 10000);
  }, [handleMessage]);

  const spawnFallback = useCallback(async () => {
    setEngineLabel('Loading Stockfish 10…');
    try {
      const resp = await fetch(SF10_JS);
      if (!resp.ok) throw new Error('fetch failed');
      const text = await resp.text();
      const blob = new Blob([text], { type: 'application/javascript' });
      const w = new Worker(URL.createObjectURL(blob));
      w.onmessage = e => handleMessage(e.data);
      w.onerror = () => setEngineLabel('Engine error');
      workerRef.current = w;
      w.postMessage('uci');
      const check = setInterval(() => {
        if (readyRef.current) {
          setEngineLabel('Stockfish 10 ready');
          clearInterval(check);
        }
      }, 200);
      setTimeout(() => clearInterval(check), 8000);
    } catch {
      setEngineLabel('Engine failed to load');
    }
  }, [handleMessage]);

  useEffect(() => {
    spawnWorker();
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [spawnWorker]);

  const triggerEngine = useCallback((fen: string, _playerColor: string) => {
    if (!readyRef.current || thinkingRef.current) return;
    hintModeRef.current = false;
    thinkingRef.current = true;
    setThinking(true);
    setTimeout(() => {
      workerRef.current?.postMessage(`position fen ${fen}`);
      workerRef.current?.postMessage('go movetime 2000 depth 20');
    }, 350);
  }, []);

  const requestHint = useCallback((fen: string) => {
    if (!readyRef.current) return;
    // Stop any current search first
    workerRef.current?.postMessage('stop');
    hintModeRef.current = true;
    thinkingRef.current = true;
    setThinking(true);
    setHintActive(false);
    setTimeout(() => {
      workerRef.current?.postMessage(`position fen ${fen}`);
      workerRef.current?.postMessage('go movetime 800 depth 15');
    }, 100);
  }, []);

  const clearHint = useCallback(() => {
    setHint(null);
    setHintActive(false);
  }, []);

  const stopEngine = useCallback(() => {
    workerRef.current?.postMessage('stop');
    thinkingRef.current = false;
    setThinking(false);
  }, []);

  const resetEngine = useCallback(() => {
    workerRef.current?.postMessage('ucinewgame');
    workerRef.current?.postMessage('setoption name Skill Level value 20');
    workerRef.current?.postMessage('setoption name Hash value 128');
    setEvalPawns(null);
    setMateIn(null);
    setIsMate(false);
    setHint(null);
    setHintActive(false);
    thinkingRef.current = false;
    hintModeRef.current = false;
    setThinking(false);
  }, []);

  const onEngineMove = useCallback((cb: (move: EngineMove) => void) => {
    engineMoveRef.current = cb;
  }, []);

  return {
    engineReady,
    engineLabel,
    thinking,
    evalPawns,
    mateIn,
    isMate,
    hint,
    hintActive,
    requestHint,
    clearHint,
    triggerEngine,
    stopEngine,
    resetEngine,
    onEngineMove,
  };
}
