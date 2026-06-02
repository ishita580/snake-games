export interface Position {
  x: number;
  y: number;
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface Track {
  id: string;
  title: string;
  genre: string;
  tempo: number;
  description: string;
  color: string; // Tailwind color name like 'cyan', 'pink', 'emerald'
  accentColor: string; // Hex or tailwind scale for direct styles, e.g., '#06b6d4'
  notesPattern: number[]; // MIDI or scale note offsets
  bassPattern: number[];
}

export interface PlayerState {
  currentTrackId: string;
  isPlaying: boolean;
  volume: number;
}
