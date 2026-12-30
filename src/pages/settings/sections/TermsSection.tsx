/**
 * @module pages/settings/sections/TermsSection.tsx
 * Terms of service.
 */

export function TermsSection() {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Terms &amp; Conditions
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Last updated: December 2026 · INFLIQ Legal
        </p>
      </div>
      {[
        {
          title: '1. Acceptance of Terms',
          body: 'By creating an account or using INFLIQ, you agree to be bound by these Terms and Conditions and our Community Guidelines. If you do not agree, please discontinue use of the platform.',
        },
        {
          title: '2. Eligibility & Accounts',
          body: 'You must be at least 13 years old (or the minimum legal age in your jurisdiction) to use INFLIQ. You are responsible for keeping your account credentials secure and for all activity under your account.',
        },
        {
          title: '3. User Content & Licensing',
          body: 'You retain ownership of the posts, stories, shorts, and events you share on INFLIQ. By publishing content, you grant INFLIQ a non-exclusive, worldwide license to host, display, and distribute it within the service.',
        },
        {
          title: '4. Event Bookings & Conduct',
          body: 'Event listings and bookings made through Global Pulse are subject to organizer availability and venue policies. Harassment, impersonation, spam, or unauthorized scraping are strictly prohibited.',
        },
        {
          title: '5. Termination & Updates',
          body: 'We may suspend or terminate accounts that violate these terms. We may update these Terms from time to time and will notify you of material changes.',
        },
      ].map((sec) => (
        <div key={sec.title} className="space-y-1.5 border-b border-[#f0f0f5] pb-4 dark:border-white/10">
          <h2 className="text-[15px] font-semibold text-black dark:text-white">{sec.title}</h2>
          <p className="text-[13.5px] leading-relaxed text-[#555555] dark:text-slate-300">{sec.body}</p>
        </div>
      ))}
    </div>
  );
}
