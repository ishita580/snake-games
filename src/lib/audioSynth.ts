// Web Audio API Procedural Synthesizer for Retro Neon Soundtrack
import { Track } from '../types';

class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private schedulerTimer: any = null;
  
  // Sequencer state
  private isPlaying: boolean = false;
  private bpm: number = 120;
  private currentStep: number = 0;
  private nextNoteTime: number = 0.0;
  private lookahead: number = 25.0; // ms
  private scheduleAheadTime: number = 0.1; // seconds
  private lastScheduledStep: number = -1;

  // Track data
  private activeTrack: Track | null = null;
  
  // Callback for UI elements to sync visualisers to beats
  public onStepCallback: ((step: number, peakVolume: number) => void) | null = null;

  constructor() {
    // Lazy initialize to bypass autoplay restrictions until user interaction
  }

  private init() {
    if (this.ctx) return;
    
    // Support standard/older Web Audio implementations
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      console.warn('Web Audio API not supported in this browser');
      return;
    }
    
    this.ctx = new AudioContextClass();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.4; // Default volume (0.4 / 1.0)
    this.masterGain.connect(this.ctx.destination);
  }

  public setVolume(volume: number) {
    this.init();
    if (this.masterGain && this.ctx) {
      // Smooth volume transition to prevent clicks
      this.masterGain.gain.setValueAtTime(volume * 0.5, this.ctx.currentTime);
    }
  }

  public start(track: Track) {
    this.init();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.stop(); // Stop any currently running sequencers

    this.activeTrack = track;
    this.bpm = track.tempo;
    this.isPlaying = true;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.lastScheduledStep = -1;

    this.schedulerLoop();
  }

  public stop() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearTimeout(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private schedulerLoop = () => {
    if (!this.isPlaying || !this.ctx) return;

    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadTime) {
      this.scheduleNote(this.currentStep, this.nextNoteTime);
      this.advanceStep();
    }
    
    this.schedulerTimer = setTimeout(this.schedulerLoop, this.lookahead);
  };

  private advanceStep() {
    if (!this.activeTrack) return;
    
    // Basic 16-step grid
    const secondsPerBeat = 60.0 / this.bpm;
    // 1 step is a sixteenth note (quarter of a beat)
    const stepDuration = secondsPerBeat / 4; 
    
    this.nextNoteTime += stepDuration;
    this.currentStep = (this.currentStep + 1) % 16;
  }

  // Pentatonic scales/notes for musical synth generation
  // Cyberpunk sunset (C minor pentatonic): C3=130Hz, Eb3=155Hz, F3=174Hz, G3=196Hz, Bb3=233Hz, C4=261Hz
  // Neon Grid Runner (F minor pentatonic): F2=87Hz, Ab2=103Hz, Bb2=116Hz, C3=130Hz, Eb3=155Hz, F3=174Hz
  // Chiptune Snake (A minor pentatonic): A3=220Hz, C4=261Hz, D4=293Hz, E4=329Hz, G4=392Hz, A4=440Hz
  private getFrequencyForStep(step: number, role: 'bass' | 'lead'): number {
    if (!this.activeTrack) return 100;

    const isChiptune = this.activeTrack.id === '3';
    const isRunner = this.activeTrack.id === '2';

    // Scales
    const cMinor = [130.81, 146.83, 164.81, 196.00, 220.00, 261.63, 293.66, 329.63, 392.00]; // Sound signature
    const aMinorPent = [110.00, 146.83, 164.81, 220.00, 261.63, 293.66, 329.63, 440.00, 523.25];
    const synthWaveScale = [65.41, 73.42, 82.41, 98.00, 110.00, 130.81, 146.83, 164.81, 196.00];

    const currentScale = isChiptune ? aMinorPent : (isRunner ? synthWaveScale : cMinor);

    if (role === 'bass') {
      const bassPattern = this.activeTrack.bassPattern;
      const noteIndex = bassPattern[step % bassPattern.length];
      // Bass is typically Lower octave
      const hz = currentScale[noteIndex % currentScale.length];
      return isChiptune ? hz * 1.5 : (isRunner ? hz * 1.0 : hz * 1.2);
    } else {
      const notesPattern = this.activeTrack.notesPattern;
      const noteIndex = notesPattern[step % notesPattern.length];
      // Lead is typically 2 octaves higher
      const hz = currentScale[noteIndex % currentScale.length] * (isChiptune ? 4.0 : (isRunner ? 3.0 : 2.5));
      return hz;
    }
  }

  private scheduleNote(step: number, time: number) {
    if (!this.ctx || !this.masterGain || !this.activeTrack) return;

    const trackId = this.activeTrack.id;
    let peakVolumeEnv = 0.1;

    // Trigger UI Callback to create synchronized visualization animations
    if (this.lastScheduledStep !== step) {
      this.lastScheduledStep = step;
      
      // Calculate responsive volume visualization peak
      let visualBeatPeak = 0.2;
      const isLeadStep = this.activeTrack.notesPattern[step % 16] > 0;
      const isBassStep = step % 2 === 0;

      if (isLeadStep) visualBeatPeak += 0.5;
      if (isBassStep) visualBeatPeak += 0.3;
      
      if (this.onStepCallback) {
        // Run safely inside try/catch so exceptions don't break scheduling
        try {
          // Push callback slightly after time execution so it syncs with speaker
          const delayMs = Math.max(0, (time - this.ctx.currentTime) * 1000);
          setTimeout(() => {
            if (this.isPlaying && this.onStepCallback) {
              this.onStepCallback(step, visualBeatPeak);
            }
          }, delayMs);
        } catch (e) {
          // ignore callback failures
        }
      }
    }

    // 1. Play BASS Note
    // Bass plays on almost every quarter/eighth note depending on track
    const bassTrigger = step % (trackId === '2' ? 2 : 4) === 0;
    if (bassTrigger) {
      const bassFreq = this.getFrequencyForStep(step, 'bass');
      this.playSynthVoice(
        bassFreq, 
        time, 
        0.18, // duration
        0.25, // volume
        trackId === '1' ? 'triangle' : (trackId === '2' ? 'sawtooth' : 'triangle'),
        0.3 // filter cutoff offset
      );
      peakVolumeEnv += 0.25;
    }

    // 2. Play LEAD Note
    // Check if patterns hold a note (> 0) here
    const leadPatternValue = this.activeTrack.notesPattern[step % this.activeTrack.notesPattern.length];
    if (leadPatternValue > 0) {
      const leadFreq = this.getFrequencyForStep(step, 'lead');
      
      const decayTime = trackId === '3' ? 0.08 : (trackId === '1' ? 0.35 : 0.18);
      const isSquare = trackId === '3'; // classic NES sound
      const type = isSquare ? 'square' : 'sawtooth';

      this.playSynthVoice(
        leadFreq,
        time,
        decayTime,
        0.18, // lead volume
        type,
        trackId === '2' ? 0.6 : 0.4
      );
      peakVolumeEnv += 0.3;
    }

    // 3. Simple High-hat tick (procedural white noise) for beat rhythm!
    // Cyberpunk Grid Runner has constant upbeat hats, Chiptune has noise kick/snare
    const isChiptune = trackId === '3';
    const isSunset = trackId === '1';

    // Hats on step 2, 6, 10, 14 (upbeat)
    const triggerHat = step % 4 === 2;
    if (triggerHat) {
      this.playNoisePercussion(time, 0.04, 0.06, true); // hat whisper
    }

    // Snare on step 4, 12
    const triggerSnare = step % 8 === 4;
    if (triggerSnare) {
      if (isChiptune) {
        // Retro noise crash
        this.playNoisePercussion(time, 0.12, 0.08, false);
      } else if (isSunset) {
        // Deep synthesized retro tom/snare
        this.playSynthVoice(160, time, 0.15, 0.15, 'sine', 0.1, 80);
      } else {
        // Cyber drum sound
        this.playNoisePercussion(time, 0.08, 0.1, false);
      }
    }
  }

  // Voice synthesis unit helper
  private playSynthVoice(
    freq: number, 
    startTime: number, 
    decay: number, 
    volume: number, 
    type: OscillatorType,
    filterEnvelopeAmt: number = 0.5,
    pitchSustainEndFreq: number | null = null
  ) {
    if (!this.ctx || !this.masterGain) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    
    // Optional frequency sweep (pitch bend)
    if (pitchSustainEndFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(pitchSustainEndFreq, startTime + decay);
    }

    // Filter routing
    filter.type = 'lowpass';
    const startFilterFreq = freq * (1.0 + filterEnvelopeAmt * 8);
    filter.frequency.setValueAtTime(startFilterFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(freq * 0.8, startTime + decay);
    filter.Q.value = 4.0; // Resonant filter sweet spot

    // Volume envelope (Attack-Decay-Sustain-Release approximation)
    gainNode.gain.setValueAtTime(0.001, startTime);
    // Instant attack for crisp notes
    gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.005);
    // Smooth exponential decay
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + decay);

    // Patch connections
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + decay + 0.05);
  }

  // White noise percussion helper for hi-hats and chiptune snare
  private playNoisePercussion(startTime: number, duration: number, volume: number, isHiHat: boolean) {
    if (!this.ctx || !this.masterGain) return;

    // Create 1-second white noise buffer
    const bufferSize = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    // High-pass filter for crisp hihats, band-pass for snares
    noiseFilter.type = isHiHat ? 'highpass' : 'bandpass';
    noiseFilter.frequency.setValueAtTime(isHiHat ? 8000 : 1200, startTime);
    
    if (!isHiHat) {
      noiseFilter.Q.value = 2.0;
    }

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(volume, startTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    noiseNode.start(startTime);
    noiseNode.stop(startTime + duration + 0.02);
  }

  // --- Sound Effects triggered by game actions ---
  
  public triggerEat() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const startTime = this.ctx.currentTime;
    
    // Quick chiptune double-tone ascent (classic synth snack effect!)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';

    // Start frequencies
    osc1.frequency.setValueAtTime(523.25, startTime); // C5
    osc1.frequency.setValueAtTime(783.99, startTime + 0.07); // G5
    
    osc2.frequency.setValueAtTime(1046.50, startTime); // C6
    osc2.frequency.setValueAtTime(1318.51, startTime + 0.07); // E6

    gainNode.gain.setValueAtTime(0.18, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc1.start(startTime);
    osc2.start(startTime);

    osc1.stop(startTime + 0.22);
    osc2.stop(startTime + 0.22);
  }

  public triggerGameOver() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    const startTime = this.ctx.currentTime;
    
    // Dramatic descending retro pitch fall
    const osc = this.ctx.createOscillator();
    const noise = this.ctx.createOscillator(); // Ring sound
    const gainNode = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(330, startTime); // E3
    osc.frequency.linearRampToValueAtTime(80, startTime + 0.65);

    noise.type = 'square';
    noise.frequency.setValueAtTime(165, startTime);
    noise.frequency.linearRampToValueAtTime(40, startTime + 0.65);

    gainNode.gain.setValueAtTime(0.22, startTime);
    gainNode.gain.linearRampToValueAtTime(0.15, startTime + 0.2);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.7);

    // Apply high-frequency resonance dampener for sadness
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1200, startTime);
    lowpass.frequency.exponentialRampToValueAtTime(200, startTime + 0.65);

    osc.connect(lowpass);
    noise.connect(lowpass);
    lowpass.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(startTime);
    noise.start(startTime);

    osc.stop(startTime + 0.75);
    noise.stop(startTime + 0.75);
  }

  public triggerMove() {
    this.init();
    if (!this.ctx || !this.masterGain) return;

    // Very quiet subtle pop to give physical sensation to key taps
    const startTime = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, startTime);
    osc.frequency.exponentialRampToValueAtTime(40, startTime + 0.05);

    gainNode.gain.setValueAtTime(0.06, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);

    osc.connect(gainNode);
    gainNode.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + 0.06);
  }
}

// Singleton pattern so same synth coordinates across components
export const audioSynth = new AudioSynthEngine();
