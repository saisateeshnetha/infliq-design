/**
 * @module constants/auth.ts
 * Domain models, seed fixtures, and constants for the Auth module.
 */
import type { FooterLink } from '@/types';

export const BRAND_CONTENT = {
  name: 'INFLIQ',
  taglinePrefix: 'Redefines how the world ',
  taglineHighlightPrimary: 'connects',
  taglineHighlightSecondary: 'instant,',
  taglineSuffix: ' intelligent, and infinitely inspiring.',
  copyright: '© 2026 INFLIQ',
};

export const FOOTER_LINKS: FooterLink[] = [
  { label: 'About', route: 'settings', section: 'about' },
  { label: 'Blog', route: 'buzz' },
  { label: 'Jobs', route: 'settings', section: 'about' },
  { label: 'Help', route: 'settings', section: 'help' },
  { label: 'API', route: 'settings', section: 'help' },
  { label: 'Privacy', href: '/privacy-policy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Delete account', href: '/delete-account' },
  { label: 'Child safety', href: '/child-safety' },
  { label: 'Contact', route: 'settings', section: 'help' },
  { label: 'Infliq Verified', route: 'settings', section: 'verified' },
];

export const INITIAL_AUTH_STATE = {
  identifier: '',
  password: '',
  rememberMe: false,
};
