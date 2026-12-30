/**
 * @module pages/settings/sections/AccessibilitySection.tsx
 * Text size, contrast and motion.
 */
import { ToggleRow, NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function AccessibilitySection({ panel }: { panel: SettingsPanelState }) {
  const {
    textSize,
    setTextSize,
    showSaved,
    toggles,
    toggleSetting,
    isDark,
    onToggleTheme,
  } = panel;

  return (
    <div className="space-y-4">
      <div className="border-b border-[#ececf1] pb-4 dark:border-white/10">
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight text-black dark:text-white">
          Accessibility
        </h1>
        <p className="mt-1 text-[13px] text-[#737373] dark:text-slate-400">
          Make INFLIQ more comfortable to see, hear and navigate.
        </p>
      </div>

      <h2 className="pt-1 text-[16px] font-bold text-black dark:text-white">
        Display and reading
      </h2>
      {onToggleTheme && (
        <ToggleRow
          title="Dark mode"
          subtitle="Use a dark background across INFLIQ."
          checked={isDark}
          onChange={onToggleTheme}
        />
      )}
      <ToggleRow
        title="Increase contrast"
        subtitle="Use stronger contrast for text, controls and interface elements."
        checked={toggles.increaseContrast}
        onChange={() => toggleSetting('increaseContrast')}
      />
      <NavRow
        title="Text size"
        subtitle={`${textSize} · Click to cycle text size`}
        onClick={() => {
          const order: Array<'Small' | 'Standard' | 'Large'> = ['Small', 'Standard', 'Large'];
          const next = order[(order.indexOf(textSize) + 1) % order.length];
          setTextSize(next);
          if (typeof document !== 'undefined') {
            document.documentElement.style.fontSize =
              next === 'Small' ? '14px' : next === 'Large' ? '18px' : '16px';
          }
          showSaved(`Text size set to ${next}`);
        }}
      />

      <h2 className="pt-4 text-[16px] font-bold text-black dark:text-white">
        Motion and playback
      </h2>
      <ToggleRow
        title="Reduce motion"
        subtitle="Limit animations and transitions throughout the app."
        checked={toggles.reduceMotion}
        onChange={() => toggleSetting('reduceMotion')}
      />
      <ToggleRow
        title="Autoplay videos"
        subtitle="Automatically play videos as you scroll."
        checked={toggles.autoplayVideos}
        onChange={() => toggleSetting('autoplayVideos')}
      />

      <h2 className="pt-4 text-[16px] font-bold text-black dark:text-white">
        Captions and descriptions
      </h2>
      <ToggleRow
        title="Show captions"
        subtitle="Display available captions when watching videos."
        checked={toggles.showCaptions}
        onChange={() => toggleSetting('showCaptions')}
      />
      <ToggleRow
        title="Image descriptions"
        subtitle="Read available image descriptions with assistive technology."
        checked={toggles.imageDescriptions}
        onChange={() => toggleSetting('imageDescriptions')}
      />
    </div>
  );
}
