import { describe, expect, it } from 'vitest';
import { FOOTER_LINKS } from '@/constants/auth';

const files = import.meta.glob<string>(['../../vercel.json', '../../public/*.html'], {
  query: '?raw',
  import: 'default',
  eager: true,
});
const { rewrites } = JSON.parse(files['../../vercel.json']) as {
  rewrites: Array<{ source: string; destination: string }>;
};
/** The first rewrite wins on the live host; the last one sends every other address to the app. */
const appRule = rewrites.findIndex((r) => r.destination === '/index.html');

const PAGES = ['/privacy-policy', '/terms', '/delete-account', '/child-safety'];

describe('public policy pages', () => {
  it.each(PAGES)('%s is its own page, before the app and its login guard', (path) => {
    for (const address of [path, `${path}/`]) {
      const rule = rewrites.findIndex((r) => r.source === address);
      expect(rule).toBeGreaterThanOrEqual(0);
      expect(rule).toBeLessThan(appRule);
      expect(rewrites[rule].destination).toBe(`${path}.html`);
    }
  });

  it.each(PAGES)('%s can be read without the app and names INFLIQ', (path) => {
    const html = files[`../../public${path}.html`];
    expect(html).toContain('INFLIQ');
    expect(html).not.toContain('/src/main.tsx');
    expect(html).not.toMatch(/\[(COMPANY|EMAIL|NUMBER|PURPOSE|LIST)/);
  });

  it('are linked from the login footer', () => {
    const hrefs = FOOTER_LINKS.flatMap((link) => ('href' in link ? [link.href] : []));
    expect(hrefs).toEqual(PAGES);
  });
});
