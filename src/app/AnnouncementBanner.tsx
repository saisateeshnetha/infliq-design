/**
 * @module app/AnnouncementBanner.tsx
 * Maintenance notice or announcement sent from the admin panel.
 */
import { useState } from 'react';
import { useGetPublicAppConfigQuery, useGetPublicBannersQuery } from '@/services/api';

export function AnnouncementBanner() {
  const [dismissedBannerId, setDismissedBannerId] = useState<string | null>(null);
  const { data: appConfig } = useGetPublicAppConfigQuery({ platform: 'web' });
  const { data: bannersData } = useGetPublicBannersQuery({ platform: 'web' });
  const activeBanner = Array.isArray(bannersData?.banners)
    ? bannersData.banners.find((b) => String(b.id || '') !== dismissedBannerId)
    : undefined;

  if (!appConfig?.maintenanceMode && !activeBanner) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-40 max-w-sm rounded-2xl border border-[#5f03ff]/30 bg-white/95 px-4 py-3 text-xs text-black shadow-lg backdrop-blur dark:border-[#5f03ff]/40 dark:bg-[#111827]/95 dark:text-white"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-[#5f03ff] dark:text-[#b794ff]">
            {appConfig?.maintenanceMode
              ? 'Scheduled Maintenance'
              : String(activeBanner?.title || 'Announcement')}
          </p>
          <p className="mt-0.5 text-slate-600 dark:text-slate-300">
            {appConfig?.maintenanceMode
              ? appConfig.maintenanceMessage || 'Some features may be temporarily unavailable.'
              : String(activeBanner?.message || activeBanner?.body || '')}
          </p>
        </div>
        {!appConfig?.maintenanceMode && activeBanner && (
          <button
            type="button"
            onClick={() => setDismissedBannerId(String(activeBanner.id || ''))}
            className="shrink-0 text-[11px] font-semibold text-slate-400 hover:text-black dark:hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
