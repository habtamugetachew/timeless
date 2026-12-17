import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, subtitle, children }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#100E0A]/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="timeless-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#100E0A] border border-[#D8B46A]/35 p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#D8B46A]/20">
          <div>
            {subtitle && (
              <p className="text-[11px] uppercase tracking-[0.25em] text-[#D8B46A] mb-1">
                {subtitle}
              </p>
            )}
            <h2 id="timeless-modal-title" className="font-display text-xl sm:text-2xl text-[#E8DDC6]">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 text-[#E8DDC6]/70 hover:text-[#D8B46A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="pt-5 text-sm text-[#E8DDC6]/85 leading-relaxed">{children}</div>
      </div>
    </div>
  );
};
