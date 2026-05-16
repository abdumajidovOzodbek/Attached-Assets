import { motion, AnimatePresence } from 'framer-motion';
import { pieceImg } from '@/lib/pieces';

interface SideModalProps {
  isOpen: boolean;
  onSelectSide: (color: 'w' | 'b') => void;
}

export default function SideModal({ isOpen, onSelectSide }: SideModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            className="bg-card border border-border p-8 rounded-xl shadow-2xl max-w-md w-full text-center"
          >
            <h2 className="text-3xl mb-8 text-primary">Choose Your Side</h2>
            <div className="flex justify-center gap-8">
              <button
                onClick={() => onSelectSide('w')}
                className="group flex flex-col items-center gap-4 p-6 rounded-lg hover:bg-secondary transition-colors border border-transparent hover:border-primary/50"
                data-testid="select-side-w"
              >
                <div 
                  className="w-24 h-24 bg-contain bg-center bg-no-repeat drop-shadow-md group-hover:scale-110 transition-transform"
                  style={{ backgroundImage: `url(${pieceImg('w', 'k')})` }}
                />
                <span className="font-serif text-xl">White</span>
              </button>
              
              <button
                onClick={() => onSelectSide('b')}
                className="group flex flex-col items-center gap-4 p-6 rounded-lg hover:bg-secondary transition-colors border border-transparent hover:border-primary/50"
                data-testid="select-side-b"
              >
                <div 
                  className="w-24 h-24 bg-contain bg-center bg-no-repeat drop-shadow-md group-hover:scale-110 transition-transform"
                  style={{ backgroundImage: `url(${pieceImg('b', 'k')})` }}
                />
                <span className="font-serif text-xl">Black</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}