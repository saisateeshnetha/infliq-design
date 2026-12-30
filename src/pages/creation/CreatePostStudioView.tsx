/**
 * @module pages/creation/CreatePostStudioView.tsx
 * Content creation and live streaming view component (CreatePostStudioView).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import Cropper, { type Area } from 'react-easy-crop';
import {
  X,
  Plus,
  Check,
  Search,
  ChevronDown,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  ImagePlus,
  Sparkles,
  Move,
  RotateCw,
  Sun,
  Contrast,
  Droplets,
  Smile,
  MapPin,
  CheckCircle2,
  SlidersHorizontal,
  Music,
  ArrowRight,
  Camera,
  Clock,
  Images,
  Palette,
  Square,
  TrendingUp,
  Type,
  Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import defaultAvatar from '@/assets/default-avatar.svg';
import { FIGMA_ICONS, MEDIA } from '@/constants/media';
import { uploadFileToS3 } from '@/services/s3UploadService';
import { useAppSelector } from '@/store/hooks';
import {
  isTextKind,
  isUploadedId,
  type useCreationController,
} from '@/hooks/controllers/useCreationController';
import { BrandMark } from '@/components/common/BrandMark';
import { FigmaIcon } from '@/components/common/FigmaIcon';
import { ThemeToggle } from '@/components/common/ThemeToggle';
import { UnreadDot } from '@/components/notifications/UnreadDot';
import { SMALL_BTN } from '@/components/common/ui';
import { AudioTrimmer } from '@/pages/creation/components/AudioTrimmer';
import { TagPeople } from '@/pages/creation/components/TagPeople';
import { SavedWorkPanel } from '@/pages/creation/components/SavedWorkPanel';
import { StudioCanvas } from '@/pages/creation/components/StudioCanvas';
import {
  PHONE_STUDIO_BUTTON,
  PhoneKindTabs,
  PhoneSlider,
  PhoneStudioBar,
  PhoneStudioTabs,
  type PhoneStudioTab,
} from '@/pages/creation/components/PhoneStudio';
import { useIsPhone } from '@/hooks/useIsPhone';
import type { StudioMediaItem } from '@/types';
import {
  filterString,
  hasEdits,
  NEUTRAL_EDITS,
  renderStudioFile,
  type CropArea,
  type StudioEdits,
  type StudioText,
} from '@/utils/studioImage';

const TEXT_FONTS = [
  ['DM Sans', "'DM Sans', sans-serif"],
  ['Inter', "'Inter', sans-serif"],
  ['Plus Jakarta Sans', "'Plus Jakarta Sans', sans-serif"],
  ['Georgia', 'Georgia, serif'],
  ['Courier New', "'Courier New', monospace"],
  ['Impact', 'Impact, sans-serif'],
] as const;

const CROP_SHAPES = [
  ['Original', null],
  ['1:1', 1],
  ['4:5', 4 / 5],
  ['16:9', 16 / 9],
  ['9:16', 9 / 16],
] as const;

const TEXT_EFFECTS = [
  { id: 'shadow', label: 'Drop Shadow' },
  { id: 'outline', label: 'Outline' },
  { id: 'neon', label: 'Neon Glow' },
] as const;

const TEXT_SWATCHES = ['#ffffff', '#000000', '#5f03ff', '#ff0379', '#ffd400', '#00b2ff', '#22c55e'];

const ALIGN_ORDER = ['left', 'center', 'right'] as const;

const isVideoItem = (m: StudioMediaItem) => m.isVideo || /\.(mp4|webm|mov)(\?|$)/i.test(m.src);

/** Round grey button of the phone share page. */
const SHARE_BUTTON =
  'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#c4c4c4] text-black dark:bg-[#334155] dark:text-white cursor-pointer';

const SHARE_ROW =
  'flex shrink-0 items-center gap-[13px] border-t border-dashed border-black/25 py-4 dark:border-white/20';

interface StudioSelectProps {
  label: string;
  value: string | number;
  options: ReadonlyArray<readonly [value: string | number, text: string]>;
  onChange: (value: string) => void;
}

function StudioSelect({ label, value, options, onChange }: StudioSelectProps) {
  return (
    <label className="relative block">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="w-full appearance-none rounded-[10px] border border-[#e5e5ea] bg-transparent py-2 pr-8 pl-3 text-[#555555] outline-none dark:border-white/15 dark:bg-[#111827] dark:text-slate-300 cursor-pointer"
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#555555] dark:text-slate-300" />
    </label>
  );
}

interface StudioHeaderRightProps {
  isDark: boolean;
  onToggleTheme?: () => void;
  onOpenNotifications?: () => void;
}

function StudioHeaderRight({ isDark, onToggleTheme, onOpenNotifications }: StudioHeaderRightProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  return (
    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
      {onToggleTheme && <ThemeToggle isDark={isDark} onToggle={onToggleTheme} compact />}
      <button
        type="button"
        onClick={onOpenNotifications}
        aria-label="Notifications"
        className="relative inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#efefef] text-black dark:bg-[#111827] dark:text-white cursor-pointer"
      >
        <FigmaIcon src={FIGMA_ICONS.notifBell} mode="mask" className="h-[20px] w-[18px]" />
        <UnreadDot className="absolute top-[9px] right-[10px]" />
      </button>
      <img
        src={authUser?.avatar || defaultAvatar}
        alt={authUser?.name || authUser?.username || 'Profile'}
        className="h-[42px] w-[42px] rounded-full object-cover bg-[#f2eefd]"
      />
    </div>
  );
}

interface CreatePostStudioViewProps {
  creation: ReturnType<typeof useCreationController>;
  isDark?: boolean;
  onToggleTheme?: () => void;
  onOpenNotifications?: () => void;
  onGoLive?: () => void;
  onClose: () => void;
}

export function CreatePostStudioView({
  creation,
  isDark = false,
  onToggleTheme,
  onOpenNotifications,
  onGoLive,
  onClose,
}: CreatePostStudioViewProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const isPhone = useIsPhone();
  const [phoneTab, setPhoneTab] = useState<PhoneStudioTab>('filters');
  const [phoneTextTool, setPhoneTextTool] = useState<'font' | 'color' | 'size'>('font');
  const [phoneImageTool, setPhoneImageTool] = useState('Brightness');
  const [showSchedule, setShowSchedule] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [textStyle, setTextStyle] = useState<Omit<StudioText, 'value' | 'align' | 'color'>>({
    font: TEXT_FONTS[0][1],
    weight: 700,
    italic: true,
    underline: false,
    size: 42,
    lineHeight: 1.05,
    spacing: 0,
    blend: 'normal',
    opacity: 88,
    effect: 'shadow',
    x: 0,
    y: null,
  });
  const patchText = useCallback(
    (patch: Partial<typeof textStyle>) => setTextStyle((t) => ({ ...t, ...patch })),
    []
  );
  const moveText = useCallback((x: number, y: number) => patchText({ x, y }), [patchText]);
  const isBold = textStyle.weight >= 700;
  const [adjustBlur, setAdjustBlur] = useState(NEUTRAL_EDITS.blur);
  const [rotationDeg, setRotationDeg] = useState(NEUTRAL_EDITS.rotation);
  const [saturation, setSaturation] = useState(NEUTRAL_EDITS.saturation);
  const [imported, setImported] = useState<StudioMediaItem[]>([]);
  const [scheduleAt, setScheduleAt] = useState('');
  const [cropMode, setCropMode] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropShape, setCropShape] = useState<number | null>(null);
  const [mediaShape, setMediaShape] = useState(16 / 9);
  const [cropArea, setCropArea] = useState<CropArea | null>(null);
  const pendingCrop = useRef<{ percent: Area; pixels: Area } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const media = creation.selectedMedia;
  const isVideo = isVideoItem(media);

  const { activeFilter, brightness, contrast, overlayText, textAlign, textColor } = creation;
  const edits = useMemo<StudioEdits>(
    () => ({
      filterCss: activeFilter.css,
      brightness,
      contrast,
      saturation,
      blur: adjustBlur,
      rotation: rotationDeg,
      crop: cropArea,
      text: { ...textStyle, value: overlayText, align: textAlign, color: textColor },
    }),
    [activeFilter, brightness, contrast, saturation, adjustBlur, rotationDeg, cropArea, textStyle, overlayText, textAlign, textColor]
  );

  /** A crop belongs to one picture only. */
  const resetCrop = useCallback(() => {
    pendingCrop.current = null;
    setCropMode(false);
    setCropArea(null);
    setCropShape(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  const finishCrop = () => {
    const area = pendingCrop.current;
    if (cropMode && area) {
      const whole = area.percent.width > 99.5 && area.percent.height > 99.5;
      setCropArea(whole ? null : area.pixels);
    }
    setCropMode(false);
  };

  /** Uploads the edited picture and gives its id. An untouched upload is posted as it is. */
  const lastRender = useRef<{ key: string; id: string } | null>(null);
  const prepareMedia = async (): Promise<string[]> => {
    const untouched = isVideo || !hasEdits(edits);
    if (untouched) {
      if (isUploadedId(media.id)) return [media.id];
      const isSample = creation.gallery.some((g) => g.id === media.id);
      if (isSample && isTextKind(creation.postKind)) return [];
    }
    if (!media.src || (isVideo && !media.src.startsWith('blob:'))) return [];
    const key = JSON.stringify([media.id, media.src, edits]);
    if (lastRender.current?.key !== key) {
      // An import whose first upload failed is sent again here.
      const original = untouched && media.src.startsWith('blob:');
      const file = original
        ? await fetch(media.src)
            .then((res) => res.blob())
            .then((blob) => new File([blob], media.label, { type: blob.type }))
        : await renderStudioFile(media.src, edits);
      const { mediaId } = await uploadFileToS3(file);
      if (!mediaId) throw new Error('Upload did not return a media id');
      lastRender.current = { key, id: mediaId };
    }
    return [lastRender.current.id];
  };

  const cropButton = (
  <button
    type="button"
    onClick={() => (cropMode ? finishCrop() : setCropMode(true))}
    className="absolute top-3 right-3 z-20 rounded-full bg-black/65 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs transition hover:bg-[#5f03ff] cursor-pointer"
  >
    {cropMode ? 'Done Crop' : 'Crop'}
  </button>
  );

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;
      // The local copy is shown and edited; the uploaded one is only referred to by its id.
      const src = URL.createObjectURL(file);
      const use = (id: string) => {
        const added = { id, label: file.name, src, isVideo: file.type.startsWith('video/') };
        setImported((list) => [added, ...list]);
        creation.setSelectedMedia(added);
        resetCrop();
      };
      setIsUploading(true);
      setUploadProgress(5);
      try {
        const uploaded = await uploadFileToS3(file, (pct) => setUploadProgress(pct));
        use(uploaded.mediaId || `upload-${Date.now()}`);
        toast.success('Media uploaded');
        creation.setStep('editor');
      } catch {
        toast.error('Upload failed. We will try again when you post.');
        use(`upload-${Date.now()}`);
        creation.setStep('editor');
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    },
    [creation, resetCrop]
  );

  const { getRootProps, getInputProps, isDragActive, open: openFilePicker } = useDropzone({
    onDrop,
    onDropRejected: () => toast.error('Choose one photo or video'),
    disabled: isUploading,
    accept: { 'image/*': [], 'video/*': [] },
    multiple: false,
    noClick: true,
  });

  useEffect(() => {
    if (creation.step !== 'details') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') creation.setStep('editor');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [creation]);

  const imageTools = [
    {
      label: 'Adjust',
      icon: Sparkles,
      value: adjustBlur,
      min: 0,
      max: 8,
      set: setAdjustBlur,
    },
    {
      label: 'Crop',
      icon: Move,
      value: Math.round(zoom * 100),
      min: 100,
      max: 220,
      set: (v: number) => {
        setCropMode(true);
        setZoom(v / 100);
      },
    },
    {
      label: 'Rotate',
      icon: RotateCw,
      value: rotationDeg,
      min: -45,
      max: 45,
      set: setRotationDeg,
    },
    {
      label: 'Brightness',
      icon: Sun,
      value: creation.brightness,
      min: 60,
      max: 140,
      set: creation.setBrightness,
    },
    {
      label: 'Contrast',
      icon: Contrast,
      value: creation.contrast,
      min: 60,
      max: 140,
      set: creation.setContrast,
    },
    {
      label: 'Saturation',
      icon: Droplets,
      value: saturation,
      min: 50,
      max: 160,
      set: setSaturation,
    },
  ];

  const useMyLocation = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          creation.setLocation(
            `${pos.coords.latitude.toFixed(2)}, ${pos.coords.longitude.toFixed(2)}`
          ),
        () => toast.error('Could not get your location. Please type it.')
      );
    } else {
      toast.error('This browser cannot share your location. Please type it.');
    }
  };

  const publish = async () => {
    if (await creation.publishPost(prepareMedia)) onClose();
  };

  // A picked track stays in the list even when a search hides it.
  const pickedTrack = creation.selectedAudio;
  const musicOptions =
    pickedTrack && !creation.tracks.some((t) => t.id === pickedTrack.id)
      ? [pickedTrack, ...creation.tracks]
      : creation.tracks;

  const titleMap: Record<string, string> = {
    post: 'Create a post',
    short: 'Create a short',
    story: 'Create a story',
    hashtag: 'Ghost note',
    'verified-voice': 'Verified voice',
  };

  /** On a phone one tool at a time is shown under the picture. */
  const phonePanel = (tab: PhoneStudioTab) =>
    `max-md:order-2 max-md:w-full max-md:shrink-0 max-md:rounded-none max-md:border-0! max-md:bg-transparent! max-md:px-[23px] max-md:py-3 max-md:shadow-none ${
      phoneTab === tab ? '' : 'max-md:hidden'
    }`;

  /* ================= PHONE: PICK A PHOTO ================= */
  if (isPhone && creation.step === 'dropzone') {
    return (
      <div {...getRootProps()} className="fixed inset-0 flex flex-col overflow-hidden bg-black text-white">
        <input {...getInputProps()} />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          aria-label="Take a photo or video"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void onDrop([file]);
          }}
        />
        <div className="absolute inset-x-0 top-0 h-[47dvh]">
          {isVideo ? (
            <video src={media.src} muted autoPlay loop playsInline className="h-full w-full object-cover" />
          ) : (
            <img src={media.src} alt={media.label} className="h-full w-full object-cover" />
          )}
          <div className="absolute inset-x-0 top-0 h-[224px] bg-linear-to-b from-black/80 to-transparent" />
          <button
            type="button"
            onClick={() => creation.setStep('editor')}
            aria-label="Edit this photo"
            className="absolute right-[23px] bottom-0 inline-flex h-[38px] w-[43px] items-center justify-center rounded-t-[12px] bg-white/65 text-black cursor-pointer"
          >
            <Wand2 className="h-5 w-5" />
          </button>
        </div>
        <PhoneStudioBar
          title={titleMap[creation.postKind]?.replace(/^Create a (\w)/, (_, c: string) => `Create ${c.toUpperCase()}`) ?? 'Create Post'}
          left={
            <button type="button" onClick={onClose} aria-label="Exit studio" className={PHONE_STUDIO_BUTTON}>
              <X className="h-5 w-5" />
            </button>
          }
          right={
            <button
              type="button"
              onClick={() => creation.setStep('editor')}
              aria-label="Next"
              className={PHONE_STUDIO_BUTTON}
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          }
        />
        <div className="no-scrollbar absolute inset-x-0 top-[47dvh] bottom-0 overflow-y-auto p-1.5 pb-[110px]">
          {isTextKind(creation.postKind) && (
            <button
              type="button"
              disabled={isUploading}
              onClick={() => {
                // Drops a photo left over from an earlier post.
                creation.setSelectedMedia(creation.gallery[3]);
                creation.setStep('details');
              }}
              className="mb-1.5 h-[46px] w-full rounded-[16px] bg-[#5f03ff] text-[14px] font-semibold cursor-pointer"
            >
              {creation.postKind === 'hashtag' ? 'Write Ghost note' : 'Write Verified voice'}
            </button>
          )}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => cameraRef.current?.click()}
              aria-label="Take a photo or video"
              className="flex h-[152px] items-center justify-center rounded-[22px] border border-white/25 bg-[#333333] cursor-pointer"
            >
              {isUploading ? <span className="text-[13px] font-semibold">{uploadProgress}%</span> : <Camera className="h-6 w-6" />}
            </button>
            <button
              type="button"
              disabled={isUploading}
              onClick={openFilePicker}
              className="flex h-[152px] flex-col items-center justify-center gap-2 rounded-[22px] border border-white/25 bg-[#333333] text-[12px] cursor-pointer"
            >
              <Images className="h-6 w-6" />
              Your photos
            </button>
            {[...imported, ...creation.gallery].map((g) => {
              const selected = media.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={g.label}
                  onClick={() => {
                    if (selected) return;
                    creation.setSelectedMedia(g);
                    resetCrop();
                  }}
                  className="relative h-[152px] overflow-hidden rounded-[22px] cursor-pointer"
                >
                  {isVideoItem(g) ? (
                    <video src={g.src} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                  ) : (
                    <img src={g.src} alt="" className="h-full w-full object-cover" />
                  )}
                  {selected && (
                    <span className="absolute inset-0 m-auto inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/70 text-black">
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="dark mt-4 flex justify-center px-2">
            <SavedWorkPanel onOpenDraft={creation.openDraft} />
          </div>
        </div>
        <div className="absolute inset-x-[23px] bottom-[max(24px,env(safe-area-inset-bottom))] z-20">
          <PhoneKindTabs
            kind={creation.postKind}
            onPick={(kind) => (kind === 'live' ? onGoLive?.() : creation.setPostKind(kind))}
          />
        </div>
      </div>
    );
  }

  /* ================= STEP 1: DROPZONE ================= */
  if (creation.step === 'dropzone') {
    return (
      <div className="min-h-screen bg-[#f6f6f7] text-black transition-colors dark:bg-[#0b0f1a] dark:text-white">
        <header className="flex items-center justify-between gap-2 px-4 py-5 sm:px-6">
          <button type="button" onClick={onClose} aria-label="Back to INFLIQ" className="cursor-pointer">
            <BrandMark variant="header" isDark={isDark} />
          </button>
          <StudioHeaderRight
            isDark={isDark}
            onToggleTheme={onToggleTheme}
            onOpenNotifications={onOpenNotifications}
          />
        </header>

        <div className="flex min-h-[calc(100vh-110px)] flex-col items-center justify-center gap-5 px-4 pb-12">
          <div
            {...getRootProps()}
            className={`flex h-[500px] sm:h-[563px] w-full max-w-[563px] flex-col items-center justify-center rounded-[32px] border border-dashed p-10 text-center shadow-xs transition dark:bg-[#111827] ${
              isDragActive
                ? 'border-[#5f03ff] bg-[#f2eefd]'
                : 'border-[#c8c8cc] bg-white dark:border-white/15'
            }`}
          >
            <input {...getInputProps()} />
            <img src={FIGMA_ICONS.typePost} alt="" className="h-[58px] w-[58px] object-contain" />
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#5f03ff] dark:text-[#b794ff]">
              {titleMap[creation.postKind] || 'Create a post'}
            </p>
            <p className="mt-2 text-[16px] font-medium text-black dark:text-white">
              {isDragActive ? 'Drop your media here' : 'Drag (or) Select photos & videos here'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isUploading}
                onClick={openFilePicker}
                className="inline-flex h-[46px] items-center gap-2.5 rounded-[12px] bg-black px-6 text-[14px] font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60 dark:bg-[#5f03ff] dark:hover:bg-[#4900cc] cursor-pointer"
              >
                <FigmaIcon src={FIGMA_ICONS.cursorSelect} mode="mask" className="h-4 w-4 text-white" />
                <span>
                  {isUploading ? `Uploading (${uploadProgress}%)...` : 'Select from computer'}
                </span>
              </button>
              {isTextKind(creation.postKind) && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => {
                    // Drops a photo left over from an earlier post.
                    creation.setSelectedMedia(creation.gallery[3]);
                    creation.setStep('details');
                  }}
                  className="inline-flex h-[46px] items-center rounded-[12px] border border-[#d0d5dd] px-5 text-[13.5px] font-semibold text-black transition hover:border-[#5f03ff] dark:border-white/20 dark:text-white cursor-pointer"
                >
                  {creation.postKind === 'hashtag' ? 'Write Ghost note' : 'Write Verified voice'}
                </button>
              )}
            </div>
          </div>
          <SavedWorkPanel onOpenDraft={creation.openDraft} />
        </div>
      </div>
    );
  }

  /* ================= STEP 2 + STEP 3 MODAL OVERLAY ================= */
  return (
    <div className="relative min-h-screen bg-[#f6f6f7] max-md:fixed max-md:inset-0 max-md:min-h-0 max-md:flex max-md:flex-col max-md:overflow-hidden max-md:bg-black! max-md:text-white text-black transition-colors dark:bg-[#0b0f1a] dark:text-white">
      {isPhone && (
        <PhoneStudioBar
          title="Create Post"
          left={
            <button
              type="button"
              onClick={() => creation.setStep('dropzone')}
              aria-label="Back to photos"
              className={PHONE_STUDIO_BUTTON}
            >
              <X className="h-5 w-5" />
            </button>
          }
          right={
            <button
              type="button"
              onClick={() => {
                if (cropMode) {
                  finishCrop();
                  return;
                }
                creation.setStep('details');
              }}
              aria-label={cropMode ? 'Done' : 'Next'}
              className={PHONE_STUDIO_BUTTON}
            >
              {cropMode ? <Check className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />}
            </button>
          }
        />
      )}

      {/* Studio Top Bar matching create_post_2.png */}
      <header className="max-md:hidden flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit studio"
            className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-white text-black shadow-xs transition hover:scale-105 dark:bg-[#111827] dark:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={
              creation.postKind === 'post'
                ? FIGMA_ICONS.typePost
                : creation.postKind === 'story'
                  ? FIGMA_ICONS.typeStory
                  : creation.postKind === 'hashtag'
                    ? FIGMA_ICONS.typeGhost
                    : creation.postKind === 'verified-voice'
                      ? FIGMA_ICONS.typeVerified
                      : FIGMA_ICONS.typeShort
            }
            alt=""
            className="h-[22px] w-[22px] object-contain"
          />
          <h1 className="text-[17px] font-medium text-black dark:text-white">
            {titleMap[creation.postKind] || 'Create a short'}
          </h1>
        </div>

        <StudioHeaderRight
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onOpenNotifications={onOpenNotifications}
        />
      </header>

      {/* Main 6-Panel Studio Grid matching create_post_2.png */}
      <div
        className={`mx-auto grid max-w-[1700px] grid-cols-1 lg:grid-cols-[290px_1fr_320px] gap-4 px-5 pb-8 max-md:flex max-md:min-h-0 max-md:w-full max-md:flex-1 max-md:flex-col max-md:gap-0 max-md:p-0 ${
          isPhone ? 'dark' : ''
        }`}
      >
        {/* LEFT COLUMN: Filters + Import Media */}
        <div className="space-y-4 max-md:contents">
          {/* Filters Panel (12 filters Aura..Halo) */}
          <section
            inert={isVideo}
            className={`rounded-[24px] bg-white p-4 shadow-[0_1px_6px_rgba(0,0,0,0.04)] inert:opacity-50 dark:border dark:border-white/10 dark:bg-[#111827] ${phonePanel('filters')}`}
          >
            <div className="mb-3 flex items-center gap-2 max-md:hidden">
              <FigmaIcon src={FIGMA_ICONS.studioFilters} mode="mask" className="h-4 w-4" />
              <h2 className="text-[13.5px] font-bold text-black dark:text-white">Filters</h2>
            </div>

            <div className="no-scrollbar grid grid-cols-3 gap-2.5 max-md:flex max-md:gap-2 max-md:overflow-x-auto">
              {creation.filters.map((f) => {
                const active = creation.activeFilter.id === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => creation.setActiveFilter(f)}
                    className="relative text-center cursor-pointer group max-md:shrink-0"
                  >
                    <div
                      className={`h-[64px] overflow-hidden rounded-[12px] border-2 transition max-md:h-[89px] max-md:w-[77px] max-md:rounded-[20px] ${
                        active ? 'border-[#5f03ff] max-md:border-white' : 'border-transparent group-hover:border-black/15'
                      }`}
                    >
                      <img
                        src={isPhone && !isVideo ? media.src : MEDIA.studio.filterThumb}
                        alt={f.name}
                        style={{ filter: f.css }}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span
                      className={`mt-1 block text-[11px] max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:mt-0 max-md:rounded-b-[20px] max-md:bg-linear-to-t max-md:from-black/85 max-md:to-transparent max-md:pt-4 max-md:pb-2 max-md:font-medium! max-md:text-white! max-md:uppercase ${
                        active
                          ? 'font-bold text-[#5f03ff] dark:text-[#b794ff]'
                          : 'font-medium text-[#555555] dark:text-slate-300'
                      }`}
                    >
                      {f.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Import Media Panel */}
          <section
            {...getRootProps()}
            className={`${isDragActive ? 'ring-2 ring-[#5f03ff]' : ''} max-md:hidden rounded-[24px] bg-white p-4 shadow-[0_1px_6px_rgba(0,0,0,0.04)] dark:border dark:border-white/10 dark:bg-[#111827]`}
          >
            <input {...getInputProps()} />
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImagePlus className="h-4 w-4 text-black dark:text-white" />
                <h2 className="text-[13.5px] font-bold text-black dark:text-white">Import Media</h2>
              </div>
              <button
                type="button"
                disabled={isUploading}
                onClick={openFilePicker}
                aria-label="Add media"
                className="inline-flex h-7 min-w-7 items-center justify-center rounded-full border border-[#d0d5dd] text-[10px] font-semibold text-black transition hover:border-[#5f03ff] hover:text-[#5f03ff] dark:border-white/20 dark:text-white cursor-pointer"
              >
                {isUploading ? <span className="px-1.5">{uploadProgress}%</span> : <Plus className="h-4 w-4" />}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[...imported, ...creation.gallery].map((g) => {
                const selected = creation.selectedMedia.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      if (selected) return;
                      creation.setSelectedMedia(g);
                      resetCrop();
                    }}
                    className="group relative h-[84px] overflow-hidden rounded-[14px] cursor-pointer"
                  >
                    {isVideoItem(g) ? (
                      <video src={g.src} muted playsInline preload="metadata" className="h-full w-full object-cover" />
                    ) : (
                      <img src={g.src} alt={g.label} className="h-full w-full object-cover" />
                    )}
                    <span
                      className={`absolute top-2 right-2 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border transition ${
                        selected
                          ? 'border-white bg-white/95 text-[#5f03ff]'
                          : 'border-white/80 bg-black/25'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3" strokeWidth={3} />}
                    </span>
                    <span className="absolute right-2 bottom-1.5 left-2 truncate text-left text-[11px] font-medium text-white drop-shadow">
                      {g.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* CENTER COLUMN: Checkerboard Preview Canvas + Audio Trimmer + Share Button */}
        <div className="flex flex-col gap-4 max-md:contents">
          {/* Canvas Card */}
          <div className="max-md:order-1 max-md:min-h-0! max-md:rounded-none max-md:border-0! max-md:bg-transparent! max-md:p-0! max-md:shadow-none relative flex flex-1 min-h-[420px] items-center justify-center overflow-hidden rounded-[24px] bg-white p-6 shadow-[0_1px_6px_rgba(0,0,0,0.04)] dark:border dark:border-white/10 dark:bg-[#111827]">
            {/* Subtle checkerboard dot/square canvas texture */}
            <div
              className="max-md:hidden pointer-events-none absolute inset-4 rounded-[18px] opacity-40 dark:opacity-15"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #ededf0 25%, transparent 25%), linear-gradient(-45deg, #ededf0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ededf0 75%), linear-gradient(-45deg, transparent 75%, #ededf0 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              }}
            />

            <div className="relative z-10 flex h-full w-full items-center justify-center">
              <div className="relative w-full max-w-[780px]">
                {isVideo ? (
                  <>
                    <video
                      src={media.src}
                      controls
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="max-h-[460px] max-md:max-h-[calc(100dvh-330px)] w-full rounded-[24px] bg-black object-contain shadow-xl"
                    />
                    <p className="mt-3 text-center text-[12px] text-[#737373] dark:text-slate-400">
                      Filters, text and image edits work on photos. Videos are posted as they are.
                    </p>
                  </>
                ) : cropMode ? (
                  <>
                    <div className="relative h-[420px] max-md:h-[calc(100dvh-400px)] w-full overflow-hidden rounded-[24px] bg-black shadow-xl">
                      <Cropper
                        image={media.src}
                        crop={crop}
                        zoom={zoom}
                        maxZoom={2.2}
                        aspect={cropShape ?? mediaShape}
                        mediaProps={/^https?:/i.test(media.src) ? { crossOrigin: 'anonymous' } : {}}
                        style={{ mediaStyle: { filter: filterString(edits) || undefined } }}
                        onMediaLoaded={(size) => setMediaShape(size.naturalWidth / size.naturalHeight)}
                        onCropChange={setCrop}
                        onZoomChange={setZoom}
                        onCropComplete={(percent, pixels) => {
                          pendingCrop.current = { percent, pixels };
                        }}
                      />
                    </div>
                    <div className="mt-3 flex flex-wrap justify-center gap-2" role="group" aria-label="Crop shape">
                      {CROP_SHAPES.map(([name, shape]) => (
                        <button
                          key={name}
                          type="button"
                          aria-pressed={cropShape === shape}
                          onClick={() => setCropShape(shape)}
                          className={`rounded-full border px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                            cropShape === shape
                              ? 'border-[#5f03ff] bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff]'
                              : 'border-[#e5e5ea] bg-white text-black dark:border-white/15 dark:bg-[#111827] dark:text-white'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <StudioCanvas
                    src={media.src}
                    edits={edits}
                    onMoveText={moveText}
                    maxHeight={isPhone ? Math.max(180, window.innerHeight - 330) : undefined}
                  >
                    {cropButton}
                  </StudioCanvas>
                )}
                {cropMode && !isVideo && cropButton}
              </div>
            </div>
          </div>

          {/* Audio Card + Waveform + Share Button */}
          <section
            className={`relative rounded-[24px] bg-white px-5 pt-4 pb-12 shadow-[0_1px_6px_rgba(0,0,0,0.04)] dark:border dark:border-white/10 dark:bg-[#111827] ${phonePanel('audio')}`}
          >
            <div className="mb-3.5 flex items-center justify-between max-md:mb-2 max-md:block">
              <div className="flex items-center gap-2 max-md:hidden">
                <FigmaIcon src={FIGMA_ICONS.studioAudio} mode="mask" className="h-4 w-4" />
                <h2 className="text-[13.5px] font-bold text-black dark:text-white">Audio</h2>
              </div>
              <label className="flex items-center gap-2 text-[12px] text-[#737373] dark:text-slate-400 max-md:h-[48px] max-md:rounded-[14px] max-md:bg-white/15 max-md:px-3.5">
                <Search className="h-4 w-4 text-black dark:text-slate-300" />
                <input
                  type="search"
                  value={creation.audioSearch}
                  onChange={(e) => creation.setAudioSearch(e.target.value)}
                  placeholder="Search trending audio"
                  aria-label="Search audio tracks"
                  className="w-44 bg-transparent outline-none max-md:w-full max-md:text-[16px]"
                />
              </label>
            </div>

            <p className="mb-1 flex items-center gap-2 text-[14px] font-medium md:hidden">
              <TrendingUp className="h-4 w-4" /> Trending
            </p>
            <div className="no-scrollbar flex gap-5 overflow-x-auto pb-3 max-md:max-h-[26dvh] max-md:flex-col max-md:gap-1 max-md:overflow-x-hidden max-md:overflow-y-auto">
              {creation.audioMessage && (
                <p role="status" className="py-4 text-[12px] text-[#737373] dark:text-slate-400">
                  {creation.audioMessage}
                </p>
              )}
              {creation.tracks.map((t) => {
                const selected = creation.selectedAudio?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      creation.setSelectedAudio(selected ? null : t);
                    }}
                    className={`flex shrink-0 items-center gap-3 rounded-[12px] p-1.5 text-left transition cursor-pointer ${
                      selected ? 'bg-[#f2eefd] dark:bg-[#5f03ff]/20' : 'hover:bg-black/5'
                    }`}
                  >
                    {t.cover ? (
                      <img src={t.cover} alt="" className="h-[46px] w-[46px] rounded-[10px] object-cover" />
                    ) : (
                      <span className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-[10px] bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/25">
                        <Music className="h-5 w-5" />
                      </span>
                    )}
                    <div>
                      <p className="text-[13.5px] font-bold text-black dark:text-white">
                        {t.title}
                      </p>
                      <p className="text-[11px] text-[#737373] dark:text-slate-400">
                        {t.artist} | {t.bpm} | {t.duration}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 dark:bg-white/20 max-md:hidden" />

            <AudioTrimmer
              track={creation.selectedAudio}
              paused={creation.step === 'details'}
              initial={creation.audioTrim}
              onTrim={creation.setTrim}
            />

            {/* Bottom Centered Share Button matching create_post_2.png */}
            <div className="mt-4 flex justify-center max-md:hidden">
              <button
                type="button"
                onClick={() => {
                  finishCrop();
                  creation.setStep('details');
                }}
                className="inline-flex h-[46px] w-[154px] items-center justify-center gap-2 rounded-[12px] bg-[#5f03ff] text-[14px] font-semibold text-white shadow-md shadow-[#5f03ff]/25 transition hover:bg-[#4900cc] cursor-pointer"
              >
                <FigmaIcon src={FIGMA_ICONS.sendOutline} mode="mask" className="h-4 w-4 text-white" />
                <span>Share</span>
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Text Inspector + Image Edit */}
        <div className="space-y-4 max-md:contents">
          {isPhone && phoneTab === 'text' && !isVideo && (
            <div className="order-2 shrink-0 px-[23px] pt-2">
              <input
                type="text"
                value={overlayText}
                onChange={(e) => creation.setOverlayText(e.target.value)}
                placeholder="Type text"
                aria-label="Text on picture"
                maxLength={200}
                className="h-[46px] w-full rounded-[14px] bg-white/15 px-4 text-[16px] text-white outline-none placeholder:text-white/60"
              />
              <div className="flex h-[64px] items-center">
                {phoneTextTool === 'font' && (
                  <div className="no-scrollbar flex gap-2 overflow-x-auto">
                    {TEXT_FONTS.map(([name, font]) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={textStyle.font === font}
                        onClick={() => patchText({ font })}
                        style={{ fontFamily: font }}
                        className={`h-9 shrink-0 rounded-full px-4 text-[14px] cursor-pointer ${
                          textStyle.font === font ? 'bg-white text-black' : 'bg-white/20'
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                )}
                {phoneTextTool === 'color' && (
                  <div className="flex w-full items-center justify-between">
                    {TEXT_SWATCHES.map((color) => (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Text colour ${color}`}
                        aria-pressed={textColor === color}
                        onClick={() => creation.setTextColor(color)}
                        style={{ background: color }}
                        className={`h-8 w-8 rounded-full border-2 cursor-pointer ${
                          textColor === color ? 'scale-115 border-white' : 'border-white/40'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => creation.setTextColor(e.target.value)}
                      aria-label="Any text colour"
                      className="h-8 w-8 rounded-full bg-transparent cursor-pointer"
                    />
                  </div>
                )}
                {phoneTextTool === 'size' && (
                  <PhoneSlider
                    label="Text size"
                    value={textStyle.size}
                    min={18}
                    max={96}
                    onChange={(size) => patchText({ size })}
                  />
                )}
              </div>
              <div className="mb-2 flex h-[52px] items-center justify-around rounded-full bg-white/15">
                {(
                  [
                    ['Font', phoneTextTool === 'font', () => setPhoneTextTool('font'), <span key="i" className="text-[19px] font-medium">Aa</span>],
                    ['Text colour', phoneTextTool === 'color', () => setPhoneTextTool('color'), <Palette key="i" className="h-5 w-5" />],
                    [
                      'Alignment',
                      false,
                      () =>
                        creation.setTextAlign(
                          ALIGN_ORDER[(ALIGN_ORDER.findIndex((a) => a === textAlign) + 1) % ALIGN_ORDER.length]!
                        ),
                      textAlign === 'left' ? <AlignLeft key="i" className="h-5 w-5" /> : textAlign === 'right' ? <AlignRight key="i" className="h-5 w-5" /> : <AlignCenter key="i" className="h-5 w-5" />,
                    ],
                    [
                      'Text background',
                      textStyle.effect === 'box',
                      () => patchText({ effect: textStyle.effect === 'box' ? 'shadow' : 'box' }),
                      <Square key="i" className="h-5 w-5" />,
                    ],
                    ['Text size', phoneTextTool === 'size', () => setPhoneTextTool('size'), <Type key="i" className="h-5 w-5" />],
                  ] as const
                ).map(([name, on, act, icon]) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    aria-pressed={on}
                    onClick={act}
                    className={`inline-flex h-11 w-11 items-center justify-center cursor-pointer ${on ? '' : 'opacity-55'}`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
          )}
          {isPhone && phoneTab === 'image' && !isVideo && (
            <div className="order-2 shrink-0 px-[23px] pt-2 pb-3">
              {imageTools
                .filter((tool) => tool.label === phoneImageTool)
                .map((tool) => (
                  <PhoneSlider
                    key={tool.label}
                    label={tool.label}
                    value={tool.value}
                    min={tool.min}
                    max={tool.max}
                    onChange={tool.set}
                  />
                ))}
              <div className="mt-3 flex justify-between gap-1">
                {imageTools.map((tool) => {
                  const Icon = tool.icon;
                  const on = tool.label === phoneImageTool;
                  return (
                    <button
                      key={tool.label}
                      type="button"
                      aria-label={tool.label}
                      aria-pressed={on}
                      onClick={() => setPhoneImageTool(tool.label)}
                      className={`inline-flex h-[clamp(42px,13vw,56px)] w-[clamp(42px,13vw,56px)] items-center justify-center rounded-full text-black cursor-pointer ${
                        on ? 'bg-white' : 'bg-white/50'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {/* Text Controls Card */}
          <section
            inert={isVideo}
            className="max-md:hidden rounded-[24px] bg-white p-4 space-y-3.5 shadow-[0_1px_6px_rgba(0,0,0,0.04)] inert:opacity-50 dark:border dark:border-white/10 dark:bg-[#111827]"
          >
            <div className="flex items-center gap-2">
              <FigmaIcon src={FIGMA_ICONS.studioText} mode="mask" className="h-4 w-4" />
              <h2 className="text-[13.5px] font-bold text-black dark:text-white">Text</h2>
            </div>

            <div className="flex items-center justify-between rounded-[10px] border border-[#e5e5ea] px-3 py-2 dark:border-white/15">
              <input
                type="text"
                value={creation.overlayText}
                onChange={(e) => creation.setOverlayText(e.target.value)}
                placeholder="Type text"
                aria-label="Text on picture"
                maxLength={200}
                className="w-full bg-transparent text-[13px] text-black outline-none dark:text-white"
              />
              <label className="relative inline-flex h-4 w-4 shrink-0" title="Font">
                <ChevronDown className="h-4 w-4 text-[#737373]" />
                <select
                  value={textStyle.font}
                  onChange={(e) => patchText({ font: e.target.value })}
                  aria-label="Font"
                  className="absolute inset-0 h-full w-full opacity-0 dark:bg-[#111827] cursor-pointer"
                >
                  {TEXT_FONTS.map(([name, font]) => (
                    <option key={name} value={font}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
              <StudioSelect
                label="Text weight"
                value={textStyle.weight}
                options={[[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [700, 'Bold'], [800, 'Extra bold']]}
                onChange={(v) => patchText({ weight: Number(v) })}
              />
              <StudioSelect
                label="Text size"
                value={textStyle.size}
                options={[18, 24, 34, 42, 56, 72, 96].map((n) => [n, `↑ ${n}px`] as const)}
                onChange={(v) => patchText({ size: Number(v) })}
              />
              <StudioSelect
                label="Line height"
                value={textStyle.lineHeight}
                options={[[1.05, '≡ Auto'], [1.2, '≡ 1.2'], [1.5, '≡ 1.5'], [2, '≡ 2']]}
                onChange={(v) => patchText({ lineHeight: Number(v) })}
              />
              <StudioSelect
                label="Letter spacing"
                value={textStyle.spacing}
                options={[-2, 0, 2, 5, 10, 20].map((n) => [n, `[||] ${n}%`] as const)}
                onChange={(v) => patchText({ spacing: Number(v) })}
              />
            </div>

            <div>
              <p className="mb-2 text-[12px] font-bold text-black dark:text-white">Alignment</p>
              <div className="flex items-center gap-2">
                <div className="flex flex-1 items-center justify-between rounded-[10px] border border-[#e5e5ea] px-2.5 py-1.5 dark:border-white/15">
                  {([
                    ['left', AlignLeft],
                    ['center', AlignCenter],
                    ['right', AlignRight],
                    ['justify', AlignJustify],
                  ] as const).map(([align, Icon]) => (
                    <button
                      key={align}
                      type="button"
                      aria-label={`Align ${align}`}
                      aria-pressed={creation.textAlign === align}
                      onClick={() => creation.setTextAlign(align)}
                      className={`p-1 rounded cursor-pointer ${
                        creation.textAlign === align
                          ? 'text-[#5f03ff]'
                          : 'text-[#555555] dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>

                <div className="flex flex-1 items-center justify-between rounded-[10px] border border-[#e5e5ea] px-2.5 py-1.5 text-[12px] font-bold dark:border-white/15">
                  <button
                    type="button"
                    aria-label="Bold"
                    aria-pressed={isBold}
                    onClick={() => patchText({ weight: isBold ? 400 : 700 })}
                    className={`px-1 cursor-pointer ${isBold ? 'text-[#5f03ff]' : 'text-[#555555]'}`}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    aria-label="Italic"
                    aria-pressed={textStyle.italic}
                    onClick={() => patchText({ italic: !textStyle.italic })}
                    className={`px-1 italic cursor-pointer ${
                      textStyle.italic ? 'text-[#5f03ff]' : 'text-[#555555]'
                    }`}
                  >
                    I
                  </button>
                  <button
                    type="button"
                    aria-label="Underline"
                    aria-pressed={textStyle.underline}
                    onClick={() => patchText({ underline: !textStyle.underline })}
                    className={`px-1 underline cursor-pointer ${
                      textStyle.underline ? 'text-[#5f03ff]' : 'text-[#555555]'
                    }`}
                  >
                    U
                  </button>
                  <button
                    type="button"
                    onClick={() => patchText({ weight: 400, italic: false, underline: false })}
                    title="Reset text formatting"
                    aria-label="Reset text formatting"
                    className="px-1 text-[#555555] hover:text-[#5f03ff] cursor-pointer"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[12px] font-bold text-black dark:text-white">Appearance</p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex items-center gap-2 rounded-[10px] border border-[#e5e5ea] px-3 py-2 text-[12px] dark:border-white/15 cursor-pointer">
                  <input
                    type="color"
                    value={creation.textColor}
                    onChange={(e) => creation.setTextColor(e.target.value)}
                    className="h-4 w-4 shrink-0 cursor-pointer border-0 bg-transparent p-0"
                  />
                  <span className="text-[#555555] dark:text-slate-300">{creation.textColor}</span>
                </label>
                <select
                  value={textStyle.blend}
                  onChange={(e) => patchText({ blend: e.target.value as StudioText['blend'] })}
                  aria-label="Text blend mode"
                  className="rounded-[10px] border border-[#e5e5ea] bg-transparent px-3 py-2 text-[12px] text-[#555555] outline-none dark:border-white/15 dark:bg-[#111827] dark:text-slate-300 cursor-pointer"
                >
                  <option value="normal">Normal</option>
                  <option value="multiply">Multiply</option>
                  <option value="screen">Screen</option>
                  <option value="overlay">Overlay</option>
                </select>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={textStyle.opacity}
                onChange={(e) => patchText({ opacity: Number(e.target.value) })}
                aria-label="Text opacity"
                className="mt-3 w-full accent-black dark:accent-[#5f03ff]"
              />
            </div>

            <div>
              <p className="mb-2 text-[12px] font-bold text-black dark:text-white">Effects</p>
              <div className="grid grid-cols-3 gap-2">
                {TEXT_EFFECTS.map((eff) => (
                  <button
                    key={eff.id}
                    type="button"
                    aria-pressed={textStyle.effect === eff.id}
                    onClick={() => patchText({ effect: textStyle.effect === eff.id ? 'none' : eff.id })}
                    className={`rounded-[12px] border px-2 py-2.5 text-center text-[11.5px] font-medium whitespace-nowrap transition cursor-pointer ${
                      textStyle.effect === eff.id
                        ? 'border-[#5f03ff] bg-[#f2eefd] text-[#5f03ff] dark:bg-[#5f03ff]/20 dark:text-[#b794ff]'
                        : 'border-[#e5e5ea] text-black hover:border-[#5f03ff] dark:border-white/15 dark:text-white'
                    }`}
                  >
                    {eff.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Image Edit Sliders Card */}
          <section
            inert={isVideo}
            className="max-md:hidden rounded-[24px] bg-white p-4 space-y-3.5 shadow-[0_1px_6px_rgba(0,0,0,0.04)] inert:opacity-50 dark:border dark:border-white/10 dark:bg-[#111827]"
          >
            <div className="flex items-center gap-2">
              <FigmaIcon src={FIGMA_ICONS.studioImageEdit} mode="mask" className="h-4 w-4" />
              <h2 className="text-[13.5px] font-bold text-black dark:text-white">Image Edit</h2>
            </div>

            {imageTools.map((item) => {
              const Icon = item.icon;
              return (
                <label key={item.label} className="grid grid-cols-[110px_1fr] items-center gap-3 text-[12px]">
                  <span className="flex items-center gap-2 font-medium text-[#333333] dark:text-slate-300">
                    <Icon className="h-4 w-4 text-[#333333] dark:text-slate-300" />
                    {item.label}
                  </span>
                  <input
                    type="range"
                    min={item.min || 0}
                    max={item.max || 100}
                    value={item.value}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className="w-full accent-black dark:accent-[#5f03ff]"
                  />
                </label>
              );
            })}
          </section>
        </div>
      </div>

      {isPhone && (
        <div className="shrink-0 px-[23px] pt-2 pb-[max(24px,env(safe-area-inset-bottom))]">
          <PhoneStudioTabs tab={phoneTab} onPick={setPhoneTab} />
        </div>
      )}

      {/* ================= PHONE: SHARE POST ================= */}
      {isPhone && creation.step === 'details' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share post"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white bg-linear-to-b from-[#e4e4e4] to-white to-[230px] text-black dark:bg-[#0b0f1a] dark:from-[#1e293b] dark:to-[#0b0f1a] dark:text-white"
        >
          <PhoneStudioBar
            title="Share Post"
            left={
              <button
                type="button"
                onClick={() => creation.setStep('editor')}
                aria-label="Close share sheet"
                className={SHARE_BUTTON}
              >
                <X className="h-5 w-5" />
              </button>
            }
            right={
              <button
                type="button"
                onClick={() => setShowSchedule((s) => !s)}
                aria-label="Schedule this post"
                aria-expanded={showSchedule}
                className={SHARE_BUTTON}
              >
                <Clock className="h-5 w-5" />
              </button>
            }
          />
          <div className="flex flex-1 flex-col px-[23px] pb-[max(32px,env(safe-area-inset-bottom))]">
            {showSchedule && (
              <div className="mb-3 flex items-center gap-2">
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  aria-label="Schedule date and time"
                  className="h-11 min-w-0 flex-1 rounded-[12px] border border-black/15 bg-white px-3 text-[14px] dark:border-white/20 dark:bg-[#111827]"
                />
                <button
                  type="button"
                  disabled={!scheduleAt || creation.isScheduling || creation.isPreparing}
                  onClick={() => void creation.schedulePost(scheduleAt, prepareMedia)}
                  className="h-11 shrink-0 rounded-[12px] bg-black px-4 text-[14px] font-medium text-white disabled:opacity-50 dark:bg-[#5f03ff] cursor-pointer"
                >
                  {creation.isScheduling ? 'Scheduling…' : 'Schedule'}
                </button>
              </div>
            )}
            <div className="flex max-h-[330px] shrink-0 items-center justify-center overflow-hidden rounded-[25px]">
              {isVideo ? (
                <video src={media.src} muted controls playsInline className="max-h-[330px] w-full bg-black object-contain" />
              ) : (
                <StudioCanvas src={media.src} edits={edits} onMoveText={moveText} maxHeight={330} />
              )}
            </div>
            <textarea
              rows={3}
              maxLength={3000}
              value={creation.caption}
              onChange={(e) => creation.setCaption(e.target.value)}
              placeholder="Type caption"
              aria-label="Caption"
              className="mt-[18px] w-full shrink-0 resize-none bg-transparent text-[16px] outline-none placeholder:text-black/45 dark:placeholder:text-white/50"
            />
            {creation.captionError && (
              <p role="alert" className="mb-2 text-[12px] text-[#e11d48]">
                {creation.captionError}
              </p>
            )}
            <div className={SHARE_ROW}>
              <Music className="h-6 w-6 shrink-0" />
              {pickedTrack?.cover && (
                <img src={pickedTrack.cover} alt="" className="h-[29px] w-[29px] shrink-0 rounded-[7px] object-cover" />
              )}
              <select
                value={pickedTrack?.id ?? 'None'}
                onChange={(e) =>
                  creation.setSelectedAudio(musicOptions.find((t) => t.id === e.target.value) ?? null)
                }
                aria-label="Music and audio"
                className="h-10 w-full min-w-0 appearance-none bg-transparent text-[15px] font-medium outline-none dark:bg-[#0b0f1a]"
              >
                <option value="None">Add music</option>
                {musicOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="shrink-0 border-t border-dashed border-black/25 py-4 text-[16px] dark:border-white/20">
              <TagPeople key={creation.composerId} value={creation.tagged} onChange={creation.setTagged} plain />
            </div>
            <label className={SHARE_ROW}>
              <button type="button" onClick={useMyLocation} aria-label="Use my location" className="shrink-0 cursor-pointer">
                <MapPin className="h-6 w-6" />
              </button>
              <input
                type="text"
                value={creation.location}
                onChange={(e) => creation.setLocation(e.target.value)}
                placeholder="Add Location"
                aria-label="Location"
                className="h-10 w-full min-w-0 bg-transparent text-[16px] font-medium outline-none placeholder:text-black dark:placeholder:text-white"
              />
            </label>
            <div className="shrink-0 border-t border-dashed border-black/25 dark:border-white/20" />
            <button
              type="button"
              disabled={creation.isPublishing || creation.isPreparing}
              onClick={() => void publish()}
              className="mt-auto inline-flex h-[55px] w-full shrink-0 translate-y-0 items-center justify-center gap-2.5 rounded-[10px] bg-[#5f03ff] text-[16px] font-medium text-white disabled:opacity-60 cursor-pointer"
            >
              <FigmaIcon src={FIGMA_ICONS.sendOutline} mode="mask" className="h-5 w-5 text-white" />
              {creation.isPreparing ? 'Preparing...' : creation.isPublishing ? 'Sharing...' : 'Share'}
            </button>
            <button
              type="button"
              disabled={creation.isSavingDraft || creation.isPreparing}
              onClick={() => void creation.saveDraft(prepareMedia)}
              className="mx-auto mt-3 shrink-0 text-[14px] font-medium text-[#5f03ff] disabled:opacity-60 dark:text-[#b794ff] cursor-pointer"
            >
              {creation.isSavingDraft ? 'Saving…' : 'Save draft'}
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: SHARE / POST MODAL OVERLAY ================= */}
      {!isPhone && creation.step === 'details' && (
        <div
          onClick={() => creation.setStep('editor')}
          className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[920px] max-h-[92vh] overflow-y-auto rounded-[32px] sm:rounded-[40px] bg-white p-6 sm:p-8 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
          >
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={authUser?.avatar || defaultAvatar}
                  alt={authUser?.name || authUser?.username || 'Profile'}
                  className="h-11 w-11 rounded-full object-cover bg-[#f2eefd]"
                />
                <span className="text-[16px] font-bold text-black dark:text-white">
                  {authUser?.name || authUser?.username || 'INFLIQ User'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => creation.setStep('editor')}
                aria-label="Close share sheet"
                className="rounded-lg p-1.5 text-[#555555] hover:bg-black/5 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <label className="block">
              <span className="text-[14px] font-medium text-black dark:text-white">Message</span>
              <div className="mt-2 rounded-[14px] border border-[#d0d5dd] bg-white p-4 dark:border-white/15 dark:bg-[#141226]">
                <textarea
                  rows={5}
                  maxLength={3000}
                  value={creation.caption}
                  onChange={(e) => creation.setCaption(e.target.value)}
                  placeholder="Type"
                  className="w-full resize-none bg-transparent text-[14px] text-black outline-none placeholder:text-[#8e8e93] dark:text-white"
                />
                <div className="mt-2 flex items-center justify-between text-[#8e8e93]">
                  <button
                    type="button"
                    onClick={() => creation.setCaption(`${creation.caption}${creation.caption ? ' ' : ''}✨`)}
                    aria-label="Insert sparkle emoji"
                    className="hover:text-[#5f03ff] cursor-pointer"
                  >
                    <Smile className="h-4 w-4" />
                  </button>
                  <span className="text-[12px]">{creation.caption.length}/3000</span>
                </div>
              </div>
              {creation.captionError && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#e11d48]">
                  {creation.captionError}
                </p>
              )}
            </label>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-medium text-black dark:text-white">Location</span>
                  <button
                    type="button"
                    onClick={useMyLocation}
                    className="text-[11.5px] font-semibold text-[#5f03ff] hover:underline dark:text-[#b794ff] cursor-pointer"
                  >
                    Use GPS
                  </button>
                </div>
                <label className="mt-1.5 flex h-[46px] items-center justify-between rounded-[12px] border border-[#d0d5dd] px-3.5 text-[13.5px] dark:border-white/15">
                  <span className="flex flex-1 items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#737373]" />
                    <input
                      type="text"
                      value={creation.location}
                      onChange={(e) => creation.setLocation(e.target.value)}
                      placeholder="Add location"
                      className="w-full bg-transparent outline-none placeholder:text-[#737373]"
                    />
                  </span>
                  <ChevronDown className="h-4 w-4 text-[#737373]" />
                </label>
              </div>

              <div>
                <span className="text-[14px] font-medium text-black dark:text-white">Tag</span>
                <TagPeople key={creation.composerId} value={creation.tagged} onChange={creation.setTagged} />
              </div>

              <div>
                <span className="text-[14px] font-medium text-black dark:text-white">Music &amp; Audio</span>
                <label className="mt-1.5 flex h-[46px] items-center gap-2 rounded-[12px] border border-[#d0d5dd] px-3.5 text-[13.5px] dark:border-white/15">
                  <Music className="h-4 w-4 shrink-0 text-[#737373]" />
                  <select
                    value={creation.selectedAudio?.id ?? 'None'}
                    onChange={(e) =>
                      creation.setSelectedAudio(musicOptions.find((t) => t.id === e.target.value) ?? null)
                    }
                    aria-label="Music and audio"
                    className="w-full bg-transparent outline-none dark:bg-[#111827]"
                  >
                    <option value="None">No background audio</option>
                    {musicOptions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} — {t.artist}
                      </option>
                    ))}
                  </select>
                </label>
                {creation.selectedAudio && creation.audioTrim && (
                  <p className="mt-1 text-[11px] text-[#737373] dark:text-slate-400">
                    Plays {Math.round(creation.audioTrim.start)}s to {Math.round(creation.audioTrim.end)}s. Go back
                    to change it.
                  </p>
                )}
              </div>

              {!isTextKind(creation.postKind) && (
                <div>
                  <span className="text-[14px] font-medium text-black dark:text-white">
                    Format &amp; Filter
                  </span>
                  <div className="mt-1.5 flex gap-2">
                    <select
                      value={creation.postKind}
                      onChange={(e) => creation.setPostKind(e.target.value)}
                      aria-label="Format"
                      className="h-[46px] flex-1 rounded-[12px] border border-[#d0d5dd] bg-transparent px-3 text-[13px] outline-none dark:border-white/15 dark:bg-[#111827]"
                    >
                      <option value="post">Feed Post</option>
                      <option value="story">Story</option>
                      <option value="short">Reel / Short</option>
                    </select>
                    <select
                      value={creation.activeFilter.id}
                      disabled={isVideo}
                      onChange={(e) => {
                        const picked = creation.filters.find((f) => f.id === e.target.value);
                        if (picked) creation.setActiveFilter(picked);
                      }}
                      aria-label="Filter"
                      className="h-[46px] flex-1 rounded-[12px] border border-[#d0d5dd] bg-transparent px-3 text-[13px] outline-none dark:border-white/15 dark:bg-[#111827]"
                    >
                      {creation.filters.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="my-6 border-t border-dashed border-[#d9d9d9] dark:border-white/15" />

            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                disabled={creation.isPublishing || creation.isPreparing}
                onClick={() => void publish()}
                className="inline-flex h-[48px] w-[156px] items-center justify-center gap-2 rounded-[12px] bg-[#5f03ff] text-[14.5px] font-semibold text-white shadow-md shadow-[#5f03ff]/25 transition hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer"
              >
                <FigmaIcon src={FIGMA_ICONS.sendOutline} mode="mask" className="h-4 w-4 text-white" />
                <span>{creation.isPreparing ? 'Preparing...' : creation.isPublishing ? 'Posting...' : 'Post'}</span>
              </button>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={creation.isSavingDraft || creation.isPreparing}
                  onClick={() => void creation.saveDraft(prepareMedia)}
                  className={SMALL_BTN}
                >
                  {creation.isSavingDraft ? 'Saving…' : 'Save draft'}
                </button>
                <input
                  type="datetime-local"
                  value={scheduleAt}
                  onChange={(e) => setScheduleAt(e.target.value)}
                  aria-label="Schedule date and time"
                  className="h-8 rounded-full border border-black/15 bg-transparent px-3 text-xs dark:border-white/20"
                />
                <button
                  type="button"
                  disabled={!scheduleAt || creation.isScheduling || creation.isPreparing}
                  onClick={() => void creation.schedulePost(scheduleAt, prepareMedia)}
                  className={SMALL_BTN}
                >
                  {creation.isScheduling ? 'Scheduling…' : 'Schedule'}
                </button>
              </div>

              {creation.publishedBanner && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Post shared to your INFLIQ feed!
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
