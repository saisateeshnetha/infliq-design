import { describe, expect, it } from 'vitest';
import { countryName, mapApiCommunity } from '@/hooks/controllers/useCommunityController';

const none = new Set<string>();

describe('communities from the API', () => {
  it('reads country, member pictures, bookmark and join request state', () => {
    const c = mapApiCommunity(
      {
        id: 'c1',
        name: 'Hyderabad Creators',
        countryCode: 'IN',
        membersCount: 21,
        moreMembersCount: 18,
        memberPreview: [{ id: 'u1', username: 'vamsi', name: 'Vamsi', avatar: 'https://x.test/a.jpg' }],
        isMember: false,
        isBookmarked: true,
        joinStatus: 'pending',
        is_private: true,
      },
      none,
      none
    );
    expect(c).toMatchObject({
      country: 'India',
      extraCount: '18+',
      members: ['https://x.test/a.jpg'],
      memberPeople: [{ id: 'u1', name: 'Vamsi' }],
      bookmarked: true,
      requested: true,
      joined: false,
      isPrivate: true,
    });
  });

  it('keeps working when nothing optional is sent', () => {
    const c = mapApiCommunity({ id: 'c2', name: 'A', countryCode: null, membersCount: 1, joinStatus: 'none' }, none, none);
    expect(c).toMatchObject({ country: 'Global', extraCount: '1', members: [], requested: false, bookmarked: false });
    expect(countryName('Hyderabad')).toBe('Hyderabad');
  });
});
