/**
 * @module views/profile/ProfileView.tsx
 * User profile and settings view component (ProfileView).
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Grid3X3, Play, Bookmark, Heart, Tag, Menu, X, Trash2, Search } from 'lucide-react';
import logoSpark from '../../assets/logo-black.svg';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import { useDeleteFeedPostMutation } from '../../services/infliqApi';
import type { useProfileSettingsController } from '../../controllers/useProfileSettingsController';
import { useAppSelector } from '../../store/hooks';
import { EmptyState } from '../components/common';

interface ProfileViewProps {
  profileCtrl: ReturnType<typeof useProfileSettingsController>;
  onEditProfile: () => void;
  onOpenSettingsMenu: () => void;
  onOpenUserProfile?: (userId: string, handle?: string) => void;
  onOpenPost?: (post: import('../../types').FeedPost) => void;
}

export function ProfileView({
  profileCtrl,
  onEditProfile,
  onOpenSettingsMenu,
  onOpenUserProfile,
  onOpenPost,
}: ProfileViewProps) {
  const { userProfile, profileTab, setProfileTab, myPosts, savedPosts, followingList, followersList, toggleFollowAccount } = profileCtrl;
  const [followModalTab, setFollowModalTab] = useState<'following' | 'followers' | null>(null);
  const [followSearch, setFollowSearch] = useState('');
  const [followSort, setFollowSort] = useState<'Default' | 'Name'>('Default');
  const [deletedIds, setDeletedIds] = useState<Record<string, boolean>>({});
  const [deleteFeedPost] = useDeleteFeedPostMutation();
  const feedPosts = useAppSelector((s) => s.feed.posts);
  const shorts = useAppSelector((s) => s.videos.shorts);
  const visionVideos = useAppSelector((s) => s.videos.visionVideos);
  const savedVideos = useAppSelector((s) => s.videos.savedVideos);

  const extractMediaUrl = (p: Record<string, unknown>) => {
    const media = Array.isArray(p.media) ? (p.media as Array<Record<string, unknown>>) : [];
    const first = media[0];
    if (!first) return logoSpark;
    const isVid =
      String(first.media_type || first.type || '').toLowerCase() === 'video' ||
      /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(String(first.cdn_url || first.url || ''));
    const rawUrl = isVid
      ? String(first.thumbnail_url || first.thumbnailUrl || '')
      : String(first.cdn_url || first.cdnUrl || first.thumbnail_url || first.url || '');
    return resolveMediaUrl(rawUrl, true);
  };

  const tabItems: Array<{ id?: string; src: string; canDelete?: boolean }> = (() => {
    if (profileTab === 'shorts') {
      const apiShorts = myPosts
        .filter((p) => p.type === 'short' && !deletedIds[String(p.id)])
        .map((p) => ({ id: String(p.id), src: extractMediaUrl(p), canDelete: true }));
      return apiShorts.length > 0
        ? apiShorts
        : shorts.map((s) => ({ id: s.id, src: s.image || logoSpark }));
    }
    if (profileTab === 'saved') {
      const apiSaved = savedPosts.map((p) => ({ id: String(p.id), src: extractMediaUrl(p) }));
      const localSaved = visionVideos
        .filter((v) => savedVideos[v.id])
        .map((v) => ({ id: v.id, src: v.thumbnail || logoSpark }));
      return [...apiSaved, ...localSaved];
    }
    if (profileTab === 'liked') {
      return feedPosts
        .filter((p) => p.liked)
        .flatMap((p) => [{ id: p.id, src: p.images.length ? p.images[0] : logoSpark }]);
    }
    if (profileTab === 'tagged') {
      return [...userProfile.gallery].reverse().map((src) => ({ src }));
    }
    const apiOwn = myPosts
      .filter((p) => p.type !== 'short' && !deletedIds[String(p.id)])
      .map((p) => ({ id: String(p.id), src: extractMediaUrl(p), canDelete: true }));
    if (apiOwn.length > 0) return apiOwn;
    const ownPostImages = feedPosts
      .filter((p) => p.author === userProfile.name && !deletedIds[p.id])
      .map((p) => ({ id: p.id, src: p.images.length ? p.images[0] : logoSpark, canDelete: true }));
    return [...ownPostImages, ...userProfile.gallery.map((src) => ({ src }))];
  })();

  const tabs = [
    { id: 'posts', icon: Grid3X3, label: 'Posts' },
    { id: 'shorts', icon: Play, label: 'Shorts' },
    { id: 'saved', icon: Bookmark, label: 'Saved' },
    { id: 'liked', icon: Heart, label: 'Liked' },
    { id: 'tagged', icon: Tag, label: 'Tagged' },
  ];

  return (
    <div className="mx-auto w-full max-w-[920px] px-4 py-5 sm:px-6">
      {/* Top Profile Bar */}
      <div className="mb-5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex justify-start" />

        <h1 className="truncate px-3 text-center text-base font-bold text-black dark:text-white">
          {userProfile.name}
        </h1>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onOpenSettingsMenu}
            aria-label="Open Settings"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black/10 dark:border-white/15 dark:bg-[#1e1d30] cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Header Card */}
      <section className="rounded-3xl border border-black/5 bg-white p-5 sm:p-6 shadow-xs dark:border-white/10 dark:bg-[#1e1d30]">
        <div className="flex items-center gap-4 sm:gap-6">
          <div
            className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full p-[3px]"
            style={{
              backgroundImage: 'linear-gradient(135deg, #5f03ff, #3b82f6, #a3e635)',
            }}
          >
            {userProfile.avatar ? (
              <img
                src={userProfile.avatar}
                alt={userProfile.name || userProfile.username}
                className="h-full w-full rounded-full border-2 border-white object-cover dark:border-[#111827]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-full border-2 border-white bg-[#f2eefd] p-4 dark:border-[#111827] dark:bg-[#1e1d30]">
                <img src={logoSpark} alt="INFLIQ" className="h-12 w-12 object-contain" />
              </div>
            )}
          </div>

          <div className="grid flex-1 grid-cols-4 gap-1 sm:gap-2 text-center">
            <button
              type="button"
              onClick={() => setFollowModalTab('following')}
              className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                {userProfile.stats.following}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Following</p>
            </button>
            <button
              type="button"
              onClick={() => setFollowModalTab('followers')}
              className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                {userProfile.stats.followers}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Followers</p>
            </button>
            <button
              type="button"
              onClick={() => setProfileTab('posts')}
              className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                {userProfile.stats.posts}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Posts</p>
            </button>
            <button
              type="button"
              onClick={() => setProfileTab('shorts')}
              className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                {userProfile.stats.shorts}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Shorts</p>
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-1.5 text-left">
          <h2 className="text-base font-bold text-black dark:text-white">
            {userProfile.headline}
          </h2>
          <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {userProfile.bio}
          </p>
          <p className="text-xs font-medium text-[#5f03ff] dark:text-[#a78bfa]">
            {userProfile.email}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onEditProfile}
            className="h-10 rounded-full bg-slate-100 text-xs font-semibold text-black transition hover:bg-slate-200 dark:bg-[#1e293b] dark:text-white dark:hover:bg-[#334155] cursor-pointer"
          >
            Edit Profile
          </button>
          <button
            type="button"
            onClick={() => {
              const handle = (userProfile.username || userProfile.name || 'profile').replace(/^@/, '');
              void navigator.clipboard?.writeText(`${window.location.origin}/${encodeURIComponent(handle)}`);
              toast.success('Connect link copied');
            }}
            className="h-10 rounded-full bg-[#1f242f] text-xs font-semibold text-white transition hover:bg-black dark:bg-[#5f03ff] cursor-pointer"
          >
            Connect
          </button>
        </div>
      </section>

      {/* 5 Profile Content Tabs */}
      <div className="mt-6 flex items-center border-b border-black/10 dark:border-white/10">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = profileTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setProfileTab(t.id)}
              aria-label={t.label}
              className={`relative flex-1 inline-flex items-center justify-center gap-1.5 pb-3 transition cursor-pointer ${
                active
                  ? 'text-[#5f03ff] dark:text-[#a78bfa]'
                  : 'text-slate-500 hover:text-black dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              <span className="hidden sm:inline text-xs font-semibold">{t.label}</span>
              {active && (
                <span className="absolute inset-x-3 sm:inset-x-6 -bottom-px h-0.5 rounded-full bg-[#5f03ff] dark:bg-[#a78bfa]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Uniform 3-Column Instagram Grid */}
      {tabItems.length === 0 ? (
        <EmptyState
          className="mt-4"
          title={profileTab === 'saved' ? 'No saved videos yet' : 'No posts yet'}
          description={
            profileTab === 'saved'
              ? 'Save videos in Videos -> Vision to see them here.'
              : 'Share posts or like content in your Feed to collect them here.'
          }
        />
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-4">
          {tabItems.map((item, i) => {
            const matchedPost = item.id ? feedPosts.find((p) => p.id === item.id) : undefined;
            return (
              <div
                key={`${profileTab}-${item.id || i}`}
                onClick={() => matchedPost && onOpenPost?.(matchedPost)}
                className={`group relative aspect-square overflow-hidden rounded-xl sm:rounded-2xl bg-[#f2eefd] dark:bg-[#111827] ${
                  matchedPost ? 'cursor-pointer' : ''
                }`}
              >
                <img
                  src={item.src}
                  alt=""
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                {item.canDelete && item.id && (
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation();
                      const targetId = item.id as string;
                      setDeletedIds((prev) => ({ ...prev, [targetId]: true }));
                      try {
                        await deleteFeedPost({ postId: targetId }).unwrap();
                      } catch {
                        // remove optimistically
                      }
                      toast.success('Deleted');
                    }}
                    aria-label="Delete item"
                    className="absolute top-2 right-2 inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-black/65 text-white opacity-0 transition group-hover:opacity-100 hover:bg-[#e11d48] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Followers / Following List Modal */}
      {followModalTab && (
        <div
          onClick={() => setFollowModalTab(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] max-h-[80vh] overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#1e1d30]"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setFollowModalTab('following')}
                  className={`text-sm font-bold pb-1 cursor-pointer ${
                    followModalTab === 'following'
                      ? 'border-b-2 border-[#5f03ff] text-[#5f03ff] dark:text-[#b794ff]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Following ({followingList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFollowModalTab('followers')}
                  className={`text-sm font-bold pb-1 cursor-pointer ${
                    followModalTab === 'followers'
                      ? 'border-b-2 border-[#5f03ff] text-[#5f03ff] dark:text-[#b794ff]'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Followers ({followersList.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setFollowModalTab(null)}
                aria-label="Close"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-black dark:bg-white/10 dark:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-3 flex flex-wrap items-center gap-2">
              <label className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-black/10 bg-[#f7f7fa] px-3 dark:border-white/15 dark:bg-[#141226]">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={followSearch}
                  onChange={(e) => setFollowSearch(e.target.value)}
                  placeholder={`Search ${followModalTab}...`}
                  className="w-full bg-transparent text-xs outline-none dark:text-white"
                />
              </label>
              <button
                type="button"
                onClick={() => setFollowSort((s) => (s === 'Default' ? 'Name' : 'Default'))}
                className="h-9 rounded-xl border border-black/10 px-3 text-xs font-semibold text-black hover:border-[#5f03ff] dark:border-white/15 dark:text-white cursor-pointer"
              >
                Sort: {followSort}
              </button>
            </div>

            {(() => {
              const rawList = followModalTab === 'following' ? followingList : followersList;
              const q = followSearch.trim().toLowerCase();
              const filtered = q
                ? rawList.filter(
                    (a) =>
                      a.name.toLowerCase().includes(q) || a.handle.toLowerCase().includes(q)
                  )
                : rawList;
              const list =
                followSort === 'Name'
                  ? [...filtered].sort((a, b) => a.name.localeCompare(b.name))
                  : filtered;
              if (list.length === 0) {
                return (
                  <EmptyState
                    title={followModalTab === 'following' ? 'Not following anyone yet' : 'No followers yet'}
                    description={
                      followModalTab === 'following'
                        ? 'Follow creators from Feed or Explore to see them here.'
                        : 'Share posts and communities so people can follow you.'
                    }
                  />
                );
              }
              return (
                <div className="divide-y divide-black/5 dark:divide-white/10">
                  {list.map((acc) => (
                    <div key={acc.id} className="flex items-center justify-between gap-3 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setFollowModalTab(null);
                          onOpenUserProfile?.(acc.id, acc.handle);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left transition-opacity hover:opacity-80 cursor-pointer"
                      >
                        <img
                          src={acc.avatar || logoSpark}
                          alt={acc.name}
                          className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-black dark:text-white">
                            {acc.name}
                          </p>
                          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                            {acc.handle}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFollowAccount(acc.id)}
                        className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          acc.following
                            ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                            : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
                        }`}
                      >
                        {acc.following ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
