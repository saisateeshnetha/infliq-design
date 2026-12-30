/**
 * @module pages/profile/PublicUserProfileRoute.tsx
 * Another person's profile page (/:username): finds the user, then shows the profile.
 */
import { useLocation, useParams } from 'react-router-dom';
import { useGetUserByUsernameQuery } from '@/services/api';
import { PageLoader } from '@/components/common/PageLoader';
import type { FeedPost } from '@/types';
import { PublicProfileModal } from './PublicProfileModal';

export function PublicUserProfileRoute({
  authUserId,
  authUsername,
  popularProfiles,
  posts,
  followingList,
  followersList,
  onClose,
  onOpenPost,
  onSelectUser,
  onMessageUser,
}: {
  authUserId?: string;
  authUsername?: string;
  popularProfiles: Array<{ id: string; name: string; avatar?: string; verified?: boolean; location?: string }>;
  posts: FeedPost[];
  followingList: Array<{ id: string; name: string; handle: string; avatar?: string }>;
  followersList: Array<{ id: string; name: string; handle: string; avatar?: string }>;
  onClose: () => void;
  onOpenPost: (post: FeedPost, collection?: FeedPost[]) => void;
  onSelectUser: (uid: string, uname?: string) => void;
  onMessageUser: (uid: string, profile?: { name: string; avatar?: string }) => void;
}) {
  const { username = '' } = useParams();
  const location = useLocation();
  const stateUserId = (location.state as { userId?: string } | null)?.userId;
  const normalized = decodeURIComponent(username).replace(/^@/, '').toLowerCase();

  const knownUserId =
    stateUserId ||
    (authUsername && authUsername.toLowerCase() === normalized ? authUserId : undefined) ||
    popularProfiles.find(
      (p) => p.id === username || p.name.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.id ||
    followingList.find(
      (u) =>
        u.id === username ||
        u.handle.replace(/^@/, '').toLowerCase() === normalized ||
        u.name.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.id ||
    followersList.find(
      (u) =>
        u.id === username ||
        u.handle.replace(/^@/, '').toLowerCase() === normalized ||
        u.name.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.id ||
    posts.find(
      (p) =>
        p.authorId === username || p.author.toLowerCase().replace(/\s+/g, '.') === normalized
    )?.authorId;
  const isRawId = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(username);
  const { data: lookup, isLoading: lookingUp } = useGetUserByUsernameQuery(normalized, {
    skip: Boolean(knownUserId) || isRawId || !normalized,
  });
  const resolvedUserId = knownUserId || lookup?.user?.id || username;

  const matchedPopular = popularProfiles.find((p) => p.id === resolvedUserId);
  const matchedFollowing = followingList.find((u) => u.id === resolvedUserId);
  const matchedFollower = followersList.find((u) => u.id === resolvedUserId);
  const matchedPostAuthor = posts.find((p) => p.authorId === resolvedUserId);
  const fallbackUser = {
    name:
      matchedPopular?.name ||
      matchedFollowing?.name ||
      matchedFollower?.name ||
      matchedPostAuthor?.author,
    username: (
      matchedFollowing?.handle ||
      matchedFollower?.handle ||
      matchedPopular?.name ||
      ''
    )
      .replace(/^@/, '')
      .toLowerCase()
      .replace(/\s+/g, '.'),
    avatar:
      matchedPopular?.avatar ||
      matchedFollowing?.avatar ||
      matchedFollower?.avatar ||
      matchedPostAuthor?.avatar,
    verified: matchedPopular?.verified ?? matchedPostAuthor?.verified,
    location: matchedPopular?.location,
  };
  const fallbackPosts = posts.filter((p) => p.authorId === resolvedUserId);

  if (lookingUp) return <PageLoader />;

  return (
    <PublicProfileModal
      variant="page"
      userId={resolvedUserId}
      fallbackUser={fallbackUser}
      fallbackPosts={fallbackPosts}
      onClose={onClose}
      onOpenPost={onOpenPost}
      onSelectUser={onSelectUser}
      onMessageUser={onMessageUser}
    />
  );
}
