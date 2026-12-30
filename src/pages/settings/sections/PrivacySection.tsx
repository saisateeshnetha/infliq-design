/**
 * @module pages/settings/sections/PrivacySection.tsx
 * Privacy policy.
 */

export function PrivacySection() {
  return (
    <div className="space-y-6">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Last updated: December 2026 · privacy@infliq.com
        </p>
      </div>
      {[
        {
          title: '1. Information We Collect',
          body: 'We collect information you provide directly—such as your display name, username, email address, profile photo, posts, messages, and event bookings—as well as basic device and diagnostic telemetry.',
        },
        {
          title: '2. How We Use Your Data',
          body: 'Your data is used to operate INFLIQ, personalize your feed and Global Pulse recommendations, deliver notifications, and keep the community safe.',
        },
        {
          title: '3. Location & Global Pulse',
          body: 'When you explore continents, countries, and cities on the Global Pulse globe, your selected locations are used to display nearby events without sharing your precise live GPS location publicly.',
        },
        {
          title: '4. Sharing & Security',
          body: 'We do not sell your personal information. Data is protected using industry-standard encryption in transit and at rest, and you can manage visibility in Account Settings.',
        },
        {
          title: '5. Your Rights & Controls',
          body: 'You can update your profile details, change notification preferences, or request account deletion at any time through Settings or by contacting privacy@infliq.com.',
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
