/**
 * @module pages/settings/sections/AccessibilitySection.tsx
 * Text size, contrast and motion.
 */
import { GROUP_TITLE, NavRow, SettingsHead, ToggleRow } from '@/pages/settings/components/SettingsRows';
import { TEXT_SIZES } from '@/pages/settings/settingsContent';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

export function AccessibilitySection({ panel }: { panel: SettingsPanelState }) {
  const { ctrl, showSaved, toggles, toggleSetting } = panel;
  const row = (key: string, title: string, subtitle: string) => (
    <ToggleRow title={title} subtitle={subtitle} checked={Boolean(toggles[key])} onChange={() => toggleSetting(key)} />
  );

  return (
    <div className="[--row:96px] [--nav-top:13px] [--nav-bottom:12px]">
      <SettingsHead title="Accessibility" text="Make INFLIQ more comfortable to see, hear and navigate." />
      <h2 className={`mt-[31px] mb-1.5 ${GROUP_TITLE}`}>Display and reading</h2>
      {row('increaseContrast', 'Increase contrast', 'Use stronger contrast for text, controls and interface elements.')}
      <NavRow
        title="Text size"
        subtitle={TEXT_SIZES[ctrl.textSize] ?? ctrl.textSize}
        onClick={async () => {
          const order = Object.keys(TEXT_SIZES);
          const next = order[(order.indexOf(ctrl.textSize) + 1) % order.length];
          if (await ctrl.saveTextSize(next)) showSaved(`Text size set to ${TEXT_SIZES[next]}`);
        }}
      />
      <h2 className={`mt-[31px] ${GROUP_TITLE}`}>Motion and playback</h2>
      {row('reduceMotion', 'Reduce motion', 'Limit animations and transitions throughout the app.')}
      {row('autoplayVideos', 'Autoplay videos', 'Automatically play videos as you scroll.')}
      <h2 className={`mt-[29px] ${GROUP_TITLE}`}>Captions and descriptions</h2>
      {row('showCaptions', 'Show captions', 'Display available captions when watching videos.')}
      {row('imageDescriptions', 'Image descriptions', 'Read available image descriptions with assistive technology.')}
    </div>
  );
}
