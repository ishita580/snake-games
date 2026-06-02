import React, { useEffect, useState, useRef } from 'react';
import { Track } from '../types';
import { TRACKS } from '../data/tracks';
import { audioSynth } from '../lib/audioSynth';
import { Play, Pause, SkipForward, SkipBack, Volume2, Cpu, Music2, Disc } from 'lucide-react';

interface MusicPlayerProps {
  activeTrack: Track;
  isPlaying: boolean;
  onTrackChange: (track: Track) => void;
  onTogglePlay: (isPlaying: boolean) => void;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  activeTrack,
  isPlaying,
  onTrackChange,
  onTogglePlay,
}) => {
  const [volume, setVolume] = useState<number>(0.5);
  const [activeStep, setActiveStep] = useState<number>(0);
  
  // Visualizer height values for 8 equalizer bands
  const [bandHeights, setBandHeights] = useState<number[]>([15, 20, 10, 35, 15, 25, 45, 10]);
  const animationRef = useRef<number | null>(null);

  // Sync track with AudioSynth
  useEffect(() => {
    if (isPlaying) {
      audioSynth.start(activeTrack);
    } else {
      audioSynth.stop();
    }
  }, [activeTrack, isPlaying]);

  // Sync volume with AudioSynth
  useEffect(() => {
    audioSynth.setVolume(volume);
  }, [volume]);

  // Hook into the synth step sequencer callback to update visualizer
  useEffect(() => {
    audioSynth.onStepCallback = (step: number, peakVolume: number) => {
      setActiveStep(step);

      // Distort visualizer bands specifically to reflect the beat peak
      setBandHeights((prev) =>
        prev.map((h, i) => {
          // Generate a rhythmic burst
          const randomFactor = Math.random() * 25;
          const peakImpact = (i % 3 === 0 ? peakVolume * 45 : peakVolume * 30);
          return Math.min(100, Math.max(12, peakImpact + randomFactor));
        })
      );
    };

    return () => {
      audioSynth.onStepCallback = null;
    };
  }, []);

  // Equalizer visual decay clock: smooth visualizer bars back to idle state
  useEffect(() => {
    const decayBands = () => {
      setBandHeights((prev) =>
        prev.map((height) => {
          // Slowly decay the heights on every tick
          const nextHeight = height - 1.8;
          return Math.max(10, nextHeight); // Rest base height is 10%
        })
      );
      animationRef.current = requestAnimationFrame(decayBands);
    };

    animationRef.current = requestAnimationFrame(decayBands);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  const handleTogglePlay = () => {
    const nextPlayState = !isPlaying;
    onTogglePlay(nextPlayState);
  };

  const handleNextTrack = () => {
    const currentIndex = TRACKS.findIndex((t) => t.id === activeTrack.id);
    const nextIndex = (currentIndex + 1) % TRACKS.length;
    onTrackChange(TRACKS[nextIndex]);
  };

  const handlePrevTrack = () => {
    const currentIndex = TRACKS.findIndex((t) => t.id === activeTrack.id);
    const prevIndex = (currentIndex - 1 + TRACKS.length) % TRACKS.length;
    onTrackChange(TRACKS[prevIndex]);
  };

  const selectTrack = (track: Track) => {
    onTrackChange(track);
    onTogglePlay(true);
  };

  return (
    <div 
      className="flex flex-col gap-6 w-full max-w-sm"
      id="music-player-panel"
    >
      {/* 1. Deck Showcase Card */}
      <div 
        className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-5 shadow-xl relative overflow-hidden transition-all duration-300"
        style={{
          boxShadow: isPlaying 
            ? `0 15px 35px -20px ${activeTrack.accentColor}33` 
            : 'none',
          borderColor: isPlaying ? `${activeTrack.accentColor}50` : 'rgba(63, 63, 70, 0.4)'
        }}
        id="player-deck-card"
      >
        {/* Subtle top color gradient rail */}
        <div 
          className="absolute top-0 left-0 right-0 h-1 transition-all duration-500"
          style={{ backgroundColor: activeTrack.accentColor }}
        />

        {/* Track Title Headliner */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5">
              <span className="flex h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              <span className="text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
                {activeTrack.genre}
              </span>
            </div>
            <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              {activeTrack.title}
            </h3>
          </div>
          
          {/* Vinyl / Spinning Disc Icon */}
          <div className="relative flex items-center justify-center">
            <div 
              className={`p-2 rounded-full border border-zinc-800 bg-zinc-900 shadow-inner text-zinc-400 ${
                isPlaying ? 'animate-spin-slow' : ''
              }`}
              style={{ color: isPlaying ? activeTrack.accentColor : '' }}
            >
              <Disc className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Dynamic 8-Band Equalizer Soundwaves Display */}
        <div 
          className="bg-zinc-900/60 border border-zinc-800/50 rounded-xl p-4 mb-5 flex flex-col justify-end min-h-[90px]"
          id="audio-equalizer"
        >
          <div className="flex items-end justify-between gap-[3px] h-12 px-6">
            {bandHeights.map((height, idx) => (
              <div
                key={idx}
                className="w-full rounded-xs transition-all duration-75"
                style={{
                  height: `${height}%`,
                  backgroundColor: isPlaying ? activeTrack.accentColor : '#52525b',
                  boxShadow: isPlaying 
                    ? `0 0 10px ${activeTrack.accentColor}aa` 
                    : 'none',
                  opacity: 0.85 + (idx % 3) * 0.05
                }}
              />
            ))}
          </div>
          
          {/* Simple step indicator markers beneath equalizer */}
          <div className="flex justify-between items-center px-1 mt-3">
            <span className="text-[9px] font-mono text-zinc-500 tracking-wider">
              BPM: <span className="text-zinc-300 font-bold">{activeTrack.tempo}</span>
            </span>
            <div className="flex gap-[3px]">
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1 h-1 rounded-full transition-colors duration-100 ${
                    i === activeStep && isPlaying
                      ? 'scale-125'
                      : 'bg-zinc-800'
                  }`}
                  style={{
                    backgroundColor: i === activeStep && isPlaying ? activeTrack.accentColor : undefined
                  }}
                />
              ))}
            </div>
            <span className="text-[9px] font-mono text-zinc-500 tracking-wider">
              STEP: <span className="text-zinc-300 font-bold">{isPlaying ? activeStep + 1 : 0}</span>
            </span>
          </div>
        </div>

        {/* Audio controls block */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center justify-center gap-5">
            <button
              onClick={handlePrevTrack}
              className="p-2.5 rounded-full border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-zinc-300 active:scale-90 transition-transform cursor-pointer hover:text-white"
              title="Previous AI Synthesizer preset"
              id="prev-btn"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={handleTogglePlay}
              className="p-4 rounded-full text-black hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center justify-center shadow-lg"
              style={{
                backgroundColor: activeTrack.accentColor,
                boxShadow: isPlaying ? `0 0 15px ${activeTrack.accentColor}88` : `0 4px 12px ${activeTrack.accentColor}22`
              }}
              title={isPlaying ? "Pause soundtrack" : "Play synthesizer soundtrack"}
              id="play-pause-btn"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black translate-x-0.5" />
              )}
            </button>

            <button
              onClick={handleNextTrack}
              className="p-2.5 rounded-full border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-zinc-300 active:scale-90 transition-transform cursor-pointer hover:text-white"
              title="Next AI Synthesizer preset"
              id="next-btn"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          {/* Volume Control bar */}
          <div className="flex items-center gap-3 w-full px-2" id="volume-fader-block">
            <Volume2 className="w-4 h-4 text-zinc-500" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="flex-1 h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-200 focus:outline-none"
              style={{
                accentColor: activeTrack.accentColor
              }}
            />
            <span className="text-[10px] font-mono text-zinc-400 min-w-[24px] text-right">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* 2. Sound Presets Selection Drawer */}
      <div className="rounded-xl bg-zinc-950/80 border border-zinc-800/60 p-4" id="presets-panel">
        <div className="flex items-center gap-2 mb-3 px-1">
          <Cpu className="w-4 h-4 text-zinc-400" />
          <h4 className="text-xs font-mono font-bold text-zinc-300 tracking-wider uppercase">
            AI SYNTH SOUNDPACKS
          </h4>
        </div>

        <div className="flex flex-col gap-2">
          {TRACKS.map((track) => {
            const isSelected = track.id === activeTrack.id;
            return (
              <button
                key={track.id}
                onClick={() => selectTrack(track)}
                className={`w-full flex items-center justify-between p-3 rounded-lg border text-left transition-all relative overflow-hidden group ${
                  isSelected 
                    ? 'bg-zinc-900/90 border-zinc-700' 
                    : 'bg-zinc-900/30 border-zinc-900 hover:border-zinc-800'
                }`}
                style={{
                  boxShadow: isSelected ? `0 0 10px ${track.accentColor}11` : 'none'
                }}
              >
                {/* Active selection glowing bar on left edge */}
                {isSelected && (
                  <div 
                    className="absolute top-0 bottom-0 left-0 w-1"
                    style={{ backgroundColor: track.accentColor }}
                  />
                )}

                <div className="flex items-center gap-3 pl-1.5">
                  <div 
                    className="p-1.5 rounded bg-zinc-950 text-zinc-500 group-hover:text-zinc-300 transition-colors"
                    style={{ color: isSelected ? track.accentColor : undefined }}
                  >
                    <Music2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h5 className={`text-xs font-bold ${isSelected ? 'text-zinc-100' : 'text-zinc-400'}`}>
                      {track.title}
                    </h5>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {track.tempo} BPM • {track.genre}
                    </span>
                  </div>
                </div>

                <div className="flex items-center font-mono text-[9px] text-zinc-500">
                  {isSelected && isPlaying ? (
                    <span 
                      className="px-2 py-0.5 rounded bg-zinc-950 text-zinc-300 border font-semibold scale-90"
                      style={{ borderColor: `${track.accentColor}30`, color: track.accentColor }}
                    >
                      PLAYING
                    </span>
                  ) : (
                    <span className="text-[10px] group-hover:text-zinc-300 transition-colors px-1 text-center">
                      SELECT
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Preset AI Prompt Specifications Card */}
      <div className="rounded-xl border border-zinc-900 bg-zinc-950/40 p-4">
        <span className="text-[9px] font-mono text-zinc-500 tracking-widest block mb-1">
          [ SYNTH_SPEC_MODEL_ALPHA ]
        </span>
        <p className="text-[11px] leading-relaxed text-zinc-400 font-sans">
          {activeTrack.description}
        </p>
      </div>
    </div>
  );
};
