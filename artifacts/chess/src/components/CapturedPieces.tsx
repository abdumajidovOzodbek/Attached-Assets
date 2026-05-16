import { PieceSymbol } from 'chess.js';
import { pieceImg, PIECE_VALUES } from '@/lib/pieces';

interface CapturedPiecesProps {
  captured: { byWhite: PieceSymbol[]; byBlack: PieceSymbol[] };
  playerColor: 'w' | 'b';
}

export default function CapturedPieces({ captured, playerColor }: CapturedPiecesProps) {
  const engineColor = playerColor === 'w' ? 'b' : 'w';
  
  const playerCaptures = playerColor === 'w' ? captured.byWhite : captured.byBlack;
  const engineCaptures = engineColor === 'w' ? captured.byWhite : captured.byBlack;

  const playerMaterial = playerCaptures.reduce((sum, p) => sum + (PIECE_VALUES[p] || 0), 0);
  const engineMaterial = engineCaptures.reduce((sum, p) => sum + (PIECE_VALUES[p] || 0), 0);

  const playerDiff = playerMaterial - engineMaterial;
  const engineDiff = engineMaterial - playerMaterial;

  const renderRow = (pieces: PieceSymbol[], diff: number, color: 'w' | 'b', label: string) => (
    <div className="flex items-center gap-2 h-8" data-testid={`captured-${label}`}>
      <div className="flex">
        {pieces.map((p, i) => (
          <div 
            key={i} 
            className="w-6 h-6 bg-contain bg-center bg-no-repeat -ml-2 first:ml-0"
            style={{ backgroundImage: `url(${pieceImg(color === 'w' ? 'b' : 'w', p)})` }}
          />
        ))}
      </div>
      {diff > 0 && (
        <span className="text-sm font-semibold text-muted-foreground ml-2">+{diff}</span>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-1">
      {renderRow(engineCaptures, engineDiff, engineColor, 'engine')}
      {renderRow(playerCaptures, playerDiff, playerColor, 'player')}
    </div>
  );
}