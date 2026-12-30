/**
 * @module pages/settings/components/ToolsExtrasPanel.tsx
 * Time spent, creator insights, story archive, payment history, and data preferences.
 */
import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  useGetAnalyticsOverviewQuery,
  useGetArchivedStoriesQuery,
  useGetPaymentOrderByIdQuery,
  useGetPaymentOrdersQuery,
  useGetPreferencesQuery,
  useGetTimeSpentQuery,
  useUpdateDataSaverPreferenceMutation,
  useUpdateVerificationVisibilityMutation,
} from '@/services/api';
import { formatDuration, asList, formatDate, pick, runAction, type ApiRecord } from '@/utils/apiShapes';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { ListStatus, PANEL_CLASS } from '@/components/common/ui';

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: () => ReactNode }) {
  const [open, setOpen] = useState(false);
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 border-b border-[#ececf1] py-4 text-left transition hover:opacity-80 dark:border-white/10 cursor-pointer"
      >
        <span>
          <span className="block text-[14px] font-semibold text-black dark:text-white">{title}</span>
          <span className="mt-0.5 block text-[12px] text-[#737373] dark:text-slate-400">{subtitle}</span>
        </span>
        <Icon className="h-4 w-4 shrink-0 text-[#8e8e93]" />
      </button>
      {open && <div className={PANEL_CLASS}>{children()}</div>}
    </div>
  );
}

function Stats({ items }: { items: Array<[string, string | number]> }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd className="mt-0.5 text-lg font-bold text-black dark:text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function TimeSpent() {
  const { data, isLoading, isError } = useGetTimeSpentQuery();
  const daily = data?.daily ?? [];
  const max = Math.max(1, ...daily.map((d) => d.seconds));
  return (
    <>
      <ListStatus loading={isLoading} error={isError} empty={!data} emptyText="No usage recorded yet." />
      {data && (
        <Stats
          items={[
            ['Daily average', formatDuration(data.avgDailySeconds ?? 0)],
            ['Total', formatDuration(data.totalSeconds ?? 0)],
          ]}
        />
      )}
      {daily.map((d) => (
        <div key={d.day} className="flex items-center gap-3">
          <span className="w-24 shrink-0">{formatDate(d.day)}</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
            <span
              className="block h-full rounded-full bg-[#5f03ff]"
              style={{ width: `${(d.seconds / max) * 100}%` }}
            />
          </span>
          <span className="w-20 shrink-0 text-right">{formatDuration(d.seconds)}</span>
        </div>
      ))}
    </>
  );
}

function Insights() {
  const { data, isLoading, isError } = useGetAnalyticsOverviewQuery();
  const a = data?.analytics;
  const top = asList(a?.topPosts);
  return (
    <>
      <ListStatus loading={isLoading} error={isError} empty={!a} emptyText="No insights yet." />
      {a && (
        <Stats
          items={[
            ['Posts', pick(a, 'totalPosts') || 0],
            ['Stories', pick(a, 'totalStories') || 0],
            ['Views', pick(a, 'totalViews') || 0],
            ['Accounts reached', pick(a, 'uniqueAccountsReached') || 0],
          ]}
        />
      )}
      {top.length > 0 && <p className="pt-2 font-bold text-black dark:text-white">Top posts</p>}
      {top.map((p) => (
        <div key={pick(p, 'id')} className="flex justify-between gap-3">
          <span className="capitalize">
            {pick(p, 'type').replace('_', ' ')} · {formatDate(pick(p, 'created_at'))}
          </span>
          <span className="font-semibold">{pick(p, 'views_count') || 0} views</span>
        </div>
      ))}
    </>
  );
}

function StoryArchive() {
  const { data, isLoading, isError } = useGetArchivedStoriesQuery();
  const stories = asList(data?.stories);
  return (
    <>
      <ListStatus
        loading={isLoading}
        error={isError}
        empty={stories.length === 0}
        emptyText="Stories appear here after 24 hours."
      />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {stories.map((s) => {
          const media = asList(s.media)[0];
          const image = resolveMediaUrl(pick(media, 'thumbnail_url', 'thumbnailUrl', 'cdn_url', 'cdnUrl'));
          return (
            <figure key={pick(s, 'id')}>
              <div className="aspect-[3/4] overflow-hidden rounded-xl bg-[#5f03ff]/10">
                {image && <img src={image} alt={pick(s, 'caption') || 'Archived story'} className="h-full w-full object-cover" />}
              </div>
              <figcaption className="mt-1">{formatDate(pick(s, 'created_at', 'createdAt'))}</figcaption>
            </figure>
          );
        })}
      </div>
    </>
  );
}

function orderAmount(o: ApiRecord): string {
  return [pick(o, 'currency'), pick(o, 'amount')].filter(Boolean).join(' ');
}

function PaymentDetail({ id }: { id: string }) {
  const { data, isLoading, isError } = useGetPaymentOrderByIdQuery(id);
  const o = data?.order as ApiRecord | undefined;
  return (
    <div className="rounded-xl bg-white p-3 dark:bg-white/5">
      <ListStatus loading={isLoading} error={isError} empty={!o} emptyText="Order not found." />
      {o && (
        <p>
          Order {pick(o, 'id')} · {orderAmount(o)} · {pick(o, 'status')} ·{' '}
          {formatDate(pick(o, 'created_at', 'createdAt'), true)}
        </p>
      )}
    </div>
  );
}

function Payments() {
  const { data, isLoading, isError } = useGetPaymentOrdersQuery();
  const [selected, setSelected] = useState<string | null>(null);
  const orders = asList(data?.orders);
  return (
    <>
      <ListStatus loading={isLoading} error={isError} empty={orders.length === 0} emptyText="No payments yet." />
      {orders.map((o) => {
        const id = pick(o, 'id');
        return (
          <div key={id}>
            <button
              type="button"
              onClick={() => setSelected((cur) => (cur === id ? null : id))}
              className="flex w-full justify-between gap-3 py-1.5 text-left cursor-pointer hover:text-[#5f03ff]"
            >
              <span>
                {pick(o, 'purpose') || 'Payment'} · {formatDate(pick(o, 'created_at', 'createdAt'))}
              </span>
              <span className="font-semibold">
                {orderAmount(o)} · {pick(o, 'status')}
              </span>
            </button>
            {selected === id && <PaymentDetail id={id} />}
          </div>
        );
      })}
    </>
  );
}

function CheckRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 border-b border-[#ececf1] py-4 dark:border-white/10 cursor-pointer">
      <span>
        <span className="block text-[14px] font-semibold text-black dark:text-white">{label}</span>
        <span className="mt-0.5 block text-[12px] text-[#737373] dark:text-slate-400">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="h-[26px] w-[46px] shrink-0 cursor-pointer appearance-none rounded-full bg-[#d4d4d8] p-0.5 transition before:block before:h-[22px] before:w-[22px] before:rounded-full before:bg-white before:shadow before:transition-transform before:content-[''] checked:bg-[#5f03ff] checked:before:translate-x-5 disabled:opacity-60 dark:bg-slate-700 dark:checked:bg-[#5f03ff]"
      />
    </label>
  );
}

export function ToolsExtrasPanel({ isVerified }: { isVerified: boolean }) {
  const { data: prefs } = useGetPreferencesQuery();
  const [updateDataSaver, { isLoading: savingData }] = useUpdateDataSaverPreferenceMutation();
  const [updateVisibility, { isLoading: savingBadge }] = useUpdateVerificationVisibilityMutation();
  const [badgeVisible, setBadgeVisible] = useState(true);
  const dataSaver = Boolean((prefs?.preferences as ApiRecord | undefined)?.dataSaver);

  return (
    <div>
      <CheckRow
        label="Data saver"
        hint="Use less data when loading photos and videos."
        checked={dataSaver}
        disabled={savingData || !prefs}
        onChange={(next) =>
          void runAction(
            updateDataSaver({ dataSaver: next }),
            `Data saver ${next ? 'on' : 'off'}`,
            'Could not update data saver'
          )
        }
      />
      {isVerified && (
        <CheckRow
          label="Show verified badge"
          hint="Display your Verified badge on your profile."
          checked={badgeVisible}
          disabled={savingBadge}
          onChange={async (next) => {
            const ok = await runAction(
              updateVisibility({ showVerifiedBadge: next }),
              next ? 'Verified badge shown' : 'Verified badge hidden',
              'Could not update badge visibility'
            );
            if (ok) setBadgeVisible(next);
          }}
        />
      )}
      <Section title="Time spent" subtitle="Your daily time on INFLIQ">
        {() => <TimeSpent />}
      </Section>
      <Section title="Creator insights" subtitle="Views and reach across your posts and stories">
        {() => <Insights />}
      </Section>
      <Section title="Story archive" subtitle="Your expired stories, visible only to you">
        {() => <StoryArchive />}
      </Section>
      <Section title="Payment history" subtitle="Orders and payments on your account">
        {() => <Payments />}
      </Section>
    </div>
  );
}
