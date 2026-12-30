/**
 * @module hooks/controllers/useExploreController.ts
 * Controller hook managing Explore state, live API hydration, and share/book actions.
 */
import { useCallback, useMemo } from 'react';
import { runAction, toEngagementControls, runOrUndo } from '@/utils/apiShapes';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import {
  useBookEventMutation,
  useBookExploreEventMutation,
  useGetEventsQuery,
  useGetExploreFeedQuery,
  useGetFollowingListQuery,
  useGetGlobalPulseFeedQuery,
  useGetTrendingHashtagsQuery,
  useShareExplorePostMutation,
} from '@/services/api';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { appendChatMessage, ensureChatThread } from '@/store/slices/messagingSlice';
import {
  markShareSent,
  setActiveTab,
  setBookedEventId,
  setHashtagFilter,
  setSelectedEvent,
  setSelectedVerifiedPin,
  setShareNote,
  toggleShareFriend,
} from '@/store/slices/exploreSlice';
import type { ExplorePin, ExploreTabId, HashtagTrend, ShareFriend, VerifiedPin } from '@/types';

export function useExploreController() {
  const dispatch = useAppDispatch();
  const {
    activeTab,
    hashtagFilter,
    globalPulsePins,
    verifiedPins,
    hashtags,
    shareFriends,
    selectedEvent,
    selectedVerifiedPin,
    bookedEventId,
    selectedFriends,
    shareNote,
    shareSent,
  } = useAppSelector((s) => s.explore);

  const chats = useAppSelector((s) => s.messaging.chats);
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const authUserId = useAppSelector((s) => s.auth.user?.id || '');

  const exploreTabParam =
    activeTab === 'verified' ? 'verified' : activeTab === 'hashtags' ? 'ghost_note' : 'all';
  const { data: exploreData, isLoading: loadingExplore } = useGetExploreFeedQuery(
    { tab: exploreTabParam },
    { skip: !isAuthenticated }
  );
  const { data: globalPulseData, isLoading: loadingPulse } = useGetGlobalPulseFeedQuery(undefined, {
    skip: !isAuthenticated,
  });
  const { data: followingData } = useGetFollowingListQuery(authUserId, {
    skip: !isAuthenticated || !authUserId,
  });
  const { data: eventsData, isLoading: loadingEvents } = useGetEventsQuery(undefined, { skip: !isAuthenticated });
  const { data: trendingHashtagsData } = useGetTrendingHashtagsQuery(undefined, {
    skip: !isAuthenticated,
  });

  const [bookEventMutation] = useBookExploreEventMutation();
  const [bookApiEvent] = useBookEventMutation();
  const [sharePostMutation, { isLoading: isSharing }] = useShareExplorePostMutation();

  const mergedPulsePins = useMemo(() => {
    const raw = (globalPulseData?.posts ?? exploreData?.posts ?? []) as Array<
      Record<string, unknown>
    >;
    const apiPins: ExplorePin[] = raw.map((p, idx) => {
      const media = Array.isArray(p.media) ? (p.media as Array<Record<string, unknown>>) : [];
      const rawDate = p.created_at || p.createdAt;
      const dt = rawDate ? new Date(String(rawDate)) : new Date();
      return {
        id: String(p.id || `gp-${idx}`),
        timestamp: dt.getTime(),
        month: dt.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
        day: String(dt.getDate()),
        title: String(p.title || String(p.caption || '').slice(0, 40) || 'Global Pulse'),
        city: String(p.location || 'Global'),
        address: String(p.location || 'Global'),
        price: 'Free',
        x: `${20 + ((idx * 17) % 60)}%`,
        y: `${25 + ((idx * 23) % 50)}%`,
        rotate: '0deg',
        count: toEngagementControls(p).hideLikeCount ? null : Number(p.likesCount ?? 0),
        avatars: [],
        image: resolveMediaUrl(
          (() => {
            const first = media[0];
            if (!first) return '';
            const isVid =
              String(first.media_type || first.type || '').toLowerCase() === 'video' ||
              /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(String(first.cdn_url || first.cdnUrl || first.url || ''));
            return isVid
              ? String(first.thumbnail_url || first.thumbnailUrl || '')
              : String(first.cdn_url || first.cdnUrl || first.url || first.thumbnail_url || first.thumbnailUrl || '');
          })(),
          false
        ),
        description: String(p.caption || ''),
      };
    });
    const apiEvents: ExplorePin[] = Array.isArray(eventsData?.events)
      ? (eventsData.events as Array<Record<string, unknown>>).map((ev, idx) => {
          const rawStart = ev.startDate || ev.start_date || ev.startsAt || ev.starts_at || ev.date;
          const dt = rawStart ? new Date(String(rawStart)) : new Date();
          return {
            id: String(ev.id || `ev-${idx}`),
            isEvent: true,
            timestamp: dt.getTime(),
            lat: Number(ev.lat) || undefined,
            lng: Number(ev.lng) || undefined,
            month: dt.toLocaleString('en-US', { month: 'short' }).toUpperCase(),
            day: String(dt.getDate()),
            title: String(ev.title || ev.name || 'Event'),
            city: String(ev.city || ev.location || 'Global'),
            address: String(ev.venue || ev.address || ev.location || 'Global'),
            price: ev.price ? String(ev.price) : 'Free',
            x: `${20 + ((idx * 17) % 60)}%`,
            y: `${25 + ((idx * 23) % 50)}%`,
            rotate: '0deg',
            count: Number(ev.attendeesCount ?? ev.attendees_count ?? 0),
            avatars: [],
            image: resolveMediaUrl(String(ev.coverUrl || ev.cover_url || ev.image || ''), false),
            description: String(ev.description || ''),
          };
        })
      : [];
    const combinedApi = [...apiEvents, ...apiPins];
    const seen = new Set(combinedApi.map((x) => x.id));
    return [...combinedApi, ...globalPulsePins.filter((x) => !seen.has(x.id))];
  }, [eventsData, exploreData, globalPulseData, globalPulsePins]);

  const mergedVerifiedPins = useMemo(() => {
    if (activeTab !== 'verified') return verifiedPins;
    const raw = (exploreData?.posts ?? []) as Array<Record<string, unknown>>;
    const apiVerified: VerifiedPin[] = raw.map((p, idx) => {
      const media = Array.isArray(p.media) ? (p.media as Array<Record<string, unknown>>) : [];
      const author = (p.isAnonymous ? { name: 'Anonymous' } : ((p.author as Record<string, unknown> | undefined) ?? {})) as Record<string, unknown>;
      return {
        id: String(p.id || `vp-${idx}`),
        author: String(author.name || author.username || 'Verified Creator'),
        avatar: resolveMediaUrl(String(author.avatar || ''), true),
        image: resolveMediaUrl(
          (() => {
            const first = media[0];
            if (!first) return '';
            const isVid =
              String(first.media_type || first.type || '').toLowerCase() === 'video' ||
              /\.(mp4|webm|mov|m3u8)(\?.*)?$/i.test(String(first.cdn_url || first.cdnUrl || first.url || ''));
            return isVid
              ? String(first.thumbnail_url || first.thumbnailUrl || '')
              : String(first.cdn_url || first.cdnUrl || first.url || first.thumbnail_url || first.thumbnailUrl || '');
          })(),
          false
        ),
        caption: String(p.caption || ''),
        x: `${20 + ((idx * 19) % 60)}%`,
        y: `${20 + ((idx * 21) % 55)}%`,
      };
    });
    const seen = new Set(apiVerified.map((x) => x.id));
    return [...apiVerified, ...verifiedPins.filter((x) => !seen.has(x.id))];
  }, [activeTab, exploreData, verifiedPins]);

  const mergedHashtags = useMemo(() => {
    const raw = (exploreData?.posts ?? []) as Array<Record<string, unknown>>;
    const counts = new Map<string, { count: number; category: string }>();
    for (const p of raw) {
      const tags = String(p.caption || '').match(/#[a-zA-Z0-9_]+/g) || [];
      const cat = String(p.category || 'Trending');
      for (const t of tags) {
        const prev = counts.get(t);
        counts.set(t, { count: (prev?.count ?? 0) + 1, category: prev?.category || cat });
      }
    }
    const apiTags: HashtagTrend[] = Array.from(counts.entries()).map(([tag, info], i) => ({
      rank: i + 1,
      tag,
      category: info.category,
      tagGroup: info.category,
      subtitle: 'Trending on INFLIQ',
      views: `${info.count} posts`,
      growth: '',
      color: 'bg-[#5f03ff]',
    }));
    const trendingApiTags: HashtagTrend[] = Array.isArray(trendingHashtagsData?.hashtags)
      ? (trendingHashtagsData.hashtags as Array<Record<string, unknown>>).map((h, i) => ({
          rank: i + 1,
          tag: String(h.tag || h.name || '#INFLIQ').startsWith('#')
            ? String(h.tag || h.name || '#INFLIQ')
            : `#${String(h.tag || h.name || 'INFLIQ')}`,
          category: String(h.category || 'Trending'),
          tagGroup: String(h.category || 'Trending'),
          subtitle: 'Trending on INFLIQ',
          views: `${Number(h.postsCount ?? h.posts_count ?? h.count ?? 0)} posts`,
          growth: '',
          color: 'bg-[#5f03ff]',
          following: Boolean(h.isFollowing ?? h.is_following),
        }))
      : [];
    const mergedApiTags = [...trendingApiTags, ...apiTags];
    const seen = new Set(mergedApiTags.map((x) => x.tag));
    return [...mergedApiTags, ...hashtags.filter((x) => !seen.has(x.tag))];
  }, [exploreData, hashtags, trendingHashtagsData]);

  const mergedShareFriends = useMemo(() => {
    const raw = (followingData?.following ?? []) as Array<Record<string, unknown>>;
    const apiFriends: ShareFriend[] = raw.map((u) => ({
      id: String(u.id || ''),
      name: String(u.name || u.username || 'Friend'),
      location: String(u.location || 'INFLIQ'),
      avatar: resolveMediaUrl(String(u.avatar || ''), true),
    }));
    const seen = new Set(apiFriends.map((x) => x.id));
    return [...apiFriends, ...shareFriends.filter((x) => !seen.has(x.id))];
  }, [followingData, shareFriends]);

  const filteredHashtags = useMemo(() => {
    if (hashtagFilter === 'All') return mergedHashtags;
    return mergedHashtags.filter(
      (h) => (h.tagGroup ?? h.category ?? '').toLowerCase() === hashtagFilter.toLowerCase()
    );
  }, [hashtagFilter, mergedHashtags]);

  const handleBookEvent = useCallback(
    (eventId: string | null) => {
      const targetId = eventId ?? bookedEventId;
      if (!targetId) return;
      const isEvent = mergedPulsePins.find((p) => p.id === targetId)?.isEvent;
      dispatch(setBookedEventId(eventId));
      if (!isEvent) {
        if (eventId) {
          void runOrUndo(
            bookEventMutation({ eventId }),
            () => dispatch(setBookedEventId(null)),
            'Could not book this event'
          );
        }
        return;
      }
      void runAction(
        bookApiEvent({ id: targetId, cancel: !eventId }),
        eventId ? 'Event booked' : 'Booking cancelled',
        eventId ? 'Could not book this event' : 'Could not cancel booking'
      ).then((ok) => {
        if (!ok) dispatch(setBookedEventId(eventId ? null : targetId));
      });
    },
    [bookApiEvent, bookEventMutation, bookedEventId, dispatch, mergedPulsePins]
  );

  const sendShare = useCallback(async () => {
    if (selectedFriends.length === 0) return;
    if (selectedVerifiedPin) {
      const shared = await runAction(
        sharePostMutation({
          pinId: selectedVerifiedPin.id,
          friendIds: selectedFriends,
          note: shareNote,
        }),
        '',
        'Could not share this post'
      );
      if (!shared) return;
      const shareText = `Shared ${selectedVerifiedPin.author}'s post${shareNote.trim() ? `: "${shareNote.trim()}"` : ''}`;
      selectedFriends.forEach((friendId) => {
        const friend = mergedShareFriends.find((f) => f.id === friendId);
        const matchedChat =
          chats.find((c) => friend && c.name.toLowerCase() === friend.name.toLowerCase());
        if (matchedChat) {
          dispatch(appendChatMessage({ chatId: matchedChat.id, text: shareText }));
        } else if (friend) {
          dispatch(
            ensureChatThread({ id: friend.id, name: friend.name, avatar: friend.avatar })
          );
          dispatch(appendChatMessage({ chatId: friend.id, text: shareText }));
        }
      });
    }
    dispatch(markShareSent(true));
    setTimeout(() => dispatch(markShareSent(false)), 2200);
  }, [
    chats,
    dispatch,
    mergedShareFriends,
    selectedFriends,
    selectedVerifiedPin,
    shareNote,
    sharePostMutation,
  ]);

  return {
    activeTab,
    setActiveTab: (tab: ExploreTabId) => dispatch(setActiveTab(tab)),
    hashtagFilter,
    setHashtagFilter: (filter: string) => dispatch(setHashtagFilter(filter)),
    isLoadingPins: loadingExplore || loadingEvents || loadingPulse,
    globalPulsePins: mergedPulsePins,
    verifiedPins: mergedVerifiedPins,
    filteredHashtags,
    shareFriends: mergedShareFriends,
    selectedEvent,
    setSelectedEvent: (ev: ExplorePin | null) => dispatch(setSelectedEvent(ev)),
    selectedVerifiedPin,
    setSelectedVerifiedPin: (pin: VerifiedPin | null) => dispatch(setSelectedVerifiedPin(pin)),
    bookedEventId,
    setBookedEventId: handleBookEvent,
    selectedFriends,
    toggleShareFriend: (id: string) => dispatch(toggleShareFriend(id)),
    shareNote,
    setShareNote: (val: string) => dispatch(setShareNote(val)),
    shareSent,
    isSharing,
    sendShare,
  };
}
