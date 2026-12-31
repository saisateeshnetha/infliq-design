/**
 * @module pages/videos/components/VisionUploadModal.tsx
 * Long-form Vision video upload with optional thumbnail and category.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import { runAction, errorMessage } from '@/utils/apiShapes';
import { usePublishVisionVideoMutation } from '@/services/api';
import { uploadFileToS3, uploadLongVideo } from '@/services/s3UploadService';
import { INPUT_CLASS, ModalShell, PRIMARY_BTN } from '@/components/common/ui';
import { VISION_CATEGORIES } from '@/constants/videos';

const CATEGORIES = VISION_CATEGORIES.slice(2);

function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    const finish = (seconds?: number) => {
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () =>
      finish(Number.isFinite(video.duration) ? Math.round(video.duration) : undefined);
    video.onerror = () => finish();
    video.src = url;
  });
}

export function VisionUploadModal({ onClose }: { onClose: () => void }) {
  const [video, setVideo] = useState<File | null>(null);
  const [thumbnail, setThumbnail] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [progress, setProgress] = useState<number | null>(null);
  const [publish] = usePublishVisionVideoMutation();
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!video || !title.trim()) {
      toast.error('Choose a video and add a title');
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress(0);
    try {
      const durationSeconds = await readDuration(video);
      const thumb = thumbnail ? await uploadFileToS3(thumbnail) : undefined;
      const mediaId = await uploadLongVideo(video, setProgress, controller.signal);
      if (controller.signal.aborted) return;
      const ok = await runAction(
        publish({
          title: title.trim(),
          description: description.trim() || undefined,
          mediaId,
          thumbnailMediaId: thumb?.mediaId,
          category,
          durationSeconds,
          visibility: 'public',
        }),
        'Video published. It may take a few minutes to process.',
        'Could not publish video'
      );
      if (ok) onClose();
    } catch (error) {
      if (!controller.signal.aborted) toast.error(errorMessage(error, 'Upload failed. Please try again.'));
    } finally {
      setProgress(null);
    }
  };

  const uploading = progress !== null;
  const label = 'block text-xs font-semibold text-black dark:text-slate-200';
  return (
    <ModalShell title="Upload to Vision" onClose={onClose}>
      <form onSubmit={(e) => void submit(e)} className="space-y-3.5">
        <label className={label}>
          Video
          <input type="file" accept="video/*" disabled={uploading} onChange={(e) => setVideo(e.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-xs" />
        </label>
        <label className={label}>
          Thumbnail (optional)
          <input type="file" accept="image/*" disabled={uploading} onChange={(e) => setThumbnail(e.target.files?.[0] ?? null)} className="mt-1.5 block w-full text-xs" />
        </label>
        <label className={label}>
          Title
          <input type="text" maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLASS} />
        </label>
        <label className={label}>
          Category
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={INPUT_CLASS}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Description (optional)
          <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${INPUT_CLASS} h-auto py-2.5`} />
        </label>
        {uploading && <progress max={100} value={progress} aria-label="Upload progress" className="h-2 w-full accent-[#5f03ff]" />}
        <button type="submit" disabled={uploading} className={PRIMARY_BTN}>
          {uploading ? `Uploading ${progress}%` : 'Publish video'}
        </button>
      </form>
    </ModalShell>
  );
}
