/**
 * @module components/common/Overlay.tsx
 * Dark backdrop behind a pop-up. It is drawn on the page body, because inside a page the side
 * column, top bar and phone menu would show on top of it.
 */
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useEscapeKey } from '@/hooks/useEscapeKey';

export function Overlay({
  label,
  onClose,
  className = 'bg-black/55',
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  useEscapeKey(onClose);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className={`animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs ${className}`}
    >
      {children}
    </div>,
    document.body
  );
}
