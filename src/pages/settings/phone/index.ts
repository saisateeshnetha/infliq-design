/**
 * @module pages/settings/phone/index.ts
 * Settings pages that have their own layout on phones, by section id.
 */
import type { ComponentType } from 'react';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';
import { PhoneLanguage, PhoneNotifications, PhonePassword } from './PhoneAccount';
import { PhoneFaq, PhoneFriends } from './PhoneCommunity';
import { PhoneAbout, PhoneHelp, PhoneVerified } from './PhoneSupport';
import { PhoneAccessibility, PhoneTools } from './PhoneTools';

export const PHONE_PAGES: Partial<Record<string, ComponentType<{ panel: SettingsPanelState }>>> = {
  'password-security': PhonePassword,
  'notifications-pref': PhoneNotifications,
  'friends-social': PhoneFriends,
  faq: PhoneFaq,
  help: PhoneHelp,
  about: PhoneAbout,
  verified: PhoneVerified,
  tools: PhoneTools,
  language: PhoneLanguage,
  accessibility: PhoneAccessibility,
};
