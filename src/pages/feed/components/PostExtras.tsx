/**
 * @module pages/feed/components/PostExtras.tsx
 * Reaction picker, likes list, and per-post analytics for feed cards.
 */
import {
  useGetPostAnalyticsQuery,
  useGetPostLikesQuery,
  useSyncPostReactMutation,
} from '@/services/api';
import {
  asList,
  pick,
  runAction,
  toPerson,
  type ApiRecord,
  loadErrorText,
} from '@/utils/apiShapes';
import { ListStatus, ModalShell, PersonRow } from '@/components/common/ui';

const REACTIONS = [
  ['like', '👍'],
  ['love', '❤️'],
  ['fire', '🔥'],
  ['laugh', '😂'],
  ['clap', '👏'],
  ['wow', '😮'],
] as const;

export type Reaction = (typeof REACTIONS)[number][0];

export function ReactionPicker({
  postId,
  current,
  onChange,
}: {
  postId: string;
  current: Reaction | null;
  onChange: (next: Reaction | null) => void;
}) {
  const [react, { isLoading }] = useSyncPostReactMutation();
  return (
    <div role="group" aria-label="React to post" className="flex justify-between px-1.5 py-1">
      {REACTIONS.map(([id, emoji]) => {
        const active = current === id;
        return (
          <button
            key={id}
            type="button"
            disabled={isLoading}
            aria-label={active ? `Remove ${id} reaction` : `React with ${id}`}
            aria-pressed={active}
            onClick={async () => {
              const ok = await runAction(
                react({ postId, reaction: id, remove: active }),
                active ? 'Reaction removed' : `Reacted ${emoji}`,
                'Could not update reaction'
              );
              if (ok) onChange(active ? null : id);
            }}
            className={`rounded-full p-1 text-base transition hover:scale-125 cursor-pointer ${
              active ? 'bg-[#f2eefd] dark:bg-[#5f03ff]/30' : ''
            }`}
          >
            {emoji}
          </button>
        );
      })}
    </div>
  );
}

export function PostLikesModal({
  postId,
  onClose,
  onOpenProfile,
}: {
  postId: string;
  onClose: () => void;
  onOpenProfile?: (userId: string, username?: string) => void;
}) {
  const { data, isLoading, error } = useGetPostLikesQuery(postId);
  const people = asList(data?.likes ?? data?.users).map(toPerson);
  return (
    <ModalShell title="Likes" onClose={onClose}>
      <ListStatus loading={isLoading} error={loadErrorText(error)} empty={people.length === 0} emptyText="No likes yet." />
      {people.map((p) => (
        <PersonRow
          key={p.id}
          person={p}
          onOpen={(id, name) => {
            onClose();
            onOpenProfile?.(id, name);
          }}
        />
      ))}
    </ModalShell>
  );
}

export function PostViewStats({ postId }: { postId: string }) {
  const { data, isLoading, isError } = useGetPostAnalyticsQuery(postId);
  const root = data as ApiRecord | undefined;
  const a = (root?.analytics as ApiRecord | undefined) ?? root;
  const value = (...keys: string[]) => (isLoading ? '…' : isError ? '—' : pick(a, ...keys) || '0');
  return (
    <div className="mt-3 grid grid-cols-2 gap-3">
      {[
        ['Views', value('viewsCount', 'views_count', 'totalViews', 'views')],
        ['Unique viewers', value('uniqueViewers', 'unique_viewers', 'viewersCount', 'viewers_count')],
      ].map(([label, v]) => (
        <div
          key={label}
          className="rounded-2xl border border-black/5 bg-[#fafafa] p-3.5 dark:border-white/10 dark:bg-[#141226]"
        >
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1 text-xl font-bold text-black dark:text-white">{v}</p>
        </div>
      ))}
    </div>
  );
}
