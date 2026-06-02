import React, { useState, useEffect } from 'react';
import { TRACKS } from './data/tracks';
import { Track, GameStatus } from './types';
import { SnakeGame } from './components/SnakeGame';
import { audioSynth } from './lib/audioSynth';
import { 
  Play, 
  Pause, 
  SkipForward, 
  SkipBack, 
  Volume2, 
  Cpu, 
  Music, 
  Disc, 
  Info, 
  Gamepad2, 
  Trophy, 
  Share2, 
  Check,
  HelpCircle
} from 'lucide-react';

export default function App() {
  const [activeTrack, setActiveTrack] = useState<Track>(TRACKS[0]);
  const [isPlayingMusic, setIsPlayingMusic] = useState<boolean>(false);
  const [activeScore, setActiveScore] = useState<number>(0);
  const [activeGameStatus, setActiveGameStatus] = useState<GameStatus>('IDLE');
  
  // Highscore state
  const [appHighScore, setAppHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('snake_highscore') || '0', 10);
    } catch {
      return 0;
    }
  });

  // Real-time Session elapsed timer
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  };

  // Sync Audio Synthesizer Master State in App
  const [volume, setVolume] = useState<number>(0.5);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [bandHeights, setBandHeights] = useState<number[]>([15, 20, 10, 35, 15, 25, 45, 10]);

  // Sync volume node
  useEffect(() => {
    audioSynth.setVolume(volume);
  }, [volume]);

  // Start / stop synth engine based on music play state and active track
  useEffect(() => {
    if (isPlayingMusic) {
      audioSynth.start(activeTrack);
    } else {
      audioSynth.stop();
    }
  }, [activeTrack, isPlayingMusic]);

  // Handle procedural synthesizer tick callback
  useEffect(() => {
    audioSynth.onStepCallback = (step: number, peakVolume: number) => {
      setActiveStep(step);
      // Rhythmic equalizer burst matching active audio note trigger amplitude
      setBandHeights((prev) =>
        prev.map((h, i) => {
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

  // Soft visualizer decay loop to smoothly return bands back to rest (10%)
  useEffect(() => {
    let animId: number;
    const decayBands = () => {
      setBandHeights((prev) =>
        prev.map((height) => {
          const nextHeight = height - 1.8;
          return Math.max(10, nextHeight);
        })
      );
      animId = requestAnimationFrame(decayBands);
    };
    animId = requestAnimationFrame(decayBands);
    return () => {
      cancelAnimationFrame(animId);
    };
  }, []);

  // Copy score & Share capability
  const [shareText, setShareText] = useState<string>('Share Score');
  const [showCopiedBadge, setShowCopiedBadge] = useState<boolean>(false);

  const handleShare = () => {
    const text = `🎮 Arcade Neon Synth Snake!\n🏆 High Score: ${appHighScore} pts\n⚡ Current Run Score: ${activeScore} pts\n🎵 Vibing to procedural analog synth "${activeTrack.title}" (${activeTrack.genre}).\n🔊 Play here!`;
    try {
      navigator.clipboard.writeText(text);
      setShowCopiedBadge(true);
      setShareText('Score Copied!');
      setTimeout(() => {
        setShowCopiedBadge(false);
        setShareText('Share Score');
      }, 2300);
    } catch (e) {
      // browser clip trigger safety fallback
    }
  };

  // Nav actions
  const handleNextTrack = () => {
    const currentIndex = TRACKS.findIndex((t) => t.id === activeTrack.id);
    const nextIndex = (currentIndex + 1) % TRACKS.length;
    setActiveTrack(TRACKS[nextIndex]);
    setIsPlayingMusic(true);
  };

  const handlePrevTrack = () => {
    const currentIndex = TRACKS.findIndex((t) => t.id === activeTrack.id);
    const prevIndex = (currentIndex - 1 + TRACKS.length) % TRACKS.length;
    setActiveTrack(TRACKS[prevIndex]);
    setIsPlayingMusic(true);
  };

  const selectTrack = (track: Track) => {
    setActiveTrack(track);
    setIsPlayingMusic(true);
  };

  const handleHighScoreChange = (score: number) => {
    setAppHighScore(score);
  };

  const handleScoreChange = (score: number) => {
    setActiveScore(score);
  };

  const handleGameStatusChange = (status: GameStatus) => {
    setActiveGameStatus(status);
  };

  const dynamicGlowTheme = `0 0 50px -15px ${activeTrack.accentColor}25`;

  return (
    <div 
      className="min-h-screen bg-[#000000] text-[#00f0ff] font-sans flex flex-col justify-between overflow-y-auto select-none crt-screen scanline-animation animate-static-flicker"
      id="app-root-container"
    >
      {/* 1. Header Navigation Bar (matches Retro-Futuristic cyber design) */}
      <header className="h-20 flex items-center justify-between px-8 border-b-2 border-[#ff007f] bg-[#030305] shrink-0 z-10 relative">
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#00f0ff] via-[#ff007f] to-[#00f0ff]" />
        
        <div className="flex items-center gap-4">
          <div 
            className="w-10 h-10 border-2 border-[#00f0ff] bg-black shadow-[0_0_15px_#00f0ff] transition-all duration-500 flex items-center justify-center text-white font-bold text-base animate-pulse"
          >
            ▲
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-widest text-[#ff007f] font-sans animate-cyber-glitch">
              CORE_SYS::<span className="text-[#00f0ff]">SYNAPSER.v1</span>
            </h1>
            <p className="text-[9px] font-mono text-[#00f0ff]/70 tracking-widest leading-none mt-1">
              [ GRID MATRIX INTEGRITY: 100% ]
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex flex-col items-end border-l-2 border-[#ff007f]/40 pl-4 font-mono">
            <span className="text-[10px] uppercase tracking-widest text-[#ff007f] font-bold">
              // SYS_UPTIME_TICK
            </span>
            <span className="text-sm text-[#00f0ff] font-black font-digital tracking-widest">
              {formatTime(elapsedTime)}
            </span>
          </div>
          
          <div className="flex items-center gap-3 bg-black/80 px-4 py-2 border-2 border-[#00f0ff] shadow-[0_0_10px_#00f0ff]">
            <div className="w-4 h-4 bg-[#ff007f] animate-ping rounded-full shrink-0" />
            <div className="flex flex-col leading-none font-mono">
              <span className="text-[9px] text-[#ff007f] font-bold tracking-wider">// PEAK_MAX</span>
              <span className="text-xs font-digital font-bold text-[#00f0ff] tracking-widest">{appHighScore}</span>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Main Space Container */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-[calc(100vh-12rem)] bg-[#010103]">
        
        {/* Left Sidebar: Soundpack Preset Selection Library */}
        <aside className="w-full lg:w-80 border-b-2 lg:border-b-0 lg:border-r-2 border-[#ff007f]/40 bg-[#020204] p-6 flex flex-col gap-6 shrink-0 lg:overflow-y-auto relative">
          <div className="absolute top-0 right-0 bottom-0 w-[1px] bg-gradient-to-b from-[#00f0ff] via-transparent to-[#ff007f]" />
          
          <div>
            <div className="flex items-center gap-2 mb-4 border-b border-[#00f0ff]/30 pb-2">
              <Cpu className="w-4 h-4 text-[#00f0ff]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.25em] font-sans text-[#ff007f] animate-pulse">
                [WAVEFORM_RACK_0x0]
              </h2>
            </div>
            
            <div className="space-y-2">
              {TRACKS.map((track) => {
                const isSelected = track.id === activeTrack.id;
                return (
                  <button
                    key={track.id}
                    onClick={() => selectTrack(track)}
                    className={`w-full flex flex-col p-3 rounded-none border-2 text-left transition-all relative overflow-hidden group ${
                      isSelected 
                        ? 'bg-black border-[#00f0ff] shadow-[0_0_15px_#00f0ff33]' 
                        : 'bg-black/40 border-transparent hover:border-[#ff007f] text-zinc-500 hover:text-[#ff007f]'
                    }`}
                  >
                    {/* Glowing active left accent indicator */}
                    {isSelected && (
                      <div 
                        className="absolute top-0 bottom-0 left-0 w-1 shadow-lg transition-all"
                        style={{ 
                          backgroundColor: '#ff007f',
                          boxShadow: '0 0 10px #ff007f' 
                        }}
                      />
                    )}

                    <div className="flex items-center justify-between min-w-0 w-full mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <div 
                          className="w-1.5 h-1.5 rounded-none transition-colors duration-300 shrink-0" 
                          style={{ 
                            backgroundColor: isSelected ? '#39ff14' : '#ff007f',
                            boxShadow: isSelected ? '0 0 8px #39ff14' : 'none'
                          }}
                        />
                        <p className={`text-xs font-mono tracking-wider truncate uppercase ${isSelected ? 'text-white' : 'text-zinc-500 group-hover:text-[#ff007f]'}`}>
                          {track.title}
                        </p>
                      </div>
                      <span className="text-[9px] font-mono text-[#00f0ff]/60 shrink-0">
                        (S_v{(parseInt(track.id)*1.4).toFixed(1)})
                      </span>
                    </div>

                    <div className="flex justify-between items-center w-full mt-1 border-t border-[#00f0ff]/10 pt-1">
                      <p className="text-[10px] text-[#ff007f] font-mono truncate">
                        {track.genre}
                      </p>
                      <p className="text-[10px] text-[#00f0ff] font-mono shrink-0">
                        {track.tempo}Hz
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prompt card detailing synthesizer spec */}
          <div className="border-2 border-[#ff007f]/50 bg-black/90 p-4 leading-normal font-mono text-[11px] text-[#00f0ff]/90 relative">
            <span className="text-[9px] font-sans text-[#ff007f] uppercase tracking-widest block mb-2 font-bold animate-pulse">
              // LINE_SIGNAL_PROMPT_DECODER //
            </span>
            "{activeTrack.description}"
          </div>

          <div className="mt-auto p-4 border-2 border-dashed border-[#00f0ff]/40 bg-black">
            <div className="flex items-center gap-1.5 text-[#ff007f] text-[10px] uppercase tracking-widest font-sans font-black mb-2 animate-cyber-glitch">
              ▲ COGNITIVE_ACCELERATOR
            </div>
            <p className="text-xs font-mono text-zinc-400 leading-normal">
              Grid frequency scales directly with tempo parameters. Calibrate selection index to synchronize auditory-motor feedback response.
            </p>
          </div>
        </aside>

        {/* Center Canvas Stage Game Grid (With beautiful responsive overlay gradients) */}
        <section 
          className="flex-1 relative flex flex-col items-center justify-start py-8 px-4 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] transition-all duration-1000 lg:overflow-y-auto"
          style={{
            backgroundImage: `radial-gradient(circle at center, rgba(255, 0, 127, 0.05) 0%, transparent 70%)`
          }}
          id="center-grid-gameplay"
        >
          {/* Game Stats Float - floating glass headers matching requested design */}
          <div 
            className="flex gap-4 md:gap-8 bg-black/90 px-6 py-4 border-2 border-[#00f0ff] shadow-[0_0_25px_rgba(0,240,255,0.25)] mb-6 items-center select-none relative overflow-hidden group w-full max-w-md"
            id="stats-floating-hud"
          >
            {/* Cyber HUD accents */}
            <div className="absolute top-0 left-0 w-4 h-[3px] bg-[#ff007f]" />
            <div className="absolute top-0 left-0 w-[3px] h-4 bg-[#ff007f]" />
            <div className="absolute bottom-0 right-0 w-4 h-[3px] bg-[#00f0ff]" />
            <div className="absolute bottom-0 right-0 w-[3px] h-4 bg-[#00f0ff]" />

            <div className="text-center flex-1">
              <p className="text-[9px] text-[#ff007f] uppercase tracking-widest font-mono mb-1">// SCORE_REG</p>
              <p 
                className="text-2xl md:text-3xl font-black font-digital text-[#00f0ff] tracking-widest animate-cyber-glitch"
                style={{
                  textShadow: '0 0 8px #00f0ff'
                }}
              >
                {activeScore.toString().padStart(3, '0')}
              </p>
            </div>
            
            <div className="w-[2px] h-8 bg-[#ff007f]/40" />
            
            <div className="text-center flex-1">
              <p className="text-[9px] text-[#ff007f] uppercase tracking-widest font-mono mb-1">// HIGH_REG</p>
              <p 
                className="text-2xl md:text-3xl font-black font-digital text-[#ff007f] tracking-widest animate-cyber-glitch" 
                style={{ 
                  textShadow: '0 0 8px #ff007f' 
                }}
              >
                {appHighScore.toString().padStart(3, '0')}
              </p>
            </div>
            
            <div className="w-[2px] h-8 bg-[#ff007f]/40" />
            
            <div className="text-center flex-1">
              <p className="text-[9px] text-[#ff007f] uppercase tracking-widest font-mono mb-1">// FREQ_HZ</p>
              <p 
                className="text-2xl md:text-3xl font-black font-digital text-[#00f0ff] tracking-widest"
                style={{
                  textShadow: '0 0 8px #00f0ff80'
                }}
              >
                {activeTrack.tempo}
              </p>
            </div>
          </div>

          {/* Snake Arcade viewport boundary */}
          <div className="p-1.5 border-2 border-[#ff007f] bg-[#000000] shadow-[0_0_30px_#ff007f44] relative w-full max-w-sm">
            <SnakeGame 
              activeTrack={activeTrack}
              isPlayingMusic={isPlayingMusic}
              onHighScoreChange={handleHighScoreChange}
              onScoreChange={handleScoreChange}
              onGameStatusChange={handleGameStatusChange}
            />
          </div>
        </section>

        {/* Right Sidebar: Equalizer & Custom Specs Panel */}
        <aside className="w-full lg:w-80 border-t-2 lg:border-t-0 lg:border-l-2 border-[#00f0ff]/40 bg-[#020204] p-6 flex flex-col shrink-0 lg:overflow-y-auto relative">
          <div className="absolute top-0 left-0 bottom-0 w-[1px] bg-gradient-to-b from-[#ff007f] via-transparent to-[#00f0ff]" />
          
          {/* Music Visualizer Frame */}
          <div className="w-full border-2 border-[#ff007f] bg-black flex flex-col justify-between p-5 overflow-hidden mb-6 relative shadow-[0_0_15px_#ff007f22]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#ff007f]/20">
              <span className="text-[10px] font-mono tracking-widest text-[#00f0ff] font-bold">
                // HARMONICS_MATRIX_SPECT
              </span>
              <span className="h-2 w-2 rounded-none bg-[#ff007f] animate-ping" />
            </div>

            {/* Dynamic Equalizer decay grid bars inside the preview window */}
            <div className="flex items-end gap-1.5 h-28 px-1 justify-center">
              {bandHeights.map((h, idx) => (
                <div
                  key={idx}
                  className="w-full rounded-none transition-all duration-75 relative"
                  style={{
                    height: `${h}%`,
                    backgroundColor: isPlayingMusic ? '#ff007f' : '#333333',
                    boxShadow: isPlayingMusic ? '0 0 10px #ff007f' : 'none',
                    opacity: 0.8 + (idx % 3) * 0.1
                  }}
                />
              ))}
            </div>

            <div className="flex justify-between items-center mt-4 text-[9px] font-mono text-[#00f0ff] border-t border-[#00f0ff]/20 pt-3">
              <span>VOX_COEFFICIENTS: x{activeTrack.notesPattern.filter(n => n > 0).length}</span>
              <span>SYNTH_CORE_V1.9</span>
            </div>
          </div>

          {/* Preset Details metadata labels block */}
          <div className="mb-6 border-b-2 border-dashed border-[#00f0ff]/20 pb-4">
            <span className="text-[9px] font-sans text-[#ff007f] tracking-widest block mb-1 font-bold">
              // ACTIVE WAVEFORM PACK
            </span>
            <h3 className="text-lg font-bold text-white tracking-widest font-sans animate-cyber-glitch">
              {activeTrack.title}
            </h3>
            <p className="text-xs font-mono text-[#00f0ff] mt-0.5 uppercase">
              GRID ALGORITHM: {activeTrack.genre}
            </p>
          </div>

          <div className="space-y-4 border-t border-zinc-900 pt-4 font-mono text-xs text-zinc-400 font-mono">
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 uppercase">// CALIBRATION_HZ</span>
              <span className="text-[#00f0ff] font-bold">
                {activeTrack.tempo} Hz
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 uppercase">// SIGNAL_PROFILE</span>
              <span className="text-[#ff007f] font-bold">
                {activeTrack.id === '3' ? 'Square-Wave Retro' : (activeTrack.id === '2' ? 'Sawtooth Resonant' : 'Triangle Soft-Pad')}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-zinc-500 uppercase">// GRID_STEPS</span>
              <span className="text-[#00f0ff]">
                16-bit sequence looping
              </span>
            </div>
          </div>

          {/* Working Copy Dashboard Share Score Button */}
          <div className="mt-8">
            <button 
              onClick={handleShare}
              className="w-full py-3.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded-xl text-white font-semibold text-xs tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
              id="share-btn-action"
            >
              {showCopiedBadge ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Share2 className="w-4 h-4 text-zinc-400" />
              )}
              {shareText}
            </button>
          </div>
        </aside>

      </main>

      {/* 3. Bottom Player Controls Bar (matches Elegant Dark footer height and details) */}
      <footer className="h-24 bg-[#030305] border-t-2 border-[#ff007f] px-8 flex items-center justify-between shrink-0 z-10 gap-4 relative">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#ff007f] via-[#00f0ff] to-[#ff007f]" />
        
        {/* Track info card left */}
        <div className="flex items-center gap-4 w-72 shrink-0 overflow-hidden font-mono">
          <div 
            className="w-12 h-12 rounded-none border-2 flex items-center justify-center relative overflow-hidden transition-all duration-500 bg-black"
            style={{
              borderColor: '#00f0ff',
              boxShadow: isPlayingMusic ? '0 0 10px #00f0ff' : 'none'
            }}
          >
            <Disc className={`w-6 h-6 text-[#ff007f] ${isPlayingMusic ? 'animate-spin-slow' : ''}`} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white uppercase tracking-wider truncate">{activeTrack.title}</p>
            <p className="text-[10px] text-[#ff007f] truncate uppercase">{activeTrack.genre}</p>
          </div>
        </div>

        {/* Center play controls and linear sequence tick line */}
        <div className="flex flex-col items-center gap-2 flex-1 max-w-xl shrink-0">
          <div className="flex items-center gap-6">
            <button 
              onClick={handlePrevTrack}
              className="text-[#00f0ff] hover:text-[#ff007f] transition-all cursor-pointer active:scale-90"
              title="Previous analog soundpack"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button 
              onClick={() => setIsPlayingMusic(!isPlayingMusic)}
              className="w-12 h-12 rounded-none border-2 border-[#00f0ff] bg-black text-[#00f0ff] hover:border-[#ff007f] hover:text-[#ff007f] hover:shadow-[0_0_15px_#ff007f] flex items-center justify-center active:scale-95 transition-all cursor-pointer shadow-[0_0_10px_#00f0ff]"
              title={isPlayingMusic ? "Stop music" : "Play procedural soundtrack"}
            >
              {isPlayingMusic ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current translate-x-0.5" />
              )}
            </button>
            <button 
              onClick={handleNextTrack}
              className="text-[#00f0ff] hover:text-[#ff007f] transition-all cursor-pointer active:scale-90"
              title="Next analog soundpack"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>

          {/* 16 step micro-indicator bar resembling a visual equalizer step loop */}
          <div className="w-full flex items-center gap-4 font-mono">
            <span className="text-[10px] text-[#00f0ff] w-8">CH_{(activeStep + 1).toString().padStart(2, '0')}</span>
            <div className="flex-1 h-3 bg-black rounded-none flex gap-[2px] items-center px-1 border border-[#ff007f]/40 relative">
              {Array.from({ length: 16 }).map((_, i) => (
                <div 
                  key={i}
                  className="flex-1 h-1 rounded-none transition-all duration-100"
                  style={{
                    backgroundColor: i === activeStep && isPlayingMusic ? '#ff007f' : '#111111',
                    boxShadow: i === activeStep && isPlayingMusic ? '0 0 5px #ff007f' : 'none'
                  }}
                />
              ))}
            </div>
            <span className="text-[10px] text-[#ff007f] w-8">STEP</span>
          </div>
        </div>

        {/* Right stereo speaker master volume fader */}
        <div className="flex items-center justify-end gap-3 w-72 shrink-0 font-mono">
          <button 
            onClick={() => setVolume((v) => (v === 0 ? 0.5 : 0))}
            className="text-[#00f0ff] hover:text-[#ff007f] transition-colors cursor-pointer"
            title="Toggle Mute"
          >
            <Volume2 className="w-4 h-4 animate-pulse" />
          </button>
          <div className="w-24 h-2 bg-black border border-[#00f0ff] relative overflow-hidden flex items-center shadow-inner">
            <input 
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div 
              className="h-full transition-all duration-150"
              style={{
                width: `${volume * 100}%`,
                backgroundColor: '#ff007f',
                boxShadow: '0 0 8px #ff007f'
              }}
            />
          </div>
          <span className="text-[10px] text-[#00f0ff] w-10 text-right">
            {Math.round(volume * 100)}%
          </span>
        </div>
      </footer>
    </div>
  );
}
