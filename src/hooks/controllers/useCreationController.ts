/**
 * @module hooks/controllers/useCreationController.ts
 * Controller hook managing Creation state, side effects, and API actions.
 */
import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import defaultAvatar from '@/assets/default-avatar.svg';
import { ENV } from '@/config/env';
import { reportError } from '@/utils/errorHandler';
import {
  chatMessageSchema,
  postCreationSchema,
  validateWithSchema,
} from '@/schemas/validationSchemas';
import {
  useCreateDraftMutation,
  useCreateScheduledPostMutation,
  useDeleteDraftMutation,
  useGetAudioTracksQuery,
  useGetTrendingAudioTracksQuery,
  useLazyGetPublicUserQuery,
  usePublishStudioPostMutation,
  useUpdateDraftMutation,
} from '@/services/api';
import { asList, pick, runAction, toPerson, type ApiPerson, type ApiRecord } from '@/utils/apiShapes';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { emitLiveMessage } from '@/services/realtimeChatService';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  prependPost,
  prependStory,
  removePostById,
  removeStoryById,
} from '@/store/slices/feedSlice';
import { prependShort, removeShortById } from '@/store/slices/videosSlice';
import {
  addLiveMessage,
  setActiveFilter,
  setBrightness,
  setContrast,
  setCreationCaption,
  setCreationLocation,
  setCreationStep,
  resetComposer,
  setLiveInput,
  setOverlayText,
  setPostKind,
  setPublishedBanner,
  setSelectedAudio,
  setSelectedMedia,
  setTextAlign,
  setTextColor,
  toggleCreationMute,
} from '@/store/slices/creationSlice';
import type { AudioTrack, StudioFilter, StudioMediaItem } from '@/types';

const API_TYPE_BY_KIND: Record<string, string> = {
  post: 'post',
  short: 'short',
  story: 'story',
  hashtag: 'ghost_note',
  'verified-voice': 'verified_voice',
};

/** Notes that are complete with text alone. */
export const isTextKind = (kind: string) => kind === 'hashtag' || kind === 'verified-voice';

/** Gives the ids of the finished media; the studio uses it to upload the edited picture first. */
type PrepareMedia = () => Promise<string[]>;

/** Sample pictures and failed uploads have other ids, which the server refuses. */
export const isUploadedId = (id: string) => /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);

function mapAudioTrack(raw: ApiRecord): AudioTrack {
  const seconds = Number(pick(raw, 'duration_seconds', 'durationSeconds')) || 0;
  return {
    id: pick(raw, 'id'),
    title: pick(raw, 'title') || 'Untitled track',
    artist: pick(raw, 'artist') || 'Unknown artist',
    bpm: pick(raw, 'genre') || 'Audio',
    duration: `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`,
    cover: resolveMediaUrl(pick(raw, 'cover_url', 'coverUrl')),
    audioUrl: resolveMediaUrl(pick(raw, 'audio_url', 'audioUrl')),
  };
}

const UNNAMED = 'Tagged person';

/** The people tagged in a draft; the server may send only their ids. */
function taggedPeople(draft: ApiRecord): ApiPerson[] {
  const people = asList(draft.taggedUsers ?? draft.tagged_users).map(toPerson);
  if (people.length > 0) return people;
  const ids = draft.tagged_user_ids ?? draft.taggedUserIds;
  return (Array.isArray(ids) ? ids : []).map((id) => ({
    ...toPerson({ id: String(id) }),
    name: UNNAMED,
  }));
}

export function useCreationController() {
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((s) => s.auth.user);
  const state = useAppSelector((s) => s.creation);

  const [publishMutation, { isLoading: isPublishing }] = usePublishStudioPostMutation();
  const [createDraft, { isLoading: isCreatingDraft }] = useCreateDraftMutation();
  const [updateDraft, { isLoading: isUpdatingDraft }] = useUpdateDraftMutation();
  const [deleteDraft] = useDeleteDraftMutation();
  const [fetchUser] = useLazyGetPublicUserQuery();
  const [createScheduled, { isLoading: isScheduling }] = useCreateScheduledPostMutation();
  const [draftId, setDraftId] = useState<string | null>(null);
  const [captionError, setCaptionError] = useState('');

  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const inStudio = isAuthenticated && state.step !== 'dropzone';
  const [audioSearch, setAudioSearch] = useState('');
  const [audioTrim, setAudioTrim] = useState<{ start: number; end: number } | null>(null);
  const [tagged, setTagged] = useState<ApiPerson[]>([]);
  const setTrim = useCallback((start: number, end: number) => setAudioTrim({ start, end }), []);
  const audioId = state.selectedAudio?.id;
  const extras = useMemo(() => {
    const seconds = (value: number) => Math.round(value * 10) / 10;
    return {
      ...(tagged.length > 0 && { taggedUserIds: tagged.map((p) => p.id) }),
      ...(audioId && {
        audioTrack: {
          id: audioId,
          ...(audioTrim && { startSeconds: seconds(audioTrim.start), endSeconds: seconds(audioTrim.end) }),
        },
      }),
    };
  }, [audioId, audioTrim, tagged]);
  const audioQuery = audioSearch.trim();
  const { data: trendingAudio, isError: trendingFailed } = useGetTrendingAudioTracksQuery(undefined, {
    skip: !inStudio || Boolean(audioQuery),
  });
  const { currentData: searchedAudio, isError: searchFailed } = useGetAudioTracksQuery(
    { q: audioQuery },
    { skip: !inStudio || !audioQuery }
  );
  const audioData = audioQuery ? searchedAudio : trendingAudio;
  const tracks = useMemo(
    () => {
      if (audioData) return asList(audioData.tracks).map(mapAudioTrack);
      // The sample tracks have no sound, so they are for mock mode only.
      return ENV.useMockApi ? state.tracks : [];
    },
    [audioData, state.tracks]
  );

  const audioFailed = audioQuery ? searchFailed : trendingFailed;
  const audioMessage =
    tracks.length > 0
      ? ''
      : audioFailed
        ? 'Could not load music. Please try again later.'
        : audioData
          ? 'No tracks found'
          : 'Loading music…';

  const apiMediaIds = useMemo(
    () => (isUploadedId(state.selectedMedia.id) ? [state.selectedMedia.id] : []),
    [state.selectedMedia.id]
  );
  const [isPreparing, setIsPreparing] = useState(false);
  /** Null means the picture could not be uploaded, and the user has been told. */
  const resolveMediaIds = useCallback(
    async (prepare?: PrepareMedia): Promise<string[] | null> => {
      if (!prepare || ENV.useMockApi) return apiMediaIds;
      setIsPreparing(true);
      try {
        return await prepare();
      } catch (error) {
        reportError(error, 'Could not upload your picture. Please try again.');
        return null;
      } finally {
        setIsPreparing(false);
      }
    },
    [apiMediaIds]
  );
  const buildPayload = useCallback(
    (mediaIds: string[]) => ({
      type: API_TYPE_BY_KIND[state.postKind] || 'post',
      caption: state.caption.trim(),
      location: state.location,
      visibility: 'public',
      mediaIds,
      ...extras,
    }),
    [extras, state.caption, state.location, state.postKind]
  );

  const clearComposer = useCallback(() => {
    setDraftId(null);
    setCaptionError('');
    setAudioSearch('');
    setAudioTrim(null);
    setTagged([]);
    dispatch(resetComposer());
  }, [dispatch]);

  const saveDraft = useCallback(async (prepare?: PrepareMedia) => {
    const mediaIds = await resolveMediaIds(prepare);
    if (!mediaIds) return false;
    const body = buildPayload(mediaIds);
    if (!body.caption && body.mediaIds.length === 0) {
      toast.error('Add a caption or media before saving a draft');
      return false;
    }
    const ok = await runAction(
      draftId ? updateDraft({ id: draftId, body: { taggedUserIds: [], audioTrack: null, ...body } }) : createDraft(body),
      'Draft saved',
      'Could not save draft'
    );
    if (ok) clearComposer();
    return ok;
  }, [buildPayload, clearComposer, createDraft, draftId, resolveMediaIds, updateDraft]);

  const schedulePost = useCallback(
    async (localDateTime: string, prepare?: PrepareMedia) => {
      const when = new Date(localDateTime);
      if (Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
        toast.error('Choose a future date and time');
        return false;
      }
      const mediaIds = await resolveMediaIds(prepare);
      if (!mediaIds) return false;
      const body = buildPayload(mediaIds);
      if (!body.caption && body.mediaIds.length === 0) {
        toast.error('Add a caption or media before scheduling');
        return false;
      }
      const ok = await runAction(
        createScheduled({ ...body, scheduledFor: when.toISOString() }),
        `Scheduled for ${when.toLocaleString()}`,
        'Could not schedule post'
      );
      if (ok && draftId) void deleteDraft(draftId);
      if (ok) clearComposer();
      return ok;
    },
    [buildPayload, clearComposer, createScheduled, deleteDraft, draftId, resolveMediaIds]
  );

  const openDraft = useCallback(
    (draft: ApiRecord) => {
      const type = pick(draft, 'type');
      const kind = Object.keys(API_TYPE_BY_KIND).find((k) => API_TYPE_BY_KIND[k] === type) ?? 'post';
      const media = asList(draft.media)[0];
      const ids = draft.mediaIds ?? draft.media_ids;
      const mediaId = pick(media, 'id') || (Array.isArray(ids) && ids[0] ? String(ids[0]) : '');
      setDraftId(pick(draft, 'id'));
      dispatch(setPostKind(kind));
      dispatch(setCreationCaption(pick(draft, 'caption')));
      dispatch(setCreationLocation(pick(draft, 'location')));
      dispatch(
        setSelectedMedia({
          id: mediaId || 'upload-draft',
          label: 'Draft media',
          src: resolveMediaUrl(pick(media, 'cdn_url', 'cdnUrl', 'thumbnail_url')),
          isVideo: pick(media, 'media_type', 'type') === 'video',
        })
      );
      const audio = (draft.audio_track ?? draft.audioTrack) as ApiRecord | null | undefined;
      const start = Number(pick(audio ?? undefined, 'startSeconds', 'start')) || 0;
      const end = Number(pick(audio ?? undefined, 'endSeconds', 'end')) || 0;
      dispatch(setSelectedAudio(audio && pick(audio, 'id') ? mapAudioTrack(audio) : null));
      setAudioTrim(end > start ? { start, end } : null);
      const people = taggedPeople(draft);
      setTagged(people);
      for (const { id } of people.filter((p) => p.name === UNNAMED)) {
        void fetchUser(id, true).then(({ data }) => {
          const user = data?.user as ApiRecord | undefined;
          if (user) setTagged((prev) => prev.map((p) => (p.id === id ? { ...toPerson(user), id } : p)));
        });
      }
      dispatch(setCreationStep('details'));
    },
    [dispatch, fetchUser]
  );

  const publishPost = useCallback(async (prepare?: PrepareMedia): Promise<boolean> => {
    const captionCheck = validateWithSchema(postCreationSchema, {
      caption: state.caption,
      location: state.location,
    });
    if (!captionCheck.success) {
      toast.error(captionCheck.error);
      return false;
    }
    const mediaIds = await resolveMediaIds(prepare);
    if (!mediaIds) return false;
    const hasMedia = mediaIds.length > 0;
    const isTextDraft = state.postKind === 'post' && state.selectedMedia.id === 'upload-draft';
    if (!hasMedia && (isTextKind(state.postKind) || isTextDraft)) {
      if (!captionCheck.data.caption) {
        setCaptionError('Message is required');
        return false;
      }
    } else if (!hasMedia && !ENV.useMockApi) {
      toast.error('Upload a photo or video from your computer first');
      return false;
    }
    const captionText =
      captionCheck.data.caption || state.overlayText.trim() || `Shared a new ${state.postKind} on INFLIQ`;
    const mediaSrc = isTextKind(state.postKind) && !hasMedia ? '' : state.selectedMedia.src;
    const isGhostNote = state.postKind === 'hashtag';
    const authorName = isGhostNote ? 'Anonymous' : authUser?.name || authUser?.username || 'INFLIQ User';
    const authorAvatar = (!isGhostNote && authUser?.avatar) || defaultAvatar;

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
          location: state.location || authUser?.location || '',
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
          verified: state.postKind === 'verified-voice' || (!isGhostNote && Boolean(authUser?.verified)),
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

    try {
      await publishMutation({
        postKind: state.postKind,
        caption: captionText,
        location: state.location,
        mediaIds,
        ...extras,
      }).unwrap();
      if (!ENV.useMockApi) {
        if (state.postKind === 'short') dispatch(removeShortById(tempId));
        else if (state.postKind === 'story') dispatch(removeStoryById(tempId));
        else dispatch(removePostById(tempId));
      }
      if (draftId) void deleteDraft(draftId);
      clearComposer();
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
    clearComposer,
    deleteDraft,
    dispatch,
    draftId,
    extras,
    publishMutation,
    resolveMediaIds,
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
    tracks,
    audioSearch,
    setAudioSearch,
    audioMessage,
    saveDraft,
    isSavingDraft: isCreatingDraft || isUpdatingDraft,
    isPreparing,
    schedulePost,
    isScheduling,
    openDraft,
    composerId: state.composerId,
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
    setSelectedAudio: (a: AudioTrack | null) => {
      setAudioTrim(null);
      dispatch(setSelectedAudio(a));
    },
    audioTrim,
    setTrim,
    tagged,
    setTagged,
    caption: state.caption,
    captionError,
    setCaption: (c: string) => {
      setCaptionError('');
      dispatch(setCreationCaption(c));
    },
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
