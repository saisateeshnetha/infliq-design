/**
 * @module app/lazyPages.ts
 * Pages and pop-ups loaded on demand, so the first load stays small.
 */
import { lazyWithRetry } from '@/routes/lazyWithRetry';

export const FeedView = lazyWithRetry(() =>
  import('@/pages/feed/FeedView').then((m) => ({ default: m.FeedView }))
);
export const PostDetailModal = lazyWithRetry(() =>
  import('@/pages/feed/components/PostDetailModal').then((m) => ({ default: m.PostDetailModal }))
);
export const StoryViewerModal = lazyWithRetry(() =>
  import('@/pages/feed/components/StoryViewerModal').then((m) => ({ default: m.StoryViewerModal }))
);
export const BuzzView = lazyWithRetry(() =>
  import('@/pages/feed/BuzzView').then((m) => ({ default: m.BuzzView }))
);
export const ExploreView = lazyWithRetry(() =>
  import('@/pages/explore/ExploreView').then((m) => ({ default: m.ExploreView }))
);
export const EventDetailModal = lazyWithRetry(() =>
  import('@/pages/explore/components/EventDetailModal').then((m) => ({ default: m.EventDetailModal }))
);
export const SharePostModal = lazyWithRetry(() =>
  import('@/pages/explore/components/SharePostModal').then((m) => ({ default: m.SharePostModal }))
);
export const CommunityHomeView = lazyWithRetry(() =>
  import('@/pages/community/CommunityHomeView').then((m) => ({ default: m.CommunityHomeView }))
);
export const NotificationsAllView = lazyWithRetry(() =>
  import('@/pages/messaging/NotificationsAllView').then((m) => ({
    default: m.NotificationsAllView,
  }))
);
export const ProfileView = lazyWithRetry(() =>
  import('@/pages/profile/ProfileView').then((m) => ({ default: m.ProfileView }))
);
export const PopularProfilesView = lazyWithRetry(() =>
  import('@/pages/profile/PopularProfilesView').then((m) => ({
    default: m.PopularProfilesView,
  }))
);
export const VisionUploadModal = lazyWithRetry(() =>
  import('@/pages/videos/components/VisionUploadModal').then((m) => ({ default: m.VisionUploadModal }))
);
export const NewPostTypeModal = lazyWithRetry(() =>
  import('@/pages/creation/components/NewPostTypeModal').then((m) => ({ default: m.NewPostTypeModal }))
);
export const VideosHubView = lazyWithRetry(() =>
  import('@/pages/videos/VideosHubView').then((m) => ({ default: m.VideosHubView }))
);
export const CommunityDirectoryView = lazyWithRetry(() =>
  import('@/pages/community/CommunityDirectoryView').then((m) => ({
    default: m.CommunityDirectoryView,
  }))
);
export const CreatePostStudioView = lazyWithRetry(() =>
  import('@/pages/creation/CreatePostStudioView').then((m) => ({
    default: m.CreatePostStudioView,
  }))
);
export const GoLiveView = lazyWithRetry(() =>
  import('@/pages/creation/GoLiveView').then((m) => ({ default: m.GoLiveView }))
);
export const MessagesInboxView = lazyWithRetry(() =>
  import('@/pages/messaging/MessagesInboxView').then((m) => ({ default: m.MessagesInboxView }))
);
export const SettingsLayoutView = lazyWithRetry(() =>
  import('@/pages/settings/SettingsLayoutView').then((m) => ({ default: m.SettingsLayoutView }))
);
export const PublicUserProfileRoute = lazyWithRetry(() =>
  import('@/pages/profile/PublicUserProfileRoute').then((m) => ({
    default: m.PublicUserProfileRoute,
  }))
);
