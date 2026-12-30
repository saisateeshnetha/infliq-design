/**
 * @module app/PublicDocumentDialog.tsx
 * Policy or help page opened from the login footer.
 */
import { PublicDocument } from '@/components/common/PublicDocument';

export function PublicDocumentDialog({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] w-full max-w-[520px] overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#1e1d30]"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-black dark:text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-black dark:bg-white/10 dark:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
        <PublicDocument title={title} />
      </div>
    </div>
  );
}
