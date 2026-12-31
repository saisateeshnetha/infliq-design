/**
 * @module pages/community/components/CommunityPicture.tsx
 * A community's cover or icon, with a stand-in when there is none or it does not load.
 */
import { useState, type ReactNode } from 'react';
import { UsersRound } from 'lucide-react';

interface CommunityPictureProps {
  src?: string;
  alt?: string;
  className: string;
  /** Shown instead of a missing picture; a people icon by default. */
  fallback?: ReactNode;
}

const PEOPLE_ICON = (
  <span className="flex h-full min-h-[inherit] w-full items-center justify-center">
    <UsersRound className="h-9 w-9 text-[#5f03ff]/60 dark:text-[#b794ff]/60" />
  </span>
);

export function CommunityPicture({ src, alt = '', className, fallback = PEOPLE_ICON }: CommunityPictureProps) {
  const [failedSrc, setFailedSrc] = useState('');
  if (!src || src === failedSrc) return fallback;
  return <img src={src} alt={alt} onError={() => setFailedSrc(src)} className={className} />;
}
