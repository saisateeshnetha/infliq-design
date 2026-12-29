/**
 * @module controllers/useCreationController.ts
 * Controller hook managing Creation state, side effects, and API actions.
 */
import { useCallback } from 'react';
import toast from 'react-hot-toast';
import defaultAvatar from '../assets/default-avatar.svg';
import { ENV } from '../config/env';
import { reportError } from '../lib/errorHandler';
import {
  chatMessageSchema,
  postCreationSchema,
  validateWithSchema,
} from '../schemas/validationSchemas';
import { usePublishStudioPostMutation } from '../services/infliqApi';
import { emitLiveMessage } from '../services/realtimeChatService';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  prependPost,
  prependStory,
  removePostById,
  removeStoryById,
} from '../store/slices/feedSlice';
import { prependShort, removeShortById } from '../store/slices/videosSlice';
import {
  addLiveMessage,
  setActiveFilter,
  setBrightness,
  setContrast,
  setCreationCaption,
  setCreationLocation,
  setCreationStep,
  setLiveInput,
  setOverlayText,
  setPostKind,
  setPublishedBanner,
  setSelectedAudio,
  setSelectedMedia,
  setTextAlign,
  setTextColor,
  toggleCreationMute,
} from '../store/slices/creationSlice';
import type { AudioTrack, StudioFilter, StudioMediaItem } from '../types';

export function useCreationController() {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((s) => s.auth.user);
  const state = useAppSelector((s) => s.creation);

  const [publishMutation, { isLoading: isPublishing }] = usePublishStudioPostMutation();

  const publishPost = useCallback(async (): Promise<boolean> => {
    const captionCheck = validateWithSchema(postCreationSchema, {
      caption: state.caption,
      location: state.location,
    });
    if (!captionCheck.success) {
      toast.error(captionCheck.error);
      return false;
    }
    const captionText =
      captionCheck.data.caption || state.overlayText.trim() || `Shared a new ${state.postKind} on INFLIQ`;
    const mediaSrc = state.selectedMedia.src;
    const authorName = authUser?.name || authUser?.username || 'INFLIQ User';
    const authorAvatar = authUser?.avatar || defaultAvatar;

    const tempId = `${state.postKind === 'short' ? 'sh' : state.postKind === 'story' ? 'st' : 'p'}-${Date.now()}`;

    if (state.postKind === 'short') {
      dispatch(
        prependShort({
          id: tempId,
          creator: authorName,
          avatar: authorAvatar,
          verified: Boolean(authUser?.verified),
          image: mediaSrc,
          discImage: mediaSrc,
          caption: captionText,
          hashtag: '#INFLIQ #Shorts',
          likes: 1,
          liked: false,
          comments: 0,
          reposts: 0,
          shares: 0,
        })
      );
    } else if (state.postKind === 'story') {
      dispatch(
        prependStory({
          id: tempId,
          authorId: authUser?.id,
          name: authorName,
          location: state.location || authUser?.location || 'Live',
          count: '1 New',
          time: 'Just now',
          image: mediaSrc,
          avatar: authorAvatar,
          verified: Boolean(authUser?.verified),
        })
      );
    } else {
      dispatch(
        prependPost({
          id: tempId,
          author: authorName,
          verified: state.postKind === 'verified-voice' || Boolean(authUser?.verified),
          avatar: authorAvatar,
          timeAgo: 'Just now',
          images: mediaSrc ? [mediaSrc] : [],
          caption: captionText,
          hashtags: ['#INFLIQ', '#Studio'],
          likes: 1,
          liked: false,
          commentsCount: 0,
          reposts: 0,
          shares: 0,
          comments: [],
        })
      );
    }

    const isRealMediaId =
      Boolean(state.selectedMedia.id) &&
      !state.selectedMedia.id.startsWith('sm') &&
      !state.selectedMedia.id.startsWith('upload-');

    try {
      await publishMutation({
        postKind: state.postKind,
        caption: captionText,
        location: state.location,
        mediaIds: isRealMediaId ? [state.selectedMedia.id] : [],
      }).unwrap();
      if (!ENV.useMockApi) {
        if (state.postKind === 'short') dispatch(removeShortById(tempId));
        else if (state.postKind === 'story') dispatch(removeStoryById(tempId));
        else dispatch(removePostById(tempId));
      }
      dispatch(setPublishedBanner(true));
      toast.success('Published to your INFLIQ stream!');
      setTimeout(() => dispatch(setPublishedBanner(false)), 2500);
      return true;
    } catch (error) {
      if (state.postKind === 'short') dispatch(removeShortById(tempId));
      else if (state.postKind === 'story') dispatch(removeStoryById(tempId));
      else dispatch(removePostById(tempId));
      reportError(error, 'Failed to publish post.');
      return false;
    }
  }, [
    authUser?.avatar,
    authUser?.id,
    authUser?.location,
    authUser?.name,
    authUser?.username,
    authUser?.verified,
    dispatch,
    publishMutation,
    state.caption,
    state.location,
    state.overlayText,
    state.postKind,
    state.selectedMedia.id,
    state.selectedMedia.src,
  ]);

  const sendLiveMessage = useCallback(() => {
    const check = validateWithSchema(chatMessageSchema, { text: state.liveInput });
    if (!check.success) return;
    dispatch(addLiveMessage(check.data.text));
    emitLiveMessage(check.data.text);
  }, [dispatch, state.liveInput]);

  return {
    postTypes: state.postTypes,
    filters: state.filters,
    gallery: state.gallery,
    tracks: state.tracks,
    postKind: state.postKind,
    setPostKind: (k: string) => dispatch(setPostKind(k)),
    step: state.step,
    setStep: (s: 'dropzone' | 'editor' | 'details') => dispatch(setCreationStep(s)),
    selectedMedia: state.selectedMedia,
    setSelectedMedia: (m: StudioMediaItem) => dispatch(setSelectedMedia(m)),
    activeFilter: state.activeFilter,
    setActiveFilter: (f: StudioFilter) => dispatch(setActiveFilter(f)),
    brightness: state.brightness,
    setBrightness: (v: number) => dispatch(setBrightness(v)),
    contrast: state.contrast,
    setContrast: (v: number) => dispatch(setContrast(v)),
    overlayText: state.overlayText,
    setOverlayText: (t: string) => dispatch(setOverlayText(t)),
    textColor: state.textColor,
    setTextColor: (c: string) => dispatch(setTextColor(c)),
    textAlign: state.textAlign,
    setTextAlign: (a: 'left' | 'center' | 'right' | 'justify') => dispatch(setTextAlign(a)),
    selectedAudio: state.selectedAudio,
    setSelectedAudio: (a: AudioTrack) => dispatch(setSelectedAudio(a)),
    caption: state.caption,
    setCaption: (c: string) => dispatch(setCreationCaption(c)),
    location: state.location,
    setLocation: (l: string) => dispatch(setCreationLocation(l)),
    publishedBanner: state.publishedBanner,
    isPublishing,
    publishPost,
    liveMessages: state.liveMessages,
    liveInput: state.liveInput,
    setLiveInput: (v: string) => dispatch(setLiveInput(v)),
    sendLiveMessage,
    isMuted: state.isMuted,
    toggleMute: () => dispatch(toggleCreationMute()),
  };
}
