/**
 * @module views/community/CommunityHomeView.tsx
 * Community module view component (CommunityHomeView).
 */
import { useState } from 'react';
import { MoreVertical, Orbit, X } from 'lucide-react';
import logoSpark from '../../assets/logo-black.svg';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { useGetCommunityMembersQuery } from '../../services/infliqApi';
import type { useCommunityController } from '../../controllers/useCommunityController';
import { EmptyState } from '../components/common';

interface CommunityHomeViewProps {
  community: ReturnType<typeof useCommunityController>;
  onOpenProfile?: (userId: string, username?: string) => void;
  suggestedProfiles?: Array<{ id: string; name: string; avatar?: string }>;
}

export function CommunityHomeView({
  community,
  onOpenProfile,
  suggestedProfiles = [],
}: CommunityHomeViewProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [membersTarget, setMembersTarget] = useState<{ id: string; name: string } | null>(null);
  const { data: membersData } = useGetCommunityMembersQuery(membersTarget?.id || '', {
    skip: !membersTarget?.id,
  });
  const apiMembers = Array.isArray(membersData?.members)
    ? (membersData.members as Array<Record<string, unknown>>)
    : [];

  return (
    <div className="mx-auto w-full max-w-[776px] space-y-6 px-3 py-4 sm:px-5">
      {community.featured.length === 0 && (
        <EmptyState
          title="No communities yet"
          description="Discover and join communities to see updates here."
        />
      )}
      {community.featured.map((group) => (
        <article
          key={group.id}
          className="overflow-hidden rounded-[25px] border border-[#e8e8ee] bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] dark:border-white/10 dark:bg-[#1e1d30]"
        >
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {group.iconSrc ? (
                <img src={group.iconSrc} alt="" className="h-[42px] w-[42px] rounded-full object-contain" />
              ) : (
                <span className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-[#dbeafe] text-[#1d4ed8]">
                  <Orbit className="h-5 w-5" />
                </span>
              )}
              <h2 className="text-[16px] font-bold text-black dark:text-white">{group.name}</h2>
            </div>
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenuId((cur) => (cur === group.id ? null : group.id))}
                aria-label="Community options"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f4f4f6] text-black hover:bg-black/10 dark:bg-white/10 dark:text-slate-200 cursor-pointer"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {openMenuId === group.id && (
                <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-10 z-20 w-40 rounded-[14px] border border-black/10 bg-white p-1.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#1e1d30]">
                  <button
                    type="button"
                    onClick={() => {
                      community.toggleJoinFeatured(group.id);
                      setOpenMenuId(null);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    {group.joined ? 'Leave group' : 'Join group'}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="h-[220px] sm:h-[260px] overflow-hidden rounded-[20px]">
            <img
              src={group.image || logoSpark}
              alt={group.name}
              className={`h-full w-full ${group.image ? 'object-cover' : 'object-contain p-12 bg-[#f2eefd] dark:bg-[#16132b]'}`}
            />
          </div>

          <p className="mt-4 text-[14px] leading-relaxed text-[#222222] dark:text-slate-300">
            {group.description}
          </p>

          <div className="mt-5 flex items-center justify-between">
            <div className="flex items-center -space-x-2">
              {group.members.map((m, i) => {
                const matched = suggestedProfiles[i % Math.max(1, suggestedProfiles.length)];
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => matched && onOpenProfile?.(matched.id, matched.name)}
                    aria-label={matched ? `View ${matched.name}` : 'View member profile'}
                    className="rounded-full transition hover:scale-110 hover:z-10 cursor-pointer"
                  >
                    <img
                      src={m}
                      alt={matched?.name || ''}
                      className="h-9 w-9 rounded-full border-2 border-white object-cover dark:border-[#1e1d30]"
                    />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMembersTarget({ id: group.id, name: group.name })}
                aria-label={`View members of ${group.name}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#eef0ff] text-[11px] font-bold text-[#5f03ff] transition hover:scale-110 dark:border-[#1e1d30] dark:bg-[#5f03ff]/30 dark:text-[#b794ff] cursor-pointer"
              >
                {group.extraCount}
              </button>
            </div>

            <button
              type="button"
              onClick={() => community.toggleJoinFeatured(group.id)}
              className={`h-[38px] rounded-full px-8 text-[13px] font-semibold transition cursor-pointer ${
                group.joined
                  ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                  : 'bg-black text-white hover:bg-neutral-800 dark:bg-[#5f03ff] dark:hover:bg-[#4900cc]'
              }`}
            >
              {group.joined ? 'Joined' : 'Join'}
            </button>
          </div>
        </article>
      ))}

      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={() => community.setViewMode('directory')}
          className="text-[14.5px] font-bold text-black transition hover:text-[#5f03ff] dark:text-white dark:hover:text-[#b794ff] cursor-pointer"
        >
          View All Groups
        </button>
      </div>

      {membersTarget && (
        <div
          onClick={() => setMembersTarget(null)}
          className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[420px] rounded-[24px] bg-white p-5 shadow-2xl dark:border dark:border-white/15 dark:bg-[#1e1d30]"
          >
            <div className="mb-4 flex items-center justify-between border-b border-black/10 pb-3 dark:border-white/10">
              <h3 className="text-base font-bold text-black dark:text-white">
                {membersTarget.name} · Members
              </h3>
              <button
                type="button"
                onClick={() => setMembersTarget(null)}
                aria-label="Close members modal"
                className="rounded-full p-1 text-slate-500 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
              {apiMembers.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  No members found yet.
                </p>
              ) : (
                apiMembers.map((m, i) => {
                  const id = String(m.id || m.userId || i);
                  const name = String(m.name || m.username || 'Member');
                  const username = String(m.username || '');
                  const avatar = resolveMediaUrl(String(m.avatar || ''), true);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setMembersTarget(null);
                        onOpenProfile?.(id, name);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <img
                        src={avatar || logoSpark}
                        alt={name}
                        className="h-10 w-10 rounded-full object-cover bg-[#f2eefd]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-black dark:text-white">
                          {name}
                        </p>
                        {username && (
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            @{username}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
