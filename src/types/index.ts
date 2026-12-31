export type RouteId =
  | 'splash'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'explore'
  | 'feed'
  | 'videos'
  | 'community'
  | 'buzz'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'popular-profiles'
  | 'settings'
  | 'go-live'
  | 'create-studio';

export type ThemeMode = 'light' | 'dark';

export interface AuthUser {
  id: string;
  name: string;
  email?: string;
  username: string;
  avatar: string | null;
  verified?: boolean;
  isVerified?: boolean;
  phone?: string;
  location?: string;
  followersCount?: number;
  bio?: string;
  accountType?: 'personal' | 'creator' | 'business';
  accountStatus?: string;
  deletionScheduledAt?: string | null;
}

export interface AuthSession {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  rememberMe: boolean;
}

export interface LoginRequest {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface LoginResponse {
  success?: boolean;
  accessToken: string;
  refreshToken: string;
  sessionId?: string;
  twoFactorRequired?: boolean;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  selectionToken?: string;
  accounts?: AuthUser[];
  user: AuthUser;
  /** With no tokens: the phone number is verified but has no account yet, so the person must sign up. */
  isNewUser?: boolean;
  /** Signing in during the grace period cancelled a scheduled deletion. */
  restoredFromPendingDeletion?: boolean;
}

export interface OtpSendRequest {
  channel: 'email' | 'phone';
  target: string;
  purpose: 'register' | 'reset_password' | 'login' | 'verify_contact';
}

export interface OtpVerifyRequest {
  target: string;
  purpose: 'register' | 'reset_password' | 'login' | 'verify_contact';
  code: string;
}

export interface RegisterRequest {
  name?: string;
  username: string;
  email?: string;
  phone?: string;
  mobile?: string;
  otp?: string;
  /** Returned by /api/auth/otp/verify after an email code is checked. */
  verificationToken?: string;
  password: string;
}

export interface ResetPasswordRequest {
  identifier?: string;
  target?: string;
  code?: string;
  /** Used instead of code when the number was verified by Firebase SMS. */
  firebaseIdToken?: string;
  /** The chosen account, when several share the email or number. */
  userId?: string;
  newPassword: string;
  password?: string;
}

export interface NavItem {
  id: RouteId | 'create';
  label: string;
  icon: string;
}

/** A login footer entry that opens a part of the app (or a short text for visitors). */
export interface FooterRouteLink {
  label: string;
  route: RouteId;
  section?: string;
}

/** A login footer entry that opens a public page of the website. */
export interface FooterPageLink {
  label: string;
  href: string;
}

export type FooterLink = FooterRouteLink | FooterPageLink;

export interface StoryItem {
  id: string;
  name: string;
  username?: string;
  location: string;
  count: string;
  time: string;
  image: string;
  avatar: string;
  verified: boolean;
  audio?: PostAudio;
  authorId?: string;
  viewsCount?: number;
  viewersCount?: number;
  viewers?: Array<{
    id?: string;
    name?: string;
    username?: string;
    avatar?: string;
    isVerified?: boolean;
    viewedAt?: string;
  }>;
  slides?: Array<{
    id: string;
    image: string;
    time: string;
    location: string;
    audio?: PostAudio;
  }>;
}

export interface FeedComment {
  id: string;
  author: string;
  avatar: string;
  time: string;
  text: string;
  likes: number;
  liked?: boolean;
  replies: number;
}

/** Music the author added to a post; without a url only the name can be shown. */
export interface PostAudio {
  title: string;
  artist: string;
  url: string;
  start: number;
  end: number;
}

export type PostLayoutType = 'five-bento' | 'four-hero' | 'three-split' | 'four-wide-bottom';

/** Owner settings the API returns on every post, short and Vision video. */
export interface EngagementControls {
  hideLikeCount?: boolean;
  hideShareCount?: boolean;
  commentsDisabled?: boolean;
}

export interface FeedPost extends EngagementControls {
  id: string;
  authorId?: string;
  author: string;
  username?: string;
  location?: string;
  verified: boolean;
  avatar: string;
  timeAgo: string;
  layout?: PostLayoutType;
  images: string[];
  videoUrl?: string;
  media?: Array<{
    kind: 'image' | 'video';
    cdn_url?: string;
    thumbnail_url?: string;
    hls_url?: string;
  }>;
  caption: string;
  hashtags: string[];
  likes: number;
  liked: boolean;
  saved?: boolean;
  commentsCount: number;
  reposts: number;
  reposted?: boolean;
  shares: number;
  audio?: PostAudio;
  hasTaggedPeople?: boolean;
  comments: FeedComment[];
}

export interface FollowRequest {
  id: string;
  userId?: string;
  name: string;
  avatar: string;
  subtitle?: string;
  action?: string;
  status?: string;
  accepted?: boolean;
}

export interface PopularProfile {
  id: string;
  name: string;
  location?: string;
  followers?: string;
  followersCount?: number;
  avatar: string;
  bg?: string;
  following: boolean;
  verified?: boolean;
}

export interface BuzzItem {
  id: string;
  image: string;
  alt: string;
  category?: string;
  liked?: boolean;
  saved?: boolean;
}

export type ExploreTabId = 'verified' | 'global-pulse' | 'hashtags';

export interface EventFact {
  label: string;
  icon: string;
}

export interface ExplorePin {
  id: string;
  month: string;
  day: string;
  title: string;
  city: string;
  address: string;
  price: string;
  image: string;
  stackImages?: string[];
  x: string;
  y: string;
  rotate: string;
  badgeRight?: boolean;
  stacked?: boolean;
  count: number | null;
  avatars: string[];
  description: string;
  facts?: EventFact[];
  gatesOpen?: string;
  /** True for /api/events records, which support booking and cancellation. */
  isEvent?: boolean;
  /** True for an ordinary post shown on the map: it opens as a post, not as an event. */
  isPost?: boolean;
  /** Start of the event, or when the post was made. */
  timestamp?: number;
  lat?: number;
  lng?: number;
}

export interface VerifiedPin {
  id: string;
  author: string;
  location?: string;
  caption?: string;
  hashtags?: string[];
  avatar: string;
  image: string;
  x: string;
  y: string;
  rotate?: string;
  featured?: boolean;
}

export interface HashtagTrend {
  rank: number;
  tag: string;
  category?: string;
  tagGroup?: string;
  subtitle: string;
  views: string;
  growth: string;
  color: string;
  following?: boolean;
}

export interface ShareFriend {
  id: string;
  name: string;
  location: string;
  avatar: string;
}

export interface ShortItem extends EngagementControls {
  id: string;
  creatorId?: string;
  creator: string;
  verified: boolean;
  avatar: string;
  image: string;
  streamUrl?: string;
  fallbackUrl?: string;
  discImage: string;
  caption: string;
  hashtag: string;
  likes: number;
  liked?: boolean;
  comments: number;
  reposts: number;
  reposted?: boolean;
  shares: number;
  audio?: PostAudio;
}

export interface ShortComment {
  id: string;
  author: string;
  time: string;
  avatar: string;
  text: string;
  likes: number;
  replies: number;
}

export interface VisionVideo extends EngagementControls {
  id: string;
  title: string;
  creatorId?: string;
  creator: string;
  verified?: boolean;
  subscribers: string;
  avatar: string;
  thumbnail: string;
  streamUrl?: string;
  fallbackUrl?: string;
  /** The upload never finished processing, so there is nothing to play. */
  failed?: boolean;
  /** Empty when the length is not known. */
  duration: string;
  views: string;
  age: string;
  category: string;
  likes: string;
  description: string;
  tags: string[];
}

export interface CommunityItem {
  isPrivate?: boolean;
  id: string;
  name: string;
  country: string;
  image: string;
  description?: string;
  iconSrc?: string;
  iconType?: string;
  fullIcon?: boolean;
  lucideIcon?: string;
  badgeBg?: string;
  members: string[];
  /** The people behind the member pictures, in the same order. */
  memberPeople?: Array<{ id: string; name: string }>;
  extraCount: string;
  category?: string;
  membersCount?: number;
  joined: boolean;
  /** The viewer asked to join this private community and is waiting for an answer. */
  requested?: boolean;
  bookmarked: boolean;
}

export interface PostTypeOption {
  id: string;
  label: string;
}

export interface StudioFilter {
  id: string;
  name: string;
  css: string;
}

export interface StudioMediaItem {
  id: string;
  label: string;
  src: string;
  isVideo?: boolean;
}

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  bpm: string;
  duration: string;
  cover: string;
  audioUrl?: string;
}

export interface LiveMessage {
  id: string;
  user: string;
  text: string;
}

export interface ChatMessage {
  id: string;
  from: 'me' | 'them';
  text: string;
  time: string;
}

export interface ChatThread {
  id: string;
  name: string;
  preview: string;
  time: string;
  avatar: string;
  online: boolean;
  statusDot: 'red' | 'green' | null;
  messages: ChatMessage[];
}

export interface NotificationItem {
  id: string;
  group: 'Today' | 'Yesterday' | 'Earlier';
  type: 'request' | 'activity';
  actorId?: string;
  actorUsername?: string;
  /** The user's own like or comment: history for the Activity tab, not news. */
  own?: boolean;
  /** True when the entry exists in /api/notifications and can be marked read or deleted. */
  fromApi?: boolean;
  createdAt?: number;
  /** Post to open on tap, for likes, comments, comment likes and replies. */
  postId?: string;
  name: string;
  time: string;
  text: string;
  avatar: string;
  accepted?: boolean;
  isRead?: boolean;
}

export interface PersonalFormState {
  name: string;
  username: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
}

export interface UserProfile {
  name: string;
  headline: string;
  bio: string;
  email: string;
  username: string;
  phone: string;
  location: string;
  avatar: string;
  stats: {
    following: string;
    followers: string;
    posts: string;
    shorts: string;
  };
  gallery: string[];
}

export interface SettingItem {
  id: string;
  label: string;
  icon: string;
}

export interface SettingGroup {
  id: string;
  title: string;
  hideDesktopTitle?: boolean;
  items: SettingItem[];
}

export interface LanguageOption {
  id: string;
  primary: string;
  secondary: string;
}

export interface FollowingAccount {
  id: string;
  name: string;
  handle: string;
  bio: string;
  verified: boolean;
  avatar: string;
  following: boolean;
}

export type SettingsToggles = Record<string, boolean>;
