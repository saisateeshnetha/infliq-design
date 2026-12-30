/**
 * @module pages/settings/sections/AccessibilitySection.tsx
 * Text size, contrast and motion.
 */
import { SettingsHead, ToggleRow, NavRow } from '@/pages/settings/components/SettingsRows';
import type { SettingsPanelState } from '@/pages/settings/useSettingsPanelState';

const TEXT_SIZES: Record<string, string> = {
  small: 'Small',
  medium: 'Standard',
  large: 'Large',
  xlarge: 'Extra large',
};

export function AccessibilitySection({ panel }: { panel: SettingsPanelState }) {
  const {
    ctrl,
    showSaved,
    toggles,
    toggleSetting,
    isDark,
    onToggleTheme,
  } = panel;

  return (
    <div className="space-y-4">
      <SettingsHead
        title="Accessibility"
        text="Make INFLIQ more comfortable to see, hear and navigate."
        phoneTitle="A more comfortable experience"
        phoneText="Adjust how INFLIQ looks, sounds and moves to suit your needs."
      />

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
        value={ctrl.textSize === 'medium' ? 'Default' : TEXT_SIZES[ctrl.textSize]}
        subtitle={`${TEXT_SIZES[ctrl.textSize] ?? ctrl.textSize} · Click to cycle text size`}
        onClick={async () => {
          const order = Object.keys(TEXT_SIZES);
          const next = order[(order.indexOf(ctrl.textSize) + 1) % order.length];
          if (await ctrl.saveTextSize(next)) showSaved(`Text size set to ${TEXT_SIZES[next]}`);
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
