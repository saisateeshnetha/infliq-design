import { beforeEach, describe, expect, it } from 'vitest';
import { httpClient } from '@/lib/httpClient';
import { API_ENDPOINTS } from '@/services/api/endpoints';
import { resetMockCrudStore } from '@/services/api/mockApiRouter';

describe('httpClient (REST via httpClient mock adapter)', () => {
  beforeEach(() => {
    resetMockCrudStore();
  });

  it('dispatches feed, explore, and video REST endpoints cleanly', async () => {
    const like = await httpClient.post(API_ENDPOINTS.ENGAGEMENT.LIKE('p1'));
    expect(like.status).toBe(200);
    expect((like.data as { ok: boolean }).ok).toBe(true);

    const comment = await httpClient.post(API_ENDPOINTS.ENGAGEMENT.COMMENTS('p1'), { body: 'Nice shot!' });
    expect(comment.status).toBe(200);

    const explore = await httpClient.get(API_ENDPOINTS.FEED.EXPLORE, { params: { tab: 'all' } });
    expect(explore.status).toBe(200);

    const share = await httpClient.post(API_ENDPOINTS.ENGAGEMENT.SHARE('vp-1'), {
      channel: 'in_app',
      recipientIds: ['sf-1'],
      note: 'Check this out',
    });
    expect(share.status).toBe(200);

    const shortLike = await httpClient.post(API_ENDPOINTS.ENGAGEMENT.LIKE('sh-1'));
    expect(shortLike.status).toBe(200);

    const saveVision = await httpClient.post(API_ENDPOINTS.ENGAGEMENT.SAVE('vv-1'));
    expect(saveVision.status).toBe(200);
  });

  it('dispatches community, creation, messaging, and profile REST endpoints cleanly', async () => {
    const join = await httpClient.post(API_ENDPOINTS.COMMUNITY.JOIN('comm-health'));
    expect(join.status).toBe(200);

    const publish = await httpClient.post(API_ENDPOINTS.POSTS.BASE, {
      type: 'post',
      caption: 'Sunset',
      location: 'SF',
      visibility: 'public',
      mediaIds: ['m1'],
    });
    expect(publish.status).toBe(200);

    const notifs = await httpClient.get(API_ENDPOINTS.SOCIAL.REQUESTS_INCOMING);
    expect(notifs.status).toBe(200);

    const notif = await httpClient.post(API_ENDPOINTS.SOCIAL.REQUEST_ACCEPT('n1'));
    expect(notif.status).toBe(200);

    const settings = await httpClient.patch(API_ENDPOINTS.USERS.PREFERENCES_NOTIFICATIONS, {
      pushLikesComments: true,
    });
    expect(settings.status).toBe(200);
  });

  it('executes full CRUD lifecycle across posts, communities, and profile', async () => {
    // 1. Feed Post CRUD
    const createdPost = await httpClient.post(API_ENDPOINTS.POSTS.BASE, { caption: 'Initial post' });
    const postId = (createdPost.data as { id: string }).id;
    expect(postId).toBeTruthy();
    const fetchedPost = await httpClient.get(API_ENDPOINTS.POSTS.BY_ID(postId));
    expect((fetchedPost.data as { caption: string }).caption).toBe('Initial post');
    const updatedPost = await httpClient.patch(API_ENDPOINTS.POSTS.BY_ID(postId), { caption: 'Updated post' });
    expect((updatedPost.data as { caption: string }).caption).toBe('Updated post');
    const deletedPost = await httpClient.delete(API_ENDPOINTS.POSTS.BY_ID(postId));
    expect((deletedPost.data as { deleted: boolean }).deleted).toBe(true);
    await expect(httpClient.get(API_ENDPOINTS.POSTS.BY_ID(postId))).rejects.toThrow();

    // 2. Community List & Create
    const createdComm = await httpClient.post(API_ENDPOINTS.COMMUNITY.LIST, { name: 'AI Makers', category: 'Tech' });
    const commId = (createdComm.data as { id: string }).id;
    expect(commId).toBeTruthy();

    // 3. Profile Update & Fetch
    const updatedProfile = await httpClient.patch(API_ENDPOINTS.USERS.ME, { bio: 'Building INFLIQ worldwide' });
    expect((updatedProfile.data as { bio: string }).bio).toBe('Building INFLIQ worldwide');
    const fetchedProfile = await httpClient.get(API_ENDPOINTS.USERS.ME);
    expect((fetchedProfile.data as { bio: string }).bio).toBe('Building INFLIQ worldwide');
  });
});
