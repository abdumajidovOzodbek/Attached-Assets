export interface BoardTheme {
  id: string;
  name: string;
  light: string;
  dark: string;
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'classic',   name: 'Classic',   light: '#F0D9B5', dark: '#B58863' },
  { id: 'forest',    name: 'Forest',    light: '#FFFFDD', dark: '#86A666' },
  { id: 'ocean',     name: 'Ocean',     light: '#DEE3E6', dark: '#788A95' },
  { id: 'midnight',  name: 'Midnight',  light: '#C9CDD4', dark: '#4B6373' },
  { id: 'walnut',    name: 'Walnut',    light: '#E8CDA0', dark: '#7B4A29' },
];

export const DEFAULT_THEME_ID = 'classic';
