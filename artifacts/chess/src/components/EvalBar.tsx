import { motion } from 'framer-motion';

interface EvalBarProps {
  evalPawns: number | null;
  mateIn: number | null;
  isMate: boolean;
  boardFlipped: boolean;
  thinking: boolean;
}

export default function EvalBar({ evalPawns, mateIn, isMate, boardFlipped, thinking }: EvalBarProps) {
  let score = 0;
  let label = '0.0';

  if (mateIn !== null) {
    score = mateIn > 0 ? 100 : -100;
    label = `M${Math.abs(mateIn)}`;
  } else if (evalPawns !== null) {
    const clamped = Math.max(-10, Math.min(10, evalPawns));
    score = (clamped / 10) * 50; 
    label = evalPawns > 0 ? `+${evalPawns.toFixed(1)}` : evalPawns.toFixed(1);
  }

  const whitePercent = 50 + score;

  return (
    <div 
      className="w-8 h-[576px] bg-[#333] rounded-md overflow-hidden flex flex-col relative border border-border shadow-lg"
      data-testid="eval-bar"
    >
      <div 
        className={`absolute inset-0 bg-white transition-all duration-700 ease-out ${boardFlipped ? 'origin-top' : 'origin-bottom'}`}
        style={{
          height: `${whitePercent}%`,
          [boardFlipped ? 'top' : 'bottom']: 0,
          [boardFlipped ? 'bottom' : 'top']: 'auto'
        }}
      />
      <div className={`absolute w-full text-center text-xs font-bold z-10 ${score > 0 ? 'text-black bottom-1' : 'text-white top-1'}`}>
        {label}
      </div>
      {thinking && (
        <div className="absolute inset-0 bg-white/10 animate-pulse pointer-events-none" />
      )}
    </div>
  );
}