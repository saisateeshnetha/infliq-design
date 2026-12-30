/**
 * @module pages/creation/components/TagPeople.tsx
 * Finds people by name and tags them in a new post.
 */
import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { useSearchUsersQuery } from '@/services/api';
import { useAppSelector } from '@/store/hooks';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { asList, toPerson, type ApiPerson } from '@/utils/apiShapes';

/** The most people the server accepts on one post. */
const MAX_TAGS = 30;

interface TagPeopleProps {
  value: ApiPerson[];
  onChange: (next: ApiPerson[]) => void;
  /** Row without a box, for the phone share page. */
  plain?: boolean;
}

export function TagPeople({ value, onChange, plain }: TagPeopleProps) {
  const myId = useAppSelector((s) => s.auth.user?.id);
  const [text, setText] = useState('');
  const query = useDebouncedValue(text.trim(), 250);
  const { currentData, isFetching, isError } = useSearchUsersQuery(query, { skip: !query });
  const found = asList(currentData?.users)
    .map(toPerson)
    .filter((p) => p.id && p.id !== myId && !value.some((v) => v.id === p.id))
    .slice(0, 6);
  const full = value.length >= MAX_TAGS;
  const message = isError ? 'Could not search right now' : isFetching || !currentData ? 'Searching…' : 'No people found';

  return (
    <div className="relative">
      <label
        className={
          plain
            ? 'flex h-10 items-center gap-[13px] font-medium'
            : 'mt-1.5 flex h-[46px] items-center gap-2 rounded-[12px] border border-[#d0d5dd] px-3.5 text-[13.5px] dark:border-white/15'
        }
      >
        <UserPlus className={plain ? 'h-6 w-6 shrink-0' : 'h-4 w-4 shrink-0 text-[#737373]'} />
        <input
          type="text"
          value={text}
          disabled={full}
          onChange={(e) => setText(e.target.value)}
          placeholder={full ? `You can tag up to ${MAX_TAGS} people` : plain ? 'Tag People' : 'Add Participants'}
          aria-label="Tag people"
          className={`w-full min-w-0 bg-transparent outline-none ${
            plain ? 'placeholder:text-black dark:placeholder:text-white' : 'placeholder:text-[#737373]'
          }`}
        />
        {plain && value.length > 0 && (
          <span className="flex shrink-0 -space-x-2.5">
            {value.slice(0, 4).map((p) => (
              <img
                key={p.id}
                src={p.avatar}
                alt=""
                className="h-10 w-10 rounded-full border-2 border-white object-cover dark:border-[#0b0f1a]"
              />
            ))}
          </span>
        )}
      </label>
      {text.trim() && (
        <div className="absolute inset-x-0 top-full z-10 mt-1 max-h-[220px] overflow-y-auto rounded-[12px] border border-[#e5e5ea] bg-white p-1 shadow-lg dark:border-white/15 dark:bg-[#1e293b]">
          {found.length === 0 ? (
            <p role="status" className="px-3 py-2 text-[12px] text-[#737373] dark:text-slate-400">
              {message}
            </p>
          ) : (
            found.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onChange([...value, p]);
                  setText('');
                }}
                className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <img src={p.avatar} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
                <span className="truncate text-[13px] font-semibold text-black dark:text-white">{p.name}</span>
                {p.username && (
                  <span className="truncate text-[12px] text-[#737373] dark:text-slate-400">@{p.username}</span>
                )}
              </button>
            ))
          )}
        </div>
      )}
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((p) => (
            <span
              key={p.id}
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#f2eefd] py-1 pr-1.5 pl-3 text-[12px] font-semibold text-[#5f03ff] dark:bg-[#5f03ff]/25 dark:text-[#c4b5fd]"
            >
              <span className="truncate">{p.name}</span>
              <button
                type="button"
                onClick={() => onChange(value.filter((v) => v.id !== p.id))}
                aria-label={`Remove ${p.name}`}
                className="rounded-full p-0.5 hover:bg-[#5f03ff]/15 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
