
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, Maximize2, Minimize2, Download } from 'lucide-react';
import { MediaItem } from '../types';

interface MediaViewerProps {
  items: MediaItem[];
  initialIndex: number;
  isOpen: boolean;
  onClose: () => void;
}

export const MediaViewer: React.FC<MediaViewerProps> = ({ items, initialIndex, isOpen, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, initialIndex]);

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsZoomed(false);
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIsZoomed(false);
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const currentMedia = items[currentIndex];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-4 md:p-8"
        onClick={onClose}
      >
        {/* Header Controls */}
        <div className="absolute top-0 left-0 right-0 p-4 md:p-6 flex justify-between items-center z-10 pointer-events-none">
          <div className="bg-slate-900/60 px-4 py-2 rounded-full border border-white/10 text-white text-xs font-mono font-bold pointer-events-auto">
            {currentIndex + 1} / {items.length}
          </div>
          <div className="flex items-center space-x-3 pointer-events-auto">
            <button 
              onClick={(e) => { e.stopPropagation(); setIsZoomed(!isZoomed); }}
              className="p-3 bg-slate-900/60 hover:bg-slate-800 rounded-full text-white transition-all border border-white/5"
            >
              {isZoomed ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
            </button>
            <a 
              href={currentMedia.url} 
              download={`anon_node_${currentIndex}.jpg`}
              onClick={(e) => e.stopPropagation()}
              className="p-3 bg-slate-900/60 hover:bg-slate-800 rounded-full text-white transition-all border border-white/5"
            >
              <Download size={20} />
            </a>
            <button 
              onClick={onClose}
              className="p-3 bg-red-500/80 hover:bg-red-500 rounded-full text-white transition-all shadow-lg"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Media Container */}
        <div className="w-full h-full flex items-center justify-center relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 0.9, x: 20 }}
              animate={{ opacity: 1, scale: isZoomed ? 1.5 : 1, x: 0 }}
              exit={{ opacity: 0, scale: 1.1, x: -20 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="max-w-full max-h-full flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              {currentMedia.type === 'image' ? (
                <img 
                  src={currentMedia.url} 
                  alt="Full screen view" 
                  className={`max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl transition-transform duration-300 ${isZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
                  onClick={() => setIsZoomed(!isZoomed)}
                />
              ) : (
                <div className="w-full max-w-4xl aspect-video rounded-xl overflow-hidden shadow-2xl border border-white/10">
                   <video 
                    src={currentMedia.url} 
                    controls 
                    autoPlay 
                    className="w-full h-full"
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation Arrows */}
          {items.length > 1 && !isZoomed && (
            <>
              <button 
                onClick={handlePrev}
                className="absolute left-4 p-4 bg-slate-900/40 hover:bg-slate-800 rounded-full text-white transition-all border border-white/5 hover:scale-110 active:scale-95"
              >
                <ChevronLeft size={32} />
              </button>
              <button 
                onClick={handleNext}
                className="absolute right-4 p-4 bg-slate-900/40 hover:bg-slate-800 rounded-full text-white transition-all border border-white/5 hover:scale-110 active:scale-95"
              >
                <ChevronRight size={32} />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails Strip */}
        {items.length > 1 && !isZoomed && (
          <div className="absolute bottom-10 left-0 right-0 flex justify-center space-x-2 px-4 overflow-x-auto pb-2 scrollbar-hide">
            {items.map((item, idx) => (
              <button
                key={idx}
                onClick={(e) => { e.stopPropagation(); setCurrentIndex(idx); }}
                className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all shrink-0 ${
                  currentIndex === idx ? 'border-cyan-500 scale-110 shadow-[0_0_15px_rgba(34,211,238,0.5)]' : 'border-transparent opacity-50'
                }`}
              >
                {item.type === 'image' ? (
                  <img src={item.url} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                    <Maximize2 size={16} className="text-slate-400" />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
