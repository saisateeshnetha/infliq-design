/**
 * @module components/common/CountryCode.tsx
 * The +91 shown before a mobile number typed without a country code.
 */
import { toE164 } from '@/utils/phone';

interface CountryCodeProps {
  value: string;
  /** The field takes only phone numbers, so show the code before anything is typed. */
  phoneOnly?: boolean;
}

export function CountryCode({ value, phoneOnly = false }: CountryCodeProps) {
  const text = value.trim();
  if (text.startsWith('+') || /^91\d{10}$/.test(text.replace(/\D/g, ''))) return null;
  if (!phoneOnly && !toE164(text)) return null;
  return <span className="shrink-0 text-sm font-medium text-slate-500 dark:text-slate-400">+91</span>;
}
