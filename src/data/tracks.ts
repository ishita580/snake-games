import { Track } from '../types';

export const TRACKS: Track[] = [
  {
    id: '1',
    title: 'Cyberpunk Sunset',
    genre: 'Synthwave / Warm Pad',
    tempo: 112,
    description: 'Procedural retro-future synthwave loop featuring deep analog bass pads, resonant filter sweeps, and warm neon rays. Simulated AI preset v0.7.',
    color: 'pink',
    accentColor: '#ec4899', // tailwind pink-500
    // 16-step patterns (values map to pentatonic indices, 0 is rest, >0 triggers play)
    notesPattern: [3, 0, 5, 4, 0, 3, 5, 6, 0, 4, 3, 0, 5, 4, 7, 0],
    bassPattern: [0, 0, 2, 2, 3, 3, 1, 1, 0, 0, 2, 2, 3, 3, 4, 4]
  },
  {
    id: '2',
    title: 'Neon Grid Runner',
    genre: 'Cyber Techno / Driving',
    tempo: 126,
    description: 'Driving high-voltage sequencer loops with resonant arpeggios that bounce down a cybernetic neon grid. Simulated AI preset v1.2.',
    color: 'cyan',
    accentColor: '#06b6d4', // tailwind cyan-500
    // 16-step patterns
    notesPattern: [5, 3, 6, 4, 5, 3, 7, 0, 5, 3, 6, 4, 8, 7, 6, 5],
    bassPattern: [0, 1, 2, 0, 3, 2, 1, 0, 0, 1, 2, 0, 4, 3, 2, 1]
  },
  {
    id: '3',
    title: 'Chiptune Snake',
    genre: '8-Bit Retro Chiptune',
    tempo: 140,
    description: 'High-speed digital square-wave chirps and pulse-width modulators custom engineered for grid-bound arcade runners. Simulated AI vintage-chiptune preset.',
    color: 'emerald',
    accentColor: '#10b981', // tailwind emerald-500
    // 16-step patterns
    notesPattern: [1, 2, 3, 1, 2, 3, 4, 5, 3, 4, 5, 6, 7, 6, 5, 4],
    bassPattern: [0, 0, 3, 0, 1, 1, 4, 1, 2, 2, 5, 2, 0, 1, 2, 3]
  }
];
