import { useEffect, useState } from 'react';
import { useChess } from '@/hooks/useChess';
import { useStockfish } from '@/hooks/useStockfish';
import { BOARD_THEMES, DEFAULT_THEME_ID } from '@/lib/themes';
import Board from '@/components/Board';
import EvalBar from '@/components/EvalBar';
import CapturedPieces from '@/components/CapturedPieces';
import SideModal from '@/components/SideModal';
import PromoModal from '@/components/PromoModal';
import ThemePicker from '@/components/ThemePicker';
import { Button } from '@/components/ui/button';
import { Undo2, RotateCw, Lightbulb, Play } from 'lucide-react';
import { Color } from 'chess.js';

export default function ChessGame() {
  const sf = useStockfish();
  const game = useChess();
  const [themeId, setThemeId] = useState(DEFAULT_THEME_ID);
  const [isSideModalOpen, setSideModalOpen] = useState(true);

  useEffect(() => {
    sf.onEngineMove((move) => {
      game.doEngineMove(move);
    });
  }, [sf, game]);

  useEffect(() => {
    if (!game.isGameOver && !sf.thinking && game.chess.turn() !== game.playerColor) {
      sf.triggerEngine(game.chess.fen(), game.playerColor);
    }
  }, [game.chess.history().length, game.playerColor, game.isGameOver, sf, game]);

  const handleNewGame = (color: Color) => {
    sf.resetEngine();
    game.startNewGame(color);
    setSideModalOpen(false);
  };

  const theme = BOARD_THEMES.find(t => t.id === themeId) || BOARD_THEMES[0];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <div className="max-w-6xl w-full flex flex-col md:flex-row gap-8 items-start justify-center">
        
        {/* Left Side: Controls & Info */}
        <div className="flex flex-col gap-6 w-full md:w-64 order-2 md:order-1">
          <div>
            <h1 className="text-4xl font-serif text-primary tracking-wider mb-2">Grandmaster</h1>
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${sf.engineReady ? 'bg-green-500' : 'bg-yellow-500'}`} />
              <span className="text-sm text-muted-foreground">{sf.engineLabel}</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-card border border-border p-4 rounded-xl">
              <h3 className="text-sm uppercase tracking-widest text-muted-foreground mb-3">Status</h3>
              <p className="font-medium">{game.isGameOver ? game.gameResult : `${game.chess.turn() === 'w' ? 'White' : 'Black'} to move`}</p>
              {game.openingName && (
                <p className="text-sm text-primary mt-1">{game.openingName}</p>
              )}
            </div>

            <div className="bg-card border border-border p-4 rounded-xl flex flex-col gap-3">
              <h3 className="text-sm uppercase tracking-widest text-muted-foreground">Controls</h3>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setSideModalOpen(true)} className="w-full">
                  <Play className="w-4 h-4 mr-2" /> New
                </Button>
                <Button variant="secondary" onClick={game.undoMove} disabled={game.chess.history().length === 0} className="w-full">
                  <Undo2 className="w-4 h-4 mr-2" /> Undo
                </Button>
                <Button variant="secondary" onClick={game.flipBoard} className="w-full">
                  <RotateCw className="w-4 h-4 mr-2" /> Flip
                </Button>
                <Button variant="secondary" onClick={() => sf.requestHint(game.chess.fen())} disabled={sf.thinking} className="w-full">
                  <Lightbulb className="w-4 h-4 mr-2" /> Hint
                </Button>
              </div>
            </div>

            <div>
              <h3 className="text-sm uppercase tracking-widest text-muted-foreground mb-2">Board Theme</h3>
              <ThemePicker selectedThemeId={themeId} onSelectTheme={setThemeId} />
            </div>
          </div>
        </div>

        {/* Center: Board */}
        <div className="flex gap-4 order-1 md:order-2">
          {!game.boardFlipped && <EvalBar evalPawns={sf.evalPawns} mateIn={sf.mateIn} isMate={sf.isMate} boardFlipped={game.boardFlipped} thinking={sf.thinking} />}
          
          <div className="flex flex-col gap-4">
            <CapturedPieces captured={game.captured} playerColor={game.playerColor} />
            
            <Board 
              game={game} 
              theme={theme} 
              engineThinking={sf.thinking} 
              hint={sf.hintActive ? sf.hint : null} 
            />

            <CapturedPieces captured={{ byWhite: game.captured.byBlack, byBlack: game.captured.byWhite }} playerColor={game.playerColor === 'w' ? 'b' : 'w'} />
          </div>

          {game.boardFlipped && <EvalBar evalPawns={sf.evalPawns} mateIn={sf.mateIn} isMate={sf.isMate} boardFlipped={game.boardFlipped} thinking={sf.thinking} />}
        </div>
        
      </div>

      <SideModal isOpen={isSideModalOpen} onSelectSide={handleNewGame} />
      <PromoModal 
        isOpen={game.pendingPromotion !== null} 
        color={game.playerColor} 
        onComplete={game.completePromotion} 
        onCancel={game.cancelPromotion} 
      />
    </div>
  );
}