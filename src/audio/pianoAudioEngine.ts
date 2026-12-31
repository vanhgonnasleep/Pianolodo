import * as Tone from 'tone';
import { GroovePatternId, RecordedNoteEvent, VoicedChord } from '../types/harmony';

export type InstrumentToneType = 'grand-piano' | 'warm-rhodes';

const SALAMANDER_SAMPLE_URLS: Record<string, string> = {
  A1: 'A1.mp3',
  C2: 'C2.mp3',
  'D#2': 'Ds2.mp3',
  'F#2': 'Fs2.mp3',
  A2: 'A2.mp3',
  C3: 'C3.mp3',
  'D#3': 'Ds3.mp3',
  'F#3': 'Fs3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
  C5: 'C5.mp3',
  'F#5': 'Fs5.mp3',
  C6: 'C6.mp3',
};

type PlayableInstrument = Tone.PolySynth | Tone.Sampler;

class PianoAudioEngine {
  private grandSampler: Tone.Sampler | null = null;
  private samplerLoaded = false;
  private reverb: Tone.Reverb | null = null;
  private synth: Tone.PolySynth | null = null;
  private rhodesSynth: Tone.PolySynth | null = null;
  private clickSynth: Tone.Synth | null = null;
  private analyser: Tone.Analyser | null = null;
  private currentInstrument: InstrumentToneType = 'grand-piano';
  private isInitialized = false;
  private activeSequenceId: number | null = null;
  private activeTimeoutIds: number[] = [];
  private activeNoteSequenceId: number | null = null;
  private activeNoteSeqTimeoutIds: number[] = [];
  private metronomeEnabled = false;
  private standaloneMetronomeId: number | null = null;
  private standaloneBeatCounter = 0;

  private async ensureAudioContext() {
    try {
      if (Tone.getContext().state !== 'running') {
        await Tone.start();
      }
      if (!this.isInitialized) {
        this.initSynths();
        this.isInitialized = true;
      }
    } catch {
      // Safe fallback for non-browser / headless test environments
    }
  }

  private initSynths() {
    // Web Audio Analyser for Real-Time Waveform / Spectrum Visualizer (safe for headless/jsdom)
    try {
      this.analyser = new Tone.Analyser('waveform', 64);
    } catch {
      this.analyser = null;
    }

    // Subtle Studio Room Reverb (adds natural Grand Piano acoustic decay)
    try {
      this.reverb = new Tone.Reverb({
        decay: 1.6,
        preDelay: 0.01,
        wet: 0.16,
      }).toDestination();
    } catch {
      this.reverb = null;
    }

    // Authentic Salamander Grand Piano Multi-Sampled Acoustic Engine (loads asynchronously, zero-latency fallback to synth)
    try {
      if (typeof window !== 'undefined' && typeof fetch === 'function') {
        const sampler = new Tone.Sampler({
          urls: SALAMANDER_SAMPLE_URLS,
          release: 1.4,
          volume: -2,
          baseUrl: 'https://tonejs.github.io/audio/salamander/',
          onload: () => {
            this.samplerLoaded = true;
          },
          onerror: () => {
            this.samplerLoaded = false;
          },
        });
        if (this.reverb) {
          sampler.connect(this.reverb);
        } else {
          sampler.toDestination();
        }
        if (this.analyser) {
          sampler.connect(this.analyser);
        }
        this.grandSampler = sampler;
      }
    } catch {
      this.grandSampler = null;
      this.samplerLoaded = false;
    }

    // Fallback Grand Piano Polyphonic Synthesizer (instant zero-latency / offline support)
    try {
      this.synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle8' },
        envelope: {
          attack: 0.005,
          decay: 1.8,
          sustain: 0.15,
          release: 1.2,
        },
        volume: -4,
      });
      if (this.reverb) {
        this.synth.connect(this.reverb);
      } else {
        this.synth.toDestination();
      }
      if (this.analyser) {
        this.synth.connect(this.analyser);
      }
    } catch {
      this.synth = null;
    }

    // Warm Rhodes Electric Piano Synthesizer
    try {
      this.rhodesSynth = new Tone.PolySynth(Tone.FMSynth, {
        harmonicity: 2,
        modulationIndex: 1.5,
        oscillator: { type: 'sine' },
        envelope: {
          attack: 0.01,
          decay: 1.5,
          sustain: 0.25,
          release: 1.0,
        },
        modulation: { type: 'sine' },
        modulationEnvelope: {
          attack: 0.01,
          decay: 0.8,
          sustain: 0.2,
          release: 0.8,
        },
        volume: -6,
      }).toDestination();
      if (this.analyser) {
        this.rhodesSynth.connect(this.analyser);
      }
    } catch {
      this.rhodesSynth = null;
    }

    // Studio Woodblock Metronome Click Synthesizer
    try {
      this.clickSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: {
          attack: 0.001,
          decay: 0.045,
          sustain: 0,
          release: 0.02,
        },
        volume: -10,
      }).toDestination();
    } catch {
      this.clickSynth = null;
    }
  }

  public setMetronomeEnabled(enabled: boolean): void {
    this.metronomeEnabled = enabled;
    if (!enabled) {
      this.stopStandaloneMetronome();
    }
  }

  public isMetronomeEnabled(): boolean {
    return this.metronomeEnabled;
  }

  public async playMetronomeTick(isDownbeat: boolean, atTime?: number): Promise<void> {
    try {
      await this.ensureAudioContext();
      if (this.clickSynth) {
        const pitch = isDownbeat ? 'C6' : 'G5';
        this.clickSynth.triggerAttackRelease(pitch, '32n', atTime ?? Tone.now());
      }
    } catch {
      // Safe fallback
    }
  }

  public async startStandaloneMetronome(bpm: number): Promise<void> {
    this.stopStandaloneMetronome();
    this.metronomeEnabled = true;
    await this.ensureAudioContext();
    this.standaloneBeatCounter = 0;
    const intervalMs = Math.max(250, Math.round((60 / bpm) * 1000));
    this.playMetronomeTick(true);
    this.standaloneBeatCounter = 1;
    this.standaloneMetronomeId = window.setInterval(() => {
      const isDownbeat = this.standaloneBeatCounter % 4 === 0;
      this.playMetronomeTick(isDownbeat);
      this.standaloneBeatCounter += 1;
    }, intervalMs);
  }

  public stopStandaloneMetronome(): void {
    if (this.standaloneMetronomeId !== null) {
      clearInterval(this.standaloneMetronomeId);
      this.standaloneMetronomeId = null;
    }
  }

  public getWaveformData(): Float32Array {
    if (!this.analyser) return new Float32Array(64);
    try {
      const data = this.analyser.getValue();
      if (data instanceof Float32Array) return data;
      return new Float32Array(data as unknown as ArrayLike<number>);
    } catch {
      return new Float32Array(64);
    }
  }

  public setInstrumentTone(toneType: InstrumentToneType) {
    this.currentInstrument = toneType;
  }

  public async playNote(note: string, duration: string = '4n'): Promise<void> {
    try {
      await this.ensureAudioContext();
      const synth = this.getActiveSynth();
      if (synth) {
        synth.triggerAttackRelease(note, duration, Tone.now());
      }
    } catch {
      // Safe fallback for headless environments
    }
  }

  private getActiveSynth(): PlayableInstrument | null {
    if (!this.synth && !this.rhodesSynth && !this.grandSampler) {
      this.initSynths();
    }
    if (this.currentInstrument === 'warm-rhodes') {
      return this.rhodesSynth || this.synth;
    }
    if (this.grandSampler && this.samplerLoaded) {
      return this.grandSampler;
    }
    return this.synth || this.rhodesSynth;
  }

  public async playVoicedChord(
    chord: VoicedChord,
    groove: GroovePatternId = 'block',
    stopExisting: boolean = true
  ): Promise<void> {
    try {
      await this.ensureAudioContext();
      if (stopExisting) {
        this.stopPlayback();
      }

      const synth = this.getActiveSynth();
      if (!synth) return;

      const lhNotes = chord.leftHand.map((n) => Tone.Frequency(n.midi, 'midi').toNote());
      const rhNotes = chord.rightHand.map((n) => Tone.Frequency(n.midi, 'midi').toNote());
      const allNotes = [...lhNotes, ...rhNotes];

      const now = Tone.now();

      if (groove === 'block') {
        synth.triggerAttackRelease(allNotes, '2n', now);
      } else if (groove === 'ballad-arpeggio') {
        if (chord.leftHandRollGroups && chord.leftHandRollGroups.length > 0) {
          // Deep Octave Bass Anchor [C1+C2] struck together, then rising roll C2 -> G2 -> C3!
          const step = 0.19;
          chord.leftHandRollGroups.forEach((group, idx) => {
            const notes = group.map((m) => Tone.Frequency(m, 'midi').toNote());
            synth.triggerAttackRelease(
              notes,
              Math.max(0.65, 2.0 - idx * step),
              now + idx * step
            );
          });
          const rhStart = step * 2.2;
          rhNotes.forEach((note, idx) => {
            synth.triggerAttackRelease(note, '2n', now + rhStart + 0.08 * idx);
          });
        } else if (lhNotes.length >= 3) {
          // Genuine musical Left-Hand Roll (1 -> 5 -> 8 -> 9 -> 10) flowing into Right Hand!
          const lhStep = 0.16;
          lhNotes.forEach((note, idx) => {
            synth.triggerAttackRelease(note, Math.max(0.6, 1.8 - idx * lhStep), now + idx * lhStep);
          });
          const rhStart = Math.min(0.42, lhNotes.length * lhStep * 0.65);
          rhNotes.forEach((note, idx) => {
            synth.triggerAttackRelease(note, '2n', now + rhStart + 0.08 * idx);
          });
        } else {
          synth.triggerAttackRelease(lhNotes, '1n', now);
          rhNotes.forEach((note, idx) => {
            synth.triggerAttackRelease(note, '4n', now + 0.12 * (idx + 1));
          });
        }
      } else if (groove === 'rnb-pulse') {
        synth.triggerAttackRelease(lhNotes, '2n', now);
        synth.triggerAttackRelease(rhNotes, '8n', now);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.35);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.7);
      } else if (groove === 'bossa-nova') {
        synth.triggerAttackRelease(lhNotes, '4n', now);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.1);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.35);
        synth.triggerAttackRelease(lhNotes, '4n', now + 0.6);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.8);
      } else if (groove === 'dilla-swing') {
        synth.triggerAttackRelease(lhNotes, '2n', now);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.04);
        synth.triggerAttackRelease(rhNotes, '16n', now + 0.36);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.72);
      } else if (groove === 'gospel-walk') {
        synth.triggerAttackRelease(lhNotes, '4n', now);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.05);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.3);
        synth.triggerAttackRelease(lhNotes, '4n', now + 0.5);
        synth.triggerAttackRelease(rhNotes, '8n', now + 0.75);
      } else if (groove === 'cinematic-wave') {
        synth.triggerAttackRelease(lhNotes, '1n', now);
        allNotes.forEach((note, idx) => {
          synth.triggerAttackRelease(note, '2n', now + 0.08 * idx);
        });
      }
    } catch {
      // Safe fallback for headless
    }
  }

  public async playProgression(
    chords: VoicedChord[],
    groove: GroovePatternId,
    bpm: number,
    onChordStep: (index: number) => void,
    onComplete: () => void,
    loop: boolean = false
  ): Promise<void> {
    await this.ensureAudioContext();
    this.stopPlayback();

    const sequenceId = Date.now();
    this.activeSequenceId = sequenceId;

    const synth = this.getActiveSynth();
    if (!synth) return;
    const beatSeconds = 60 / bpm;

    let accumulatedTime = 0;

    for (let i = 0; i < chords.length; i++) {
      if (this.activeSequenceId !== sequenceId) break;

      const chord = chords[i];
      const durationSeconds = chord.beats * beatSeconds;
      const stepIdx = i;

      const timeoutId = window.setTimeout(() => {
        if (this.activeSequenceId === sequenceId) {
          onChordStep(stepIdx);
        }
      }, accumulatedTime * 1000);
      this.activeTimeoutIds.push(timeoutId);

      const lhNotes = chord.leftHand.map((n) => Tone.Frequency(n.midi, 'midi').toNote());
      const rhNotes = chord.rightHand.map((n) => Tone.Frequency(n.midi, 'midi').toNote());
      const allNotes = [...lhNotes, ...rhNotes];

      const playTime = Tone.now() + accumulatedTime;
      const chordRingSec = Math.max(0.25, durationSeconds * 0.92);

      if (groove === 'block') {
        synth.triggerAttackRelease(allNotes, chordRingSec, playTime);
      } else if (groove === 'ballad-arpeggio') {
        if (chord.leftHandRollGroups && chord.leftHandRollGroups.length > 0) {
          // Deep Octave Bass Anchor [C1+C2] on beat 1 -> rising roll C2 -> G2 -> C3 synced to BPM!
          const stepSec = Math.min(beatSeconds * 0.5, (durationSeconds * 0.72) / chord.leftHandRollGroups.length);
          chord.leftHandRollGroups.forEach((group, idx) => {
            const notes = group.map((m) => Tone.Frequency(m, 'midi').toNote());
            const ring = Math.max(0.4, chordRingSec - idx * stepSec);
            synth.triggerAttackRelease(notes, ring, playTime + idx * stepSec);
          });
          const rhStartOffset = Math.min(durationSeconds * 0.5, stepSec * 2);
          rhNotes.forEach((n, idx) => {
            synth.triggerAttackRelease(
              n,
              Math.max(0.35, chordRingSec - rhStartOffset),
              playTime + rhStartOffset + 0.07 * idx
            );
          });
        } else if (lhNotes.length >= 3) {
          // Authentic Left-Hand Arpeggio Roll (1 -> 5 -> 8 [-> 9 -> 10]) synced to BPM!
          const lhStepSec = Math.min(beatSeconds * 0.45, (durationSeconds * 0.65) / lhNotes.length);
          lhNotes.forEach((n, idx) => {
            const noteRing = Math.max(0.35, chordRingSec - idx * lhStepSec);
            synth.triggerAttackRelease(n, noteRing, playTime + idx * lhStepSec);
          });
          const rhStartOffset = Math.min(durationSeconds * 0.45, lhStepSec * Math.min(2, lhNotes.length - 1));
          rhNotes.forEach((n, idx) => {
            synth.triggerAttackRelease(
              n,
              Math.max(0.35, chordRingSec - rhStartOffset),
              playTime + rhStartOffset + 0.07 * idx
            );
          });
        } else {
          synth.triggerAttackRelease(lhNotes, chordRingSec, playTime);
          rhNotes.forEach((n, idx) => {
            synth.triggerAttackRelease(n, '4n', playTime + 0.15 * (idx + 1));
          });
        }
      } else if (groove === 'rnb-pulse') {
        synth.triggerAttackRelease(lhNotes, chordRingSec, playTime);
        synth.triggerAttackRelease(rhNotes, '8n', playTime);
        if (durationSeconds > 0.8) {
          synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.4);
          synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.75);
        }
      } else if (groove === 'bossa-nova') {
        synth.triggerAttackRelease(lhNotes, '4n', playTime);
        synth.triggerAttackRelease(rhNotes, '8n', playTime + 0.1);
        synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.35);
        if (durationSeconds > 1.0) {
          synth.triggerAttackRelease(lhNotes, '4n', playTime + durationSeconds * 0.5);
          synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.7);
        }
      } else if (groove === 'dilla-swing') {
        synth.triggerAttackRelease(lhNotes, chordRingSec, playTime);
        synth.triggerAttackRelease(rhNotes, '8n', playTime + 0.04);
        if (durationSeconds > 0.7) {
          synth.triggerAttackRelease(rhNotes, '16n', playTime + durationSeconds * 0.36);
          synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.72);
        }
      } else if (groove === 'gospel-walk') {
        synth.triggerAttackRelease(lhNotes, '4n', playTime);
        synth.triggerAttackRelease(rhNotes, '8n', playTime + 0.05);
        synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.3);
        if (durationSeconds > 0.9) {
          synth.triggerAttackRelease(lhNotes, '4n', playTime + durationSeconds * 0.5);
          synth.triggerAttackRelease(rhNotes, '8n', playTime + durationSeconds * 0.75);
        }
      } else if (groove === 'cinematic-wave') {
        synth.triggerAttackRelease(lhNotes, chordRingSec, playTime);
        allNotes.forEach((n, idx) => {
          synth.triggerAttackRelease(n, '2n', playTime + 0.09 * (idx + 1));
        });
      }

      // Schedule studio metronome click ticks on each beat when enabled
      if (this.metronomeEnabled && this.clickSynth) {
        const beatCount = Math.max(1, Math.round(chord.beats));
        for (let b = 0; b < beatCount; b++) {
          const tickPitch = b === 0 ? 'C6' : 'G5';
          try {
            this.clickSynth.triggerAttackRelease(tickPitch, '32n', playTime + b * beatSeconds);
          } catch {
            // Safe fallback
          }
        }
      }

      accumulatedTime += durationSeconds;
    }

    const completeTimeoutId = window.setTimeout(() => {
      if (this.activeSequenceId === sequenceId) {
        if (loop) {
          this.playProgression(chords, groove, bpm, onChordStep, onComplete, true);
        } else {
          this.activeSequenceId = null;
          onComplete();
        }
      }
    }, accumulatedTime * 1000);
    this.activeTimeoutIds.push(completeTimeoutId);
  }

  public async playMultiNoteSequence(
    steps: Array<{ midis: number[]; delaySec: number; durationSec: number }>,
    onStep?: (midis: number[], stepIndex: number) => void,
    onComplete?: () => void,
    speedFactor: number = 1.0
  ): Promise<void> {
    if (steps.length === 0) return;
    await this.ensureAudioContext();
    this.stopNoteSequence();

    const seqId = Date.now() + Math.random();
    this.activeNoteSequenceId = seqId;

    const synth = this.getActiveSynth();
    const rate = Math.max(0.4, Math.min(1.5, speedFactor));
    const startAudioTime = Tone.now() + 0.03;
    let totalEndSec = 0;

    steps.forEach((step, idx) => {
      const scaledDelay = step.delaySec / rate;
      const scaledDur = Math.max(0.14, step.durationSec / rate);
      totalEndSec = Math.max(totalEndSec, scaledDelay + scaledDur);

      if (synth && step.midis.length > 0) {
        try {
          const noteNames = step.midis.map((m) => Tone.Frequency(m, 'midi').toNote());
          synth.triggerAttackRelease(noteNames, scaledDur, startAudioTime + scaledDelay);
        } catch {
          // Safe fallback for headless environments
        }
      }

      const tId = window.setTimeout(() => {
        if (this.activeNoteSequenceId === seqId) {
          onStep?.(step.midis, idx);
        }
      }, Math.round(scaledDelay * 1000));
      this.activeNoteSeqTimeoutIds.push(tId);
    });

    const endId = window.setTimeout(() => {
      if (this.activeNoteSequenceId === seqId) {
        this.activeNoteSequenceId = null;
        onComplete?.();
      }
    }, Math.round((totalEndSec + 0.08) * 1000));
    this.activeNoteSeqTimeoutIds.push(endId);
  }

  public async playNoteSequence(
    notes: Array<{ midi: number; delaySec: number; durationSec: number }>,
    onNoteStep?: (midi: number, stepIndex: number) => void,
    onComplete?: () => void,
    speedFactor: number = 1.0
  ): Promise<void> {
    if (notes.length === 0) return;
    await this.ensureAudioContext();
    this.stopNoteSequence();

    const seqId = Date.now() + Math.random();
    this.activeNoteSequenceId = seqId;

    const synth = this.getActiveSynth();
    const rate = Math.max(0.4, Math.min(1.5, speedFactor));
    const startAudioTime = Tone.now() + 0.03;
    let totalEndSec = 0;

    notes.forEach((step, idx) => {
      const scaledDelay = step.delaySec / rate;
      const scaledDur = Math.max(0.12, step.durationSec / rate);
      totalEndSec = Math.max(totalEndSec, scaledDelay + scaledDur);

      if (synth) {
        try {
          const noteName = Tone.Frequency(step.midi, 'midi').toNote();
          synth.triggerAttackRelease(noteName, scaledDur, startAudioTime + scaledDelay);
        } catch {
          // Safe fallback for headless environments
        }
      }

      const tId = window.setTimeout(() => {
        if (this.activeNoteSequenceId === seqId) {
          onNoteStep?.(step.midi, idx);
        }
      }, Math.round(scaledDelay * 1000));
      this.activeNoteSeqTimeoutIds.push(tId);
    });

    const endId = window.setTimeout(() => {
      if (this.activeNoteSequenceId === seqId) {
        this.activeNoteSequenceId = null;
        onComplete?.();
      }
    }, Math.round((totalEndSec + 0.08) * 1000));
    this.activeNoteSeqTimeoutIds.push(endId);
  }

  public async playRecordedEvents(
    events: RecordedNoteEvent[],
    onNoteStep?: (midi: number, stepIndex: number) => void,
    onComplete?: () => void
  ): Promise<void> {
    if (events.length === 0) return;
    await this.playNoteSequence(
      events.map((e) => ({
        midi: e.midi,
        delaySec: e.timeSec,
        durationSec: e.durationSec,
      })),
      onNoteStep,
      onComplete,
      1.0
    );
  }

  public stopNoteSequence(): void {
    this.activeNoteSequenceId = null;
    this.activeNoteSeqTimeoutIds.forEach((id) => clearTimeout(id));
    this.activeNoteSeqTimeoutIds = [];
  }

  public stopPlayback(): void {
    this.activeSequenceId = null;
    this.activeTimeoutIds.forEach((id) => clearTimeout(id));
    this.activeTimeoutIds = [];
    this.stopNoteSequence();

    try {
      if (Tone.getTransport) {
        const transport = Tone.getTransport();
        if (transport) {
          transport.stop();
          transport.cancel();
        }
      }
    } catch {
      // Safe fallback for headless
    }

    if (this.grandSampler) {
      try {
        this.grandSampler.releaseAll();
      } catch {
        // Safe fallback
      }
    }
    if (this.synth) {
      try {
        this.synth.releaseAll();
      } catch {
        // Safe fallback
      }
    }
    if (this.rhodesSynth) {
      try {
        this.rhodesSynth.releaseAll();
      } catch {
        // Safe fallback
      }
    }
  }

  public stopProgression(): void {
    this.stopPlayback();
  }
}

export const pianoAudioEngine = new PianoAudioEngine();
