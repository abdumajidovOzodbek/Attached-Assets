import { BOARD_THEMES, BoardTheme } from '@/lib/themes';

interface ThemePickerProps {
  selectedThemeId: string;
  onSelectTheme: (id: string) => void;
}

export default function ThemePicker({ selectedThemeId, onSelectTheme }: ThemePickerProps) {
  return (
    <div className="flex gap-2 p-2 bg-secondary/50 rounded-lg backdrop-blur-md">
      {BOARD_THEMES.map(theme => (
        <button
          key={theme.id}
          onClick={() => onSelectTheme(theme.id)}
          title={theme.name}
          className={`w-8 h-8 rounded-full overflow-hidden flex flex-col border-2 transition-all hover:scale-110 ${selectedThemeId === theme.id ? 'border-primary shadow-[0_0_10px_rgba(234,179,8,0.5)]' : 'border-transparent'}`}
          data-testid={`theme-${theme.id}`}
        >
          <div className="w-full h-1/2" style={{ backgroundColor: theme.light }} />
          <div className="w-full h-1/2" style={{ backgroundColor: theme.dark }} />
        </button>
      ))}
    </div>
  );
}