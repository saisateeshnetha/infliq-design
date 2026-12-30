/**
 * @module components/common/PublicDocument.tsx
 * Published policy, about, and help content served by the content API.
 */
import { useState } from 'react';
import {
  useGetPublicAboutQuery,
  useGetPublicFaqsQuery,
  useGetPublicHelpTopicBySlugQuery,
  useGetPublicHelpTopicsQuery,
  useGetPublicPolicyBySlugQuery,
} from '@/services/api';
import { asList, formatDate, pick, toPlainText, type ApiRecord } from '@/utils/apiShapes';
import { ListStatus } from './ui';

const BODY = 'whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300';

const contentOf = (r: ApiRecord | undefined) =>
  toPlainText(pick(r, 'content', 'body', 'contentHtml', 'content_html', 'description', 'summary'));

export function PolicyDocument({ slug }: { slug: string }) {
  const { data, isLoading, isError } = useGetPublicPolicyBySlugQuery(slug);
  const updated = formatDate(pick(data?.policy, 'updatedAt', 'updated_at', 'publishedAt', 'published_at'));
  return (
    <div>
      <ListStatus loading={isLoading} error={isError} empty={!data?.policy} emptyText="This policy is not published yet." />
      {updated && <p className="mb-3 text-xs text-slate-500">Last updated {updated}</p>}
      <p className={BODY}>{contentOf(data?.policy)}</p>
    </div>
  );
}

function AboutDocument() {
  const { data, isLoading, isError } = useGetPublicAboutQuery();
  return (
    <div>
      <ListStatus loading={isLoading} error={isError} empty={!data?.about} emptyText="Nothing published yet." />
      <p className={BODY}>{contentOf(data?.about)}</p>
    </div>
  );
}

function HelpTopic({ slug }: { slug: string }) {
  const { data, isLoading, isError } = useGetPublicHelpTopicBySlugQuery(slug);
  const topic = data?.topic ?? data?.helpTopic;
  return (
    <div className="pb-3">
      <ListStatus loading={isLoading} error={isError} empty={!topic} emptyText="Topic unavailable." />
      <p className={BODY}>{contentOf(topic)}</p>
    </div>
  );
}

function HelpDocument() {
  const topics = useGetPublicHelpTopicsQuery();
  const faqs = useGetPublicFaqsQuery();
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const topicRows = asList(topics.data?.topics ?? topics.data?.helpTopics);
  const faqRows = asList(faqs.data?.faqs);
  return (
    <div className="space-y-4 text-sm text-black dark:text-white">
      <ListStatus
        loading={topics.isLoading || faqs.isLoading}
        error={topics.isError && faqs.isError}
        empty={topicRows.length + faqRows.length === 0}
        emptyText="No help topics published yet."
      />
      {topicRows.map((t) => {
        const slug = pick(t, 'slug');
        return (
          <div key={slug}>
            <button
              type="button"
              aria-expanded={openSlug === slug}
              onClick={() => setOpenSlug((cur) => (cur === slug ? null : slug))}
              className="w-full py-1.5 text-left font-semibold hover:text-[#5f03ff] cursor-pointer"
            >
              {pick(t, 'title', 'name')}
            </button>
            {openSlug === slug && <HelpTopic slug={slug} />}
          </div>
        );
      })}
      {faqRows.map((f) => (
        <details key={pick(f, 'id', 'question')}>
          <summary className="cursor-pointer font-semibold">{pick(f, 'question', 'title')}</summary>
          <p className={BODY}>{toPlainText(pick(f, 'answer', 'body'))}</p>
        </details>
      ))}
    </div>
  );
}

export function PublicDocument({ title }: { title: string }) {
  if (title === 'Terms') return <PolicyDocument slug="terms-of-use" />;
  if (title === 'Privacy') return <PolicyDocument slug="privacy-policy" />;
  if (title === 'About') return <AboutDocument />;
  if (title === 'Help') return <HelpDocument />;
  return <p className={BODY}>For help, contact support@infliq.app or sign in to use Settings &amp; Support.</p>;
}
