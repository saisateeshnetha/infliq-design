/**
 * @module pages/settings/settingsContent.ts
 * Text shared by the web and phone settings pages.
 */
import defaultAvatar from '@/assets/default-avatar.svg';

/** Who may do something, as the server names it. */
export const AUDIENCE: Record<string, string> = { everyone: 'Everyone', followers: 'Followers', none: 'No one' };

type Account = { id: string; name: string; handle: string; avatar?: string; verified?: boolean };
export const toPersonRow = (a: Account) => ({
  id: a.id,
  name: a.name,
  username: a.handle.replace(/^@/, ''),
  avatar: a.avatar || defaultAvatar,
  verified: Boolean(a.verified),
});

/** Names of the saved text sizes, smallest first. */
export const TEXT_SIZES: Record<string, string> = {
  small: 'Small',
  medium: 'Standard',
  large: 'Large',
  xlarge: 'Extra large',
};

const DEFAULT_POLICIES = [
  [
    'Community Guidelines',
    'How we build a respectful and welcoming community',
    'Treat everyone on INFLIQ with respect. Harassment, hate speech, impersonation, spam, and non-consensual content are prohibited and may result in content removal or account suspension.',
  ],
  [
    'Terms of Use',
    'The terms that apply when you use INFLIQ',
    'By using INFLIQ, you confirm you are at least 13 years old, own or have permission to share the media you upload, and agree to abide by our safety, copyright, and acceptable-use rules.',
  ],
  [
    'Privacy Policy',
    'How your information is collected, used and protected',
    'INFLIQ collects only the account, profile, and content data needed to operate your feed, messaging, and live features. We encrypt credentials, never sell personal data, and provide full data export and deletion controls in Settings.',
  ],
  [
    'Cookies and similar technologies',
    'Learn about cookies and manage your preferences',
    'Essential session storage keeps you signed in securely and remembers your theme and language preferences.',
  ],
  [
    'Open-source licenses',
    'Acknowledgments and third-party software licenses',
    'INFLIQ is built with React, Redux Toolkit, RTK Query, Tailwind CSS, Socket.IO, LiveKit, i18next, and Lucide Icons under MIT / Apache-2.0 open-source licenses.',
  ],
];

/** The full page that belongs to a policy, when there is one. */
export function policyPage(title: string): string | null {
  if (/terms/i.test(title)) return 'terms';
  return /privacy/i.test(title) ? 'privacy' : null;
}

/** Title, subtitle and text of every policy; the server's own texts win. */
export function aboutPolicies(policies?: Array<Record<string, unknown>>): string[][] {
  if (!Array.isArray(policies) || policies.length === 0) return DEFAULT_POLICIES;
  return policies.map((p) => [String(p.title || ''), String(p.subtitle || ''), String(p.content || '')]);
}
