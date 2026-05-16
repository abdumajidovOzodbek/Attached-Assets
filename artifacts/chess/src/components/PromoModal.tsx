import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pieceImg } from '@/lib/pieces';

interface PromoModalProps {
  isOpen: boolean;
  color: 'w' | 'b';
  onComplete: (piece: string) => void;
  onCancel: () => void;
}

export default function PromoModal({ isOpen, color, onComplete, onCancel }: PromoModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onCancel]);

  const pieces = ['q', 'r', 'b', 'n'];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onCancel} />
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            className="bg-card border border-border p-4 rounded-xl shadow-2xl relative z-10 flex gap-4"
          >
            {pieces.map(p => (
              <button
                key={p}
                onClick={() => onComplete(p)}
                className="w-16 h-16 bg-secondary/50 rounded-lg hover:bg-primary/20 hover:scale-110 transition-all flex items-center justify-center"
              >
                <div 
                  className="w-12 h-12 bg-contain bg-center bg-no-repeat"
                  style={{ backgroundImage: `url(${pieceImg(color, p)})` }}
                />
              </button>
            ))}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}