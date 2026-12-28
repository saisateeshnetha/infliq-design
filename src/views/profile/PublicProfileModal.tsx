/**
 * @module views/profile/PublicProfileModal.tsx
 * Public user profile modal showing bio, followers/following lists, posts/shorts tabs, and follow/unfollow.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import { X, MapPin, ArrowLeft, Share2, MessageCircle, Grid3X3, Play, Search, MoreVertical, ShieldBan, VolumeX, Flag, Link2, Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '../../lib/mediaUrl';
import {
  useBlockUserMutation,
  useGetFeedPostsQuery,
  useGetFollowersListQuery,
  useGetFollowingListQuery,
  useGetPublicUserQuery,
  useGetSocialStatsQuery,
  useMuteUserMutation,
  useSubmitContentReportMutation,
  useSyncFollowProfileMutation,
} from '../../services/infliqApi';
import { useAppSelector } from '../../store/hooks';
import type { FeedPost } from '../../types';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { EmptyState } from '../components/common';

interface PublicProfileModalProps {
  userId: string | null;
  variant?: 'modal' | 'page';
  fallbackUser?: {
    name?: string;
    username?: string;
    avatar?: string;
    verified?: boolean;
    location?: string;
  };
  fallbackPosts?: FeedPost[];
  onClose: () => void;
  onOpenPost?: (post: FeedPost) => void;
  onSelectUser?: (userId: string, username?: string) => void;
  onMessageUser?: (userId: string, profile?: { name: string; avatar?: string }) => void;
}

export function PublicProfileModal({
  userId,
  variant = 'modal',
  fallbackUser,
  fallbackPosts = [],
  onClose,
  onOpenPost,
  onSelectUser,
  onMessageUser,
}: PublicProfileModalProps) {
  const authUser = useAppSelector((s) => s.auth.user);
  const [followingOverride, setFollowingOverride] = useState<Record<string, boolean>>({});
  const [activeTab, setActiveTab] = useState<'posts' | 'shorts'>('posts');
  const [followDrawer, setFollowDrawer] = useState<'followers' | 'following' | null>(null);
  const [drawerSearch, setDrawerSearch] = useState('');
  const [drawerSort, setDrawerSort] = useState<'Default' | 'Name'>('Default');
  const [menuOpen, setMenuOpen] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [activeHighlight, setActiveHighlight] = useState<{ title: string; image: string; caption?: string } | null>(null);

  const { data: userData, isLoading } = useGetPublicUserQuery(userId || '', { skip: !userId });
  const { data: statsData } = useGetSocialStatsQuery(userId || '', { skip: !userId });
  const { data: postsData } = useGetFeedPostsQuery(
    { authorId: userId || '' },
    { skip: !userId }
  );
  const { data: myFollowingData } = useGetFollowingListQuery(authUser?.id || '', {
    skip: !authUser?.id,
  });
  const { data: targetFollowersData } = useGetFollowersListQuery(userId || '', {
    skip: !userId || followDrawer !== 'followers',
  });
  const { data: targetFollowingData } = useGetFollowingListQuery(userId || '', {
    skip: !userId || followDrawer !== 'following',
  });
  const [syncFollow] = useSyncFollowProfileMutation();
  const [blockUser] = useBlockUserMutation();
  const [muteUser] = useMuteUserMutation();
  const [submitReport] = useSubmitContentReportMutation();

  if (!userId) return null;

  const user = userData?.user;
  const displayName = user?.name || user?.username || fallbackUser?.name || fallbackUser?.username || 'INFLIQ Creator';
  const displayUsername = user?.username || fallbackUser?.username || '';
  const displayAvatar = resolveMediaUrl(user?.avatar || fallbackUser?.avatar, true);
  const displayVerified = Boolean(user?.isVerified || user?.verified || fallbackUser?.verified);
  const displayLocation = user?.location || fallbackUser?.location || '';
  const allItems = Array.isArray(postsData?.posts) && postsData.posts.length > 0
    ? (postsData.posts as Array<Record<string, unknown>>)
    : fallbackPosts.map((fp) => ({
        id: fp.id,
        caption: fp.caption,
        createdAt: fp.timeAgo,
        likesCount: fp.likes,
        viewerHasLiked: fp.liked,
        commentsCount: fp.commentsCount,
        repostsCount: fp.reposts,
        sharesCount: fp.shares,
        media: fp.images.map((url) => ({ url })),
      }));
  const posts = allItems.filter((p) => String(p.type || '').toLowerCase() !== 'short' && String(p.type || '').toLowerCase() !== 'story');
  const shorts = allItems.filter((p) => String(p.type || '').toLowerCase() === 'short');
  const storyHighlights = allItems
    .filter((p) => Array.isArray(p.media) && (p.media as Array<Record<string, unknown>>).length > 0)
    .slice(0, 6)
    .map((p, idx) => {
      const media = p.media as Array<Record<string, unknown>>;
      const first = media[0];
      const cover = resolveMediaUrl(
        String(first?.thumbnail_url || first?.thumbnailUrl || first?.cdn_url || first?.cdnUrl || first?.url || ''),
        false
      );
      const rawTitle = String(p.caption || '').trim().split(/\s+/).slice(0, 2).join(' ');
      return {
        id: String(p.id || idx),
        title: rawTitle || `Highlight ${idx + 1}`,
        image: cover,
        caption: String(p.caption || ''),
      };
    })
    .filter((h) => Boolean(h.image));

  const myFollowingIds = new Set(
    (Array.isArray(myFollowingData?.following) ? myFollowingData.following : []).map((u) =>
      String((u as Record<string, unknown>).id || '')
    )
  );
  const isSelf = Boolean(authUser?.id && authUser.id === userId);
  const isFollowing =
    userId in followingOverride
      ? followingOverride[userId]
      : myFollowingIds.has(userId) || Boolean((user as Record<string, unknown> | undefined)?.isFollowing);

  const handleToggleFollow = () => {
    const next = !isFollowing;
    setFollowingOverride((prev) => ({ ...prev, [userId]: next }));
    void syncFollow({ profileId: userId, unfollow: !next });
  };

  const drawerUsers = (
    followDrawer === 'followers'
      ? targetFollowersData?.followers
      : targetFollowingData?.following
  ) as Array<Record<string, unknown>> | undefined;

  const visibleItems = activeTab === 'shorts' ? shorts : posts;

  const pickThumbUrl = (media: Array<Record<string, unknown>>) => {
    const first = media[0];
    if (!first) return '';
    const isVid =
      String(first.media_type || first.type || '').toLowerCase() === 'video' ||
      /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(String(first.cdn_url || first.cdnUrl || first.url || ''));
    const rawUrl = isVid
      ? String(first.thumbnail_url || first.thumbnailUrl || '')
      : String(first.cdn_url || first.cdnUrl || first.thumbnail_url || first.url || '');
    return resolveMediaUrl(rawUrl, false);
  };

  const openItemModal = (raw: Record<string, unknown>) => {
    if (!onOpenPost) return;
    const mediaList = Array.isArray(raw.media) ? (raw.media as Array<Record<string, unknown>>) : [];
    const isVid = (m: Record<string, unknown>) =>
      String(m.media_type || m.type || '').toLowerCase() === 'video' ||
      /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(String(m.hls_url || m.cdn_url || m.cdnUrl || m.url || ''));
    const videoMedia = mediaList.find(isVid);
    const videoUrl = videoMedia
      ? resolveMediaUrl(String(videoMedia.hls_url || videoMedia.cdn_url || videoMedia.cdnUrl || videoMedia.url || ''))
      : undefined;
    const images = mediaList
      .map((m) =>
        resolveMediaUrl(
          isVid(m)
            ? String(m.thumbnail_url || m.thumbnailUrl || '')
            : String(m.cdn_url || m.cdnUrl || m.url || m.thumbnail_url || m.thumbnailUrl || ''),
          false
        )
      )
      .filter(Boolean);
    onOpenPost({
      id: String(raw.id || ''),
      authorId: userId,
      author: String(user?.name || user?.username || 'Creator'),
      verified: Boolean(user?.isVerified || user?.verified),
      avatar: resolveMediaUrl(user?.avatar, true),
      timeAgo:
        raw.created_at || raw.createdAt
          ? new Date(String(raw.created_at || raw.createdAt)).toLocaleDateString()
          : 'Recently',
      images,
      videoUrl,
      media: mediaList.map((m) => ({
        kind: (isVid(m) ? 'video' : 'image') as 'image' | 'video',
        cdn_url: resolveMediaUrl(String(m.cdn_url || m.cdnUrl || m.url || '')),
        thumbnail_url: resolveMediaUrl(String(m.thumbnail_url || m.thumbnailUrl || '')),
        hls_url: resolveMediaUrl(String(m.hls_url || '')),
      })),
      caption: String(raw.caption || ''),
      hashtags: [],
      likes: Number(raw.likesCount ?? 0),
      liked: Boolean(raw.viewerHasLiked ?? false),
      commentsCount: Number(raw.commentsCount ?? 0),
      reposts: Number(raw.repostsCount ?? 0),
      shares: Number(raw.sharesCount ?? 0),
      comments: [],
    });
    onClose();
  };

  const cardContent = (
    <div
      onClick={(e) => e.stopPropagation()}
      className={
        variant === 'page'
          ? 'mx-auto w-full max-w-[920px] px-4 py-5 sm:px-6'
          : 'animate-[infliq-pop-in_0.2s_ease-out] w-full max-w-[680px] max-h-[88vh] overflow-y-auto rounded-[28px] bg-[#f7f7fb] p-5 sm:p-6 shadow-2xl dark:border dark:border-white/15 dark:bg-[#0c0a1d]'
      }
    >
      {/* Top Profile Bar matching My Profile */}
      <div className="mb-5 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="flex items-center justify-start gap-2">
          {variant === 'page' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black/10 text-black hover:bg-slate-50 dark:border-white/15 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <h2 className="truncate px-3 text-center text-base font-bold text-black dark:text-white">
          {displayName}
        </h2>

        <div className="relative flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              const handle = user?.username || userId;
              void navigator.clipboard?.writeText(`${window.location.origin}/${encodeURIComponent(handle)}`);
              toast.success('Profile link copied');
            }}
            aria-label="Share profile"
            title="Copy profile link"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black/10 text-black hover:bg-slate-50 dark:border-white/15 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>
          {!isSelf && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="More profile options"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black/10 text-black hover:bg-slate-50 dark:border-white/15 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
              {menuOpen && (
                <div className="animate-[infliq-pop-in_0.16s_ease-out] absolute right-0 top-11 z-30 w-48 rounded-[16px] border border-black/10 bg-white p-1.5 text-xs shadow-xl dark:border-white/15 dark:bg-[#1e1d30]">
                  <button
                    type="button"
                    onClick={() => {
                      const handle = user?.username || userId;
                      void navigator.clipboard?.writeText(`${window.location.origin}/${encodeURIComponent(handle)}`);
                      toast.success('Profile link copied');
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Copy profile link</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = !isMuted;
                      setIsMuted(next);
                      setMenuOpen(false);
                      try {
                        await muteUser({ targetUserId: userId, unmute: !next }).unwrap();
                      } catch {
                        // optimistic feedback
                      }
                      toast.success(next ? `Muted ${displayName}` : `Unmuted ${displayName}`);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    <VolumeX className="h-3.5 w-3.5" />
                    <span>{isMuted ? 'Unmute user' : 'Mute user'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = !isBlocked;
                      setIsBlocked(next);
                      setMenuOpen(false);
                      try {
                        await blockUser({ targetUserId: userId, unblock: !next }).unwrap();
                      } catch {
                        // optimistic feedback
                      }
                      toast.success(next ? `Blocked ${displayName}` : `Unblocked ${displayName}`);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                  >
                    <ShieldBan className="h-3.5 w-3.5" />
                    <span>{isBlocked ? 'Unblock user' : 'Block user'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      try {
                        await submitReport({
                          targetType: 'user',
                          targetId: userId,
                          reason: 'Reported from public profile',
                        }).unwrap();
                      } catch {
                        // ignore
                      }
                      toast.success('Profile reported');
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left font-semibold text-[#e11d48] hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>Report user</span>
                  </button>
                </div>
              )}
            </div>
          )}
          {variant === 'modal' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white border border-black/10 text-black hover:bg-slate-50 dark:border-white/15 dark:bg-[#1e1d30] dark:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-3xl border border-black/5 bg-white py-16 text-center text-sm text-slate-500 shadow-xs dark:border-white/10 dark:bg-[#1e1d30]">
          Loading profile...
        </div>
      ) : (
        <>
          {/* Header Card matching ProfileView */}
          <section className="rounded-3xl border border-black/5 bg-white p-5 sm:p-6 shadow-xs dark:border-white/10 dark:bg-[#1e1d30]">
            <div className="flex items-center gap-4 sm:gap-6">
              <div
                className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full p-[3px]"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #5f03ff, #3b82f6, #a3e635)',
                }}
              >
                <img
                  src={displayAvatar}
                  alt={displayName}
                  className="h-full w-full rounded-full border-2 border-white object-cover bg-[#f2eefd] dark:border-[#111827]"
                />
              </div>

              <div className="grid flex-1 grid-cols-4 gap-1 sm:gap-2 text-center">
                <button
                  type="button"
                  onClick={() => setFollowDrawer((d) => (d === 'following' ? null : 'following'))}
                  className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                    {statsData?.followingCount ?? 0}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Following</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFollowDrawer((d) => (d === 'followers' ? null : 'followers'))}
                  className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                    {statsData?.followersCount ?? 0}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Followers</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFollowDrawer(null);
                    setActiveTab('posts');
                  }}
                  className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                    {posts.length}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Posts</p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFollowDrawer(null);
                    setActiveTab('shorts');
                  }}
                  className="rounded-xl py-1 transition hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  <p className="text-base sm:text-xl font-bold text-black dark:text-white">
                    {shorts.length}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Shorts</p>
                </button>
              </div>
            </div>

            <div className="mt-5 space-y-1.5 text-left">
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-black dark:text-white">
                  {displayName}
                </h3>
                {displayVerified && <VerifiedBadge size={17} />}
              </div>
              {displayUsername && (
                <p className="text-xs font-medium text-[#5f03ff] dark:text-[#a78bfa]">
                  @{displayUsername}
                </p>
              )}
              {user?.bio && (
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {user.bio}
                </p>
              )}
              {displayLocation && (
                <p className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                  <MapPin className="h-3.5 w-3.5" /> {displayLocation}
                </p>
              )}
            </div>

            {!isSelf && (
              <div className={`mt-5 grid gap-3 ${onMessageUser ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button
                  type="button"
                  onClick={handleToggleFollow}
                  className={`h-10 rounded-full text-xs font-semibold transition cursor-pointer ${
                    isFollowing
                      ? 'bg-slate-100 text-black hover:bg-slate-200 dark:bg-[#1e293b] dark:text-white dark:hover:bg-[#334155]'
                      : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
                  }`}
                >
                  {isFollowing ? 'Following' : '+ Follow'}
                </button>
                {onMessageUser && (
                  <button
                    type="button"
                    onClick={() =>
                      onMessageUser(userId, {
                        name: String(displayName),
                        avatar: displayAvatar,
                      })
                    }
                    aria-label="Message user"
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#1f242f] text-xs font-semibold text-white transition hover:bg-black dark:bg-[#5f03ff] cursor-pointer"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Message</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {storyHighlights.length > 0 && (
            <section className="mt-4">
              <div className="no-scrollbar flex items-center gap-4 overflow-x-auto pb-1">
                {storyHighlights.map((hl) => (
                  <button
                    key={hl.id}
                    type="button"
                    onClick={() => setActiveHighlight(hl)}
                    className="group flex w-16 shrink-0 flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <span className="inline-flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#5f03ff]/40 bg-white p-0.5 transition group-hover:scale-105 dark:border-[#b794ff]/50 dark:bg-[#1e1d30]">
                      <img
                        src={hl.image}
                        alt={hl.title}
                        className="h-full w-full rounded-full object-cover"
                      />
                    </span>
                    <span className="w-full truncate text-center text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {hl.title}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {followDrawer ? (
            <section className="mt-5 rounded-3xl border border-black/5 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#1e1d30]">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-bold capitalize text-black dark:text-white">
                  {followDrawer}
                </h4>
                <button
                  type="button"
                  onClick={() => setFollowDrawer(null)}
                  className="text-xs font-semibold text-[#5f03ff] dark:text-[#b794ff] cursor-pointer"
                >
                  Back to {activeTab}
                </button>
              </div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <label className="flex h-9 flex-1 items-center gap-2 rounded-xl border border-black/10 bg-[#f7f7fa] px-3 dark:border-white/15 dark:bg-[#141226]">
                  <Search className="h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={drawerSearch}
                    onChange={(e) => setDrawerSearch(e.target.value)}
                    placeholder={`Search ${followDrawer}...`}
                    className="w-full bg-transparent text-xs outline-none dark:text-white"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setDrawerSort((s) => (s === 'Default' ? 'Name' : 'Default'))}
                  className="h-9 rounded-xl border border-black/10 px-3 text-xs font-semibold text-black hover:border-[#5f03ff] dark:border-white/15 dark:text-white cursor-pointer"
                >
                  Sort: {drawerSort}
                </button>
              </div>
              {(() => {
                const rawDrawer = drawerUsers || [];
                const q = drawerSearch.trim().toLowerCase();
                const filteredDrawer = q
                  ? rawDrawer.filter((u) => {
                      const name = String(u.name || '').toLowerCase();
                      const uname = String(u.username || '').toLowerCase();
                      return name.includes(q) || uname.includes(q);
                    })
                  : rawDrawer;
                const sortedDrawer =
                  drawerSort === 'Name'
                    ? [...filteredDrawer].sort((a, b) =>
                        String(a.name || a.username || '').localeCompare(
                          String(b.name || b.username || '')
                        )
                      )
                    : filteredDrawer;
                if (sortedDrawer.length === 0) {
                  return (
                    <p className="py-6 text-center text-xs text-slate-500">
                      No {followDrawer} to show yet.
                    </p>
                  );
                }
                return (
                  <div className="divide-y divide-black/5 dark:divide-white/10">
                    {sortedDrawer.map((u) => {
                      const uid = String(u.id || '');
                      const rowName = String(u.name || u.username || 'User');
                      const rowUsername = String(u.username || 'user');
                      const rowVerified = Boolean(u.isVerified ?? u.verified);
                      const rowIsSelf = Boolean(authUser?.id && uid === authUser.id);
                      const rowFollowing =
                        uid in followingOverride
                          ? followingOverride[uid]
                          : myFollowingIds.has(uid);
                      return (
                        <div key={uid} className="flex items-center justify-between gap-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFollowDrawer(null);
                              if (uid && onSelectUser) {
                                onSelectUser(uid, String(u.username || u.name || uid));
                              }
                            }}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-80 cursor-pointer"
                          >
                            <img
                              src={resolveMediaUrl(String(u.avatar || ''), true)}
                              alt={rowName}
                              className="h-10 w-10 shrink-0 rounded-full object-cover bg-[#f2eefd]"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <p className="truncate text-sm font-semibold text-black dark:text-white">
                                  {rowName}
                                </p>
                                {rowVerified && <VerifiedBadge size={14} />}
                              </div>
                              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                @{rowUsername}
                              </p>
                            </div>
                          </button>
                          {!rowIsSelf && uid && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = !rowFollowing;
                                setFollowingOverride((prev) => ({ ...prev, [uid]: next }));
                                void syncFollow({ profileId: uid, unfollow: !next });
                              }}
                              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                rowFollowing
                                  ? 'border border-black/15 bg-black/5 text-black dark:border-white/15 dark:bg-white/10 dark:text-white'
                                  : 'bg-[#5f03ff] text-white hover:bg-[#4900cc]'
                              }`}
                            >
                              {rowFollowing ? 'Following' : 'Follow'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </section>
          ) : (
            <>
              {/* Tabs matching ProfileView */}
              <div className="mt-6 flex items-center border-b border-black/10 dark:border-white/10">
                {([
                  { id: 'posts', icon: Grid3X3, label: 'Posts' },
                  { id: 'shorts', icon: Play, label: 'Shorts' },
                ] as const).map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      aria-label={t.label}
                      className={`relative flex-1 inline-flex items-center justify-center gap-1.5 pb-3 transition cursor-pointer ${
                        active
                          ? 'text-[#5f03ff] dark:text-[#a78bfa]'
                          : 'text-slate-500 hover:text-black dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                      <span className="text-xs font-semibold">{t.label}</span>
                      {active && (
                        <span className="absolute inset-x-8 sm:inset-x-16 -bottom-px h-0.5 rounded-full bg-[#5f03ff] dark:bg-[#a78bfa]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {visibleItems.length === 0 ? (
                <EmptyState
                  className="mt-4"
                  title={`No ${activeTab} yet`}
                  description={`This creator hasn't published any ${activeTab} yet.`}
                />
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-4">
                  {visibleItems.map((p) => {
                    const media = Array.isArray(p.media)
                      ? (p.media as Array<Record<string, unknown>>)
                      : [];
                    const img = pickThumbUrl(media);
                    return (
                      <button
                        key={String(p.id)}
                        type="button"
                        onClick={() => openItemModal(p)}
                        className="group relative aspect-square overflow-hidden rounded-xl sm:rounded-2xl bg-[#f2eefd] dark:bg-[#141226] cursor-pointer"
                      >
                        {img ? (
                          <img
                            src={img}
                            alt={String(p.caption || '')}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#5f03ff]/10 to-[#3b82f6]/10 p-3 text-center">
                            <p className="line-clamp-3 text-xs font-medium text-slate-600 dark:text-slate-300">
                              {String(p.caption || 'Post')}
                            </p>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}

      {activeHighlight && (
        <div
          onClick={() => setActiveHighlight(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-[infliq-pop-in_0.16s_ease-out] w-full max-w-[380px] overflow-hidden rounded-[28px] bg-[#141226] text-white shadow-2xl border border-white/15"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#b794ff]" />
                <span className="text-sm font-semibold">{activeHighlight.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveHighlight(null)}
                aria-label="Close highlight"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img src={activeHighlight.image} alt={activeHighlight.title} className="max-h-[420px] w-full object-cover" />
            {activeHighlight.caption && (
              <p className="p-4 text-xs text-slate-200">{activeHighlight.caption}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (variant === 'page') {
    return cardContent;
  }

  return (
    <div
      onClick={onClose}
      className="animate-[infliq-fade-in_0.16s_ease-out] fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      {cardContent}
    </div>
  );
}
