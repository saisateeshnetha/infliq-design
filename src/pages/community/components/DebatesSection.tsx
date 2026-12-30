/**
 * @module pages/community/components/DebatesSection.tsx
 * Active debates and polls with voting, comments, and creation.
 */
import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  useAddDebateCommentMutation,
  useCreateDebateMutation,
  useGetDebateByIdQuery,
  useGetDebatesQuery,
  useVoteDebateMutation,
} from '@/services/api';
import { asList, pick, runAction, toPerson, type ApiRecord } from '@/utils/apiShapes';
import { INPUT_CLASS, ListStatus, ModalShell, PRIMARY_BTN, SMALL_BTN } from '@/components/common/ui';

const titleOf = (d: ApiRecord) => pick(d, 'title', 'question', 'topic') || 'Debate';

function DebateDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading, isError } = useGetDebateByIdQuery(id);
  const debate = data?.debate as ApiRecord | undefined;
  const [vote, { isLoading: voting }] = useVoteDebateMutation();
  const [addComment, { isLoading: commenting }] = useAddDebateCommentMutation();
  const [text, setText] = useState('');
  // The API takes options as plain strings and may return them that way too.
  const options = (Array.isArray(debate?.options) ? debate.options : []).map((o: unknown) =>
    typeof o === 'string' ? { text: o } : (o as ApiRecord)
  );
  const votesOf = (o: ApiRecord) => Number(pick(o, 'votesCount', 'votes_count', 'votes')) || 0;
  const total = options.reduce((sum, o) => sum + votesOf(o), 0);
  const myVote = pick(
    debate,
    'myVoteIndex',
    'viewerVoteIndex',
    'my_vote_index',
    'myVoteOptionId',
    'viewerVoteOptionId',
    'my_vote'
  );
  const comments = asList(debate?.comments ?? (data as ApiRecord | undefined)?.comments);

  return (
    <ModalShell title={debate ? titleOf(debate) : 'Debate'} onClose={onClose}>
      <ListStatus loading={isLoading} error={isError} empty={!debate} emptyText="This debate is unavailable." />
      {pick(debate, 'description') && <p className="mb-3 text-sm dark:text-slate-300">{pick(debate, 'description')}</p>}
      <div className="space-y-2">
        {options.map((o, optionIndex) => {
          const voted = myVote !== '' && [String(optionIndex), pick(o, 'id')].includes(myVote);
          const pct = total ? Math.round((votesOf(o) / total) * 100) : 0;
          return (
            <button
              key={optionIndex}
              type="button"
              disabled={voting}
              aria-pressed={voted}
              onClick={() => void runAction(vote({ id, optionIndex }), 'Vote saved', 'Could not save vote')}
              className={`relative flex w-full justify-between overflow-hidden rounded-xl border px-4 py-2.5 text-sm font-semibold dark:text-white cursor-pointer ${
                voted ? 'border-[#5f03ff]' : 'border-black/10 dark:border-white/15'
              }`}
            >
              <span className="absolute inset-y-0 left-0 bg-[#5f03ff]/15" style={{ width: `${pct}%` }} />
              <span className="relative">{pick(o, 'text', 'label', 'title')}</span>
              <span className="relative">{pct}%</span>
            </button>
          );
        })}
      </div>
      <h4 className="mt-5 mb-1 text-xs font-bold dark:text-white">Comments · {comments.length}</h4>
      {comments.map((c) => (
        <p key={pick(c, 'id')} className="py-1.5 text-xs dark:text-slate-300">
          <span className="font-semibold">{toPerson(c).name}</span> {pick(c, 'body', 'text')}
        </p>
      ))}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const body = text.trim();
          if (body && (await runAction(addComment({ id, body }), 'Comment added', 'Could not add comment'))) setText('');
        }}
        className="mt-2 flex items-end gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment"
          aria-label="Add a comment"
          className={INPUT_CLASS}
        />
        <button type="submit" disabled={commenting || !text.trim()} className={PRIMARY_BTN}>
          Send
        </button>
      </form>
    </ModalShell>
  );
}

function CreateDebate({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [createDebate, { isLoading }] = useCreateDebateMutation();
  return (
    <ModalShell title="Start a debate" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const filled = options.map((o) => o.trim()).filter(Boolean);
          if (title.trim().length < 5 || filled.length < 2 || filled.length > 4) {
            toast.error('Add a question of at least 5 characters and 2 to 4 options');
            return;
          }
          if (new Set(filled.map((o) => o.toLowerCase())).size < filled.length) {
            toast.error('Each option must be different');
            return;
          }
          const ok = await runAction(
            createDebate({ topic: title.trim(), options: filled }),
            'Debate started',
            'Could not start debate'
          );
          if (ok) onClose();
        }}
        className="space-y-3"
      >
        <label className="block text-xs font-semibold dark:text-slate-200">
          Question
          <input type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLASS} />
        </label>
        {options.map((o, i) => (
          <label key={i} className="block text-xs font-semibold dark:text-slate-200">
            Option {i + 1}
            <input
              type="text"
              maxLength={80}
              value={o}
              onChange={(e) => setOptions((prev) => prev.map((x, xi) => (xi === i ? e.target.value : x)))}
              className={INPUT_CLASS}
            />
          </label>
        ))}
        <div className="flex gap-2">
          {options.length < 4 && (
            <button type="button" onClick={() => setOptions((o) => [...o, ''])} className={SMALL_BTN}>
              Add option
            </button>
          )}
          <button type="submit" disabled={isLoading} className={PRIMARY_BTN}>
            {isLoading ? 'Starting…' : 'Start debate'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function DebatesSection() {
  const { data, isLoading, isError } = useGetDebatesQuery();
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const debates = asList(data?.debates);
  return (
    <section className="rounded-[25px] border border-[#e8e8ee] bg-white p-5 dark:border-white/10 dark:bg-[#111827]">
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-bold text-black dark:text-white">Debates &amp; polls</h2>
        <button type="button" onClick={() => setCreating(true)} className={SMALL_BTN}>
          Start a debate
        </button>
      </div>
      <ListStatus loading={isLoading} error={isError} empty={debates.length === 0} emptyText="No active debates. Start the first one." />
      {debates.map((d) => (
        <button
          key={pick(d, 'id')}
          type="button"
          onClick={() => setOpenId(pick(d, 'id'))}
          className="mt-2 block w-full rounded-xl bg-[#f7f7fa] px-4 py-3 text-left text-sm font-semibold text-black hover:bg-[#f2eefd] dark:bg-white/5 dark:text-white cursor-pointer"
        >
          {titleOf(d)}
        </button>
      ))}
      {openId && <DebateDetail id={openId} onClose={() => setOpenId(null)} />}
      {creating && <CreateDebate onClose={() => setCreating(false)} />}
    </section>
  );
}
