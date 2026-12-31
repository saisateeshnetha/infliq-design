/**
 * @module pages/community/components/PicturePicker.tsx
 * Optional picture of a new community, with a preview and a way to remove it.
 */
import { useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, X } from 'lucide-react';
import { profilePhotoError } from '@/schemas/validationSchemas';

export function PicturePicker({
  label,
  file,
  onChange,
}: {
  label: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ''), [file]);
  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);
  return (
    <div className="relative">
      <label className="block cursor-pointer">
        <span className="text-xs font-semibold text-black dark:text-slate-200">{label}</span>
        <span className="relative mt-1.5 flex h-24 w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-black/25 text-[11px] text-[#595959] focus-within:border-[#5f03ff] hover:border-[#5f03ff] dark:border-white/20 dark:bg-[#141226] dark:text-slate-400">
          {file ? (
            <img src={preview} alt="" className="h-full w-full object-cover" />
          ) : (
            <>
              <ImagePlus className="h-5 w-5" />
              JPG or PNG, up to 5 MB
            </>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg"
            aria-label={label}
            className="sr-only"
            onChange={(e) => {
              const next = e.target.files?.[0];
              if (!next) return;
              const problem = profilePhotoError(next);
              if (problem) toast.error(problem);
              else onChange(next);
              e.target.value = '';
            }}
          />
        </span>
      </label>
      {file && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={`Remove ${label.toLowerCase()}`}
          className="absolute top-7 right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
