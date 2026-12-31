/**
 * @module app/AppModals.tsx
 * Pop-ups and banners that can appear on top of any page.
 */
import { Suspense } from 'react';
import { NetworkStatusBanner } from '@/components/common/NetworkStatusBanner';
import { PrivateAccountModal } from '@/components/common/PrivateAccountModal';
import { PrivacyConsentBanner } from '@/components/common/PrivacyConsentBanner';
import { uniqueById } from '@/utils/collections';
import { toSharePin } from '@/utils/sharePin';
import { AnnouncementBanner } from './AnnouncementBanner';
import { PublicDocumentDialog } from './PublicDocumentDialog';
import {
  PostDetailModal,
  StoryViewerModal,
  EventDetailModal,
  SharePostModal,
  VisionUploadModal,
  NewPostTypeModal,
} from './lazyPages';
import type { AppController } from './useAppController';

export function AppModals({ app }: { app: AppController }) {
  const {
    nav,
    feed,
    explore,
    creation,
    profile,
    postModalCollection,
    setPostModalCollection,
    publicDocTitle,
    setPublicDocTitle,
    showVisionUpload,
    setShowVisionUpload,
    privatePost,
    setPrivatePost,
    openUserProfile,
    messageUser,
    handleSelectPostType,
  } = app;

  const activeIdx = feed.activePostModal
    ? postModalCollection.findIndex((p) => p.id === feed.activePostModal?.id)
    : -1;
  const pins = explore.verifiedPins;
  const hasMorePins = pins.length > 1;
  const showPin = (step: 1 | -1) => {
    const idx = pins.findIndex((p) => p.id === explore.selectedVerifiedPin?.id);
    if (idx >= 0) explore.setSelectedVerifiedPin(pins[(idx + step + pins.length) % pins.length]);
  };

  // Loaded separately so pages never wait for the pop-ups.
  return (
    <Suspense fallback={null}>
      <NewPostTypeModal
        open={nav.showNewPostTypeModal}
        postTypes={creation.postTypes}
        onSelectType={handleSelectPostType}
        onClose={() => nav.setShowNewPostTypeModal(false)}
      />

      <PostDetailModal
        key={feed.activePostModal?.id || 'post-modal'}
        post={feed.activePostModal}
        commentInput={feed.commentInput}
        onChangeComment={feed.setCommentInput}
        onSharePost={(post) => {
          feed.setActivePostModal(null);
          setPostModalCollection([]);
          explore.setSelectedVerifiedPin(toSharePin(post));
        }}
        onToggleLike={feed.toggleLikePost}
        hasPrevPost={activeIdx > 0}
        hasNextPost={activeIdx >= 0 && activeIdx < postModalCollection.length - 1}
        onPrevPost={() => {
          if (activeIdx > 0) feed.setActivePostModal(postModalCollection[activeIdx - 1]);
        }}
        onNextPost={() => {
          if (activeIdx >= 0 && activeIdx < postModalCollection.length - 1) {
            feed.setActivePostModal(postModalCollection[activeIdx + 1]);
          }
        }}
        onOpenProfile={(uid, uname) => {
          feed.setActivePostModal(null);
          setPostModalCollection([]);
          openUserProfile(uid, uname);
        }}
        onClose={() => {
          feed.setActivePostModal(null);
          setPostModalCollection([]);
        }}
      />

      <StoryViewerModal
        stories={feed.stories}
        activeIndex={feed.activeStoryIndex}
        onSelectIndex={feed.setActiveStoryIndex}
        onClose={() => feed.setActiveStoryIndex(null)}
        onOpenCreateStory={() => {
          feed.setActiveStoryIndex(null);
          handleSelectPostType('story');
        }}
        onOpenProfile={(uid, uname) => {
          feed.setActiveStoryIndex(null);
          openUserProfile(uid, uname);
        }}
        onMessageUser={(uid, prof) => {
          feed.setActiveStoryIndex(null);
          messageUser(uid, prof);
        }}
      />

      <EventDetailModal
        event={explore.selectedEvent}
        bookedEventId={explore.bookedEventId}
        onBookEvent={(id) => explore.setBookedEventId(id)}
        onClose={() => explore.setSelectedEvent(null)}
      />

      <SharePostModal
        pin={explore.selectedVerifiedPin}
        friends={uniqueById([
          ...explore.shareFriends,
          ...[...profile.followingList, ...profile.followersList].map(({ id, name, avatar }) => ({
            id,
            name,
            avatar,
            location: '',
          })),
          ...feed.popularProfiles.map((u) => ({
            id: u.id,
            name: u.name,
            avatar: u.avatar,
            location: u.location || '',
          })),
        ])}
        selectedFriends={explore.selectedFriends}
        onToggleFriend={explore.toggleShareFriend}
        shareNote={explore.shareNote}
        onChangeNote={explore.setShareNote}
        shareSent={explore.shareSent}
        isSharing={explore.isSharing}
        onSend={explore.sendShare}
        onPrevPin={hasMorePins ? () => showPin(-1) : undefined}
        onNextPin={hasMorePins ? () => showPin(1) : undefined}
        onClose={() => explore.setSelectedVerifiedPin(null)}
      />

      {showVisionUpload && <VisionUploadModal onClose={() => setShowVisionUpload(false)} />}
      {privatePost && <PrivateAccountModal owner={privatePost.owner} onClose={() => setPrivatePost(null)} />}
      <PrivacyConsentBanner />
      <NetworkStatusBanner />
      <AnnouncementBanner />
      {publicDocTitle && (
        <PublicDocumentDialog title={publicDocTitle} onClose={() => setPublicDocTitle(null)} />
      )}
    </Suspense>
  );
}
