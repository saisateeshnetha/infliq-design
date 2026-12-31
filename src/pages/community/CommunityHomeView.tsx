/**
 * @module pages/community/CommunityHomeView.tsx
 * Community module view component (CommunityHomeView).
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { MoreVertical, UsersRound, Plus, X } from 'lucide-react';
import { errorMessage } from '@/utils/apiShapes';
import defaultAvatar from '@/assets/default-avatar.svg';
import type { useCommunityController } from '@/hooks/controllers/useCommunityController';
import { EmptyState } from '@/components/common';
import { useEscapeKey } from '@/hooks/useEscapeKey';
import { CommunityDetailsModal } from '@/pages/community/components/CommunityDetailsModal';
import { PicturePicker } from '@/pages/community/components/PicturePicker';
import { uploadFileToS3 } from '@/services/s3UploadService';
import { CommunityPicture } from '@/pages/community/components/CommunityPicture';
import { CommunityMembersModal } from '@/pages/community/components/CommunityMembersModal';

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
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Creators');
  const [newDesc, setNewDesc] = useState('');
  const [icon, setIcon] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [membersTarget, setMembersTarget] = useState<{ id: string; name: string } | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const details = community.featured.find((c) => c.id === detailsId);
  useEscapeKey(() => setCreateOpen(false), createOpen);

  return (
    <div className="mx-auto w-full max-w-[776px] space-y-[14px] px-3 py-4 sm:px-5 xl:max-w-none xl:px-0 xl:pt-[2px]">
      <h1 className="sr-only">Communities</h1>
      {community.featured.length === 0 && (
        <EmptyState
          title="No communities yet"
          description="Discover and join communities to see updates here."
        />
      )}
      {community.featured.map((group) => (
        <article
          key={group.id}
          className="rounded-[25px] bg-white px-[18px] pt-[18px] pb-[35px] shadow-[0_0_4px_rgba(0,0,0,0.15)] dark:bg-[#111827] dark:shadow-none"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setDetailsId(group.id)}
              className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
            >
              <CommunityPicture
                src={group.iconSrc}
                className="h-[49px] w-[49px] shrink-0 rounded-full object-cover"
                fallback={
                  <span className="inline-flex h-[49px] w-[49px] shrink-0 items-center justify-center rounded-full bg-[#b8dffd] text-[#1d4ed8]">
                    <UsersRound className="h-5 w-5" />
                  </span>
                }
              />
              <h2 className="text-[14px] font-extrabold text-black dark:text-[#f8fafc]">{group.name}</h2>
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenuId((cur) => (cur === group.id ? null : group.id))}
                aria-label="Community options"
                className="inline-flex h-[47px] w-[47px] items-center justify-center rounded-full bg-[#f2f2f2] text-black hover:bg-black/10 dark:bg-[#1e293b] dark:text-[#f8fafc] cursor-pointer"
              >
                <MoreVertical className="h-[18px] w-[18px]" strokeWidth={2.75} />
              </button>
              {openMenuId === group.id && (
                <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-[52px] z-20 w-44 rounded-[14px] border border-black/10 bg-white p-1.5 text-xs shadow-lg dark:border-white/15 dark:bg-[#111827]">
                  <button
                    type="button"
                    onClick={() => {
                      community.toggleJoinFeatured(group.id);
                      setOpenMenuId(null);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    {group.joined ? 'Leave group' : group.requested ? 'Cancel request' : 'Join group'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMembersTarget({ id: group.id, name: group.name });
                      setOpenMenuId(null);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    View members
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        `${window.location.origin}/community?group=${encodeURIComponent(group.id)}`
                      );
                      toast.success('Community link copied');
                      setOpenMenuId(null);
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    Copy link
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailsId(group.id)}
            aria-label={`About ${group.name}`}
            className="@container block min-h-[187px] w-full cursor-pointer overflow-hidden rounded-[21px] bg-gradient-to-br from-[#5f03ff]/15 to-[#3b82f6]/15 dark:from-[#5f03ff]/20 dark:to-[#16132b]">
            {/* The cover keeps its own shape: a thin banner fills the 187 px of the design, a tall photo is cut like in the feed. */}
            <CommunityPicture
              src={group.image}
              alt={group.name}
              className="block max-h-[109cqw] min-h-[187px] w-full object-cover"
            />
          </button>

          <p className="mt-[15px] text-[16px] leading-[21px] text-black dark:text-[#f8fafc]">
            {group.description}
          </p>

          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center -space-x-[13px]">
              {group.members.map((m, i) => {
                const matched = group.memberPeople?.length
                  ? group.memberPeople[i]
                  : suggestedProfiles[i % Math.max(1, suggestedProfiles.length)];
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => matched && onOpenProfile?.(matched.id, matched.name)}
                    aria-label={matched ? `View ${matched.name}` : 'View member profile'}
                    className="rounded-full transition hover:scale-110 hover:z-10 cursor-pointer"
                  >
                    <img
                      src={m || defaultAvatar}
                      alt={matched?.name || ''}
                      className="h-[39px] w-[39px] rounded-full border-3 border-white object-cover bg-[#f2eefd] dark:border-[#111827]"
                    />
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMembersTarget({ id: group.id, name: group.name })}
                aria-label={`View members of ${group.name}`}
                className="z-[1] inline-flex h-[39px] w-[39px] items-center justify-center rounded-full border-3 border-white bg-[#e0e4f3] text-[13px] font-bold text-[#5f03ff] transition hover:scale-110 dark:border-[#111827] dark:bg-[#2a2158] dark:text-[#b794ff] cursor-pointer"
              >
                {group.extraCount}
              </button>
            </div>

            <button
              type="button"
              onClick={() => community.toggleJoinFeatured(group.id)}
              className={`h-[37px] min-w-[96px] rounded-full px-6 text-[14px] font-medium transition cursor-pointer ${
                group.joined || group.requested
                  ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                  : 'bg-black text-white hover:bg-neutral-800 dark:bg-[#5f03ff] dark:hover:bg-[#4900cc]'
              }`}
            >
              {group.joined ? 'Joined' : group.requested ? 'Requested' : group.isPrivate ? 'Request to join' : 'Join'}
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
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="mx-auto mt-4 flex items-center gap-1.5 rounded-full bg-[#5f03ff] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4900cc] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Community
        </button>
      </div>

      {createOpen && (
        <div
          onClick={() => setCreateOpen(false)}
          className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[440px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#111827]"
          >
            <div className="mb-4 flex items-center justify-between border-b border-black/10 pb-3 dark:border-white/10">
              <h3 className="text-base font-bold text-black dark:text-white">Create Community</h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close create community modal"
                className="rounded-full p-1 text-slate-500 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = newName.trim();
                if (name.length < 2) {
                  toast.error('Community name must be at least 2 characters');
                  return;
                }
                setUploading(true);
                try {
                  const [iconUrl, coverUrl] = await Promise.all(
                    [icon, banner].map(async (file) => (file ? (await uploadFileToS3(file)).publicUrl : undefined))
                  );
                  await community
                    .createCommunity({
                      name,
                      category: newCategory,
                      description: newDesc.trim() || undefined,
                      iconUrl,
                      coverUrl,
                    })
                    .unwrap();
                  toast.success('Community created');
                  setNewName('');
                  setNewCategory('Creators');
                  setNewDesc('');
                  setIcon(null);
                  setBanner(null);
                  setCreateOpen(false);
                } catch (error) {
                  toast.error(errorMessage(error, 'Unable to create community'));
                } finally {
                  setUploading(false);
                }
              }}
              className="space-y-3.5"
            >
              <div className="grid grid-cols-2 gap-3">
                <PicturePicker label="Profile image" file={icon} onChange={setIcon} />
                <PicturePicker label="Banner" file={banner} onChange={setBanner} />
              </div>
              <label className="block">
                <span className="text-xs font-semibold text-black dark:text-slate-200">
                  Community Name
                </span>
                <input
                  type="text"
                  maxLength={120}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Indie Filmmakers"
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
                />
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-black dark:text-slate-200">
                  Category
                </span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-white px-3.5 text-sm outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
                >
                  {['Creators', 'Tech', 'Design', 'Gaming', 'Music', 'Business', 'Sports'].map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-semibold text-black dark:text-slate-200">
                  Description
                </span>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="What is this community about?"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white p-3.5 text-sm outline-none focus:border-[#5f03ff] dark:border-white/15 dark:bg-[#141226] dark:text-white"
                />
              </label>
              <button
                type="submit"
                disabled={uploading || community.isCreatingCommunity}
                className="h-11 w-full rounded-xl bg-[#5f03ff] text-sm font-semibold text-white transition hover:bg-[#4900cc] disabled:opacity-60 cursor-pointer"
              >
                {uploading || community.isCreatingCommunity ? 'Creating...' : 'Create Community'}
              </button>
            </form>
          </div>
        </div>
      )}

      {details && (
        <CommunityDetailsModal
          community={details}
          onClose={() => setDetailsId(null)}
          onToggleJoin={() => community.toggleJoinFeatured(details.id)}
          onShowMembers={() => {
            setDetailsId(null);
            setMembersTarget({ id: details.id, name: details.name });
          }}
        />
      )}

      {membersTarget && (
        <CommunityMembersModal
          community={membersTarget}
          onClose={() => setMembersTarget(null)}
          onOpenProfile={onOpenProfile}
        />
      )}
    </div>
  );
}
