/**
 * @module layouts/components/GlobalSearchResults.tsx
 * People, posts, and communities returned by the unified search API.
 */
import { mapApiPost } from '@/hooks/controllers/useFeedController';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { asList, pick, toPerson } from '@/utils/apiShapes';
import { useGlobalSearchQuery } from '@/services/api';
import type { FeedPost } from '@/types';
import { ListStatus, PersonRow } from '@/components/common/ui';

interface GlobalSearchResultsProps {
  query: string;
  onOpenProfile: (userId: string, username?: string) => void;
  onOpenPost: (post: FeedPost) => void;
  onOpenCommunity: (name: string) => void;
}

const HEADING = 'px-1 pt-2 pb-1 text-xs font-bold text-slate-500 dark:text-slate-400';

export function GlobalSearchResults({ query, onOpenProfile, onOpenPost, onOpenCommunity }: GlobalSearchResultsProps) {
  const q = useDebouncedValue(query.trim(), 300);
  const { currentData, isFetching, isError } = useGlobalSearchQuery({ q, type: 'all' }, { skip: q.length < 2 });
  if (query.trim().length < 2) return null;

  const people = asList(currentData?.users ?? currentData?.results?.users).slice(0, 5).map(toPerson);
  const posts = asList(currentData?.posts ?? currentData?.results?.posts).slice(0, 5).map(mapApiPost);
  const communities = asList(currentData?.communities ?? currentData?.results?.communities).slice(0, 5);
  const total = people.length + posts.length + communities.length;

  return (
    <div
      role="region"
      aria-label="Search results"
      className="absolute inset-x-0 top-[calc(100%+8px)] z-50 max-h-[70vh] overflow-y-auto rounded-2xl border border-black/10 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-[#111827]"
    >
      <ListStatus
        loading={!currentData && (isFetching || q !== query.trim())}
        error={isError}
        empty={total === 0}
        emptyText={`No results for “${q}”.`}
      />
      {people.length > 0 && <h3 className={HEADING}>People</h3>}
      {people.map((p) => (
        <PersonRow key={p.id} person={p} onOpen={onOpenProfile} />
      ))}
      {posts.length > 0 && <h3 className={HEADING}>Posts</h3>}
      {posts.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onOpenPost(p)}
          className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          {p.images[0] && <img src={p.images[0]} alt="" className="h-9 w-9 rounded-lg object-cover" />}
          <span className="min-w-0">
            <span className="block truncate text-sm text-black dark:text-white">{p.caption || 'Post'}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{p.author}</span>
          </span>
        </button>
      ))}
      {communities.length > 0 && <h3 className={HEADING}>Communities</h3>}
      {communities.map((c) => (
        <button
          key={pick(c, 'id')}
          type="button"
          onClick={() => onOpenCommunity(pick(c, 'name'))}
          className="block w-full truncate rounded-lg p-1.5 text-left text-sm text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/10 cursor-pointer"
        >
          {pick(c, 'name')}
        </button>
      ))}
    </div>
  );
}
