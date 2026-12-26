import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Note } from '@tonaljs/tonal';
import { pianoAudioEngine } from '../audio/pianoAudioEngine';
import { detectChordFromMidis, DetectedChordResult } from '../engine/reverseChordDetector';
import {
  CHORD_PAD_DIGIT_CODES,
  resolveQwertyLayoutMap,
} from '../engine/qwertyLayouts';
import { PlayKeyboardLayout, RecordedNoteEvent } from '../types/harmony';

export const SCALE_LOCK_LABELS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'] as const;

interface UseQwertyPianoOptions {
  enabled?: boolean;
  layout?: PlayKeyboardLayout;
  scaleNotesByMidi?: Map<number, unknown> | null;
  scaleRootMidiC4?: number;
  allowSpacePedal?: boolean;
  autoSustain?: boolean;
  onChordPadTrigger?: (padIndex: number) => void;
  onNotePlayed?: (midi: number) => void;
  onActiveMidisChange?: (midis: number[]) => void;
}

export function useQwertyPiano({
  enabled = true,
  layout = 'two-hand-chords',
  scaleNotesByMidi = null,
  scaleRootMidiC4 = 60,
  allowSpacePedal = true,
  autoSustain = false,
  onChordPadTrigger,
  onNotePlayed,
  onActiveMidisChange,
}: UseQwertyPianoOptions = {}) {
  const [octaveShift, setOctaveShift] = useState<number>(0); // -2..+2 (0 means A = C4)
  const [isPedalHeld, setIsPedalHeld] = useState<boolean>(false);
  const [activeMidis, setActiveMidis] = useState<number[]>([]);
  const [detectedChord, setDetectedChord] = useState<DetectedChordResult | null>(null);

  // Instant MIDI Loop Recorder state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordedEvents, setRecordedEvents] = useState<RecordedNoteEvent[]>([]);

  const isSustainActive = isPedalHeld || autoSustain;

  const resolvedMap = useMemo(
    () => resolveQwertyLayoutMap(layout, octaveShift, scaleNotesByMidi, scaleRootMidiC4),
    [layout, octaveShift, scaleNotesByMidi, scaleRootMidiC4]
  );

  const heldKeysRef = useRef<Map<string, number>>(new Map());
  const activeMidisRef = useRef<Set<number>>(new Set());
  const sustainedMidisRef = useRef<Set<number>>(new Set());
  const isSustainActiveRef = useRef<boolean>(false);
  const codeToMidiRef = useRef<Map<string, number>>(resolvedMap.codeToMidi);
  const layoutRef = useRef<PlayKeyboardLayout>(layout);
  const onChordPadTriggerRef = useRef(onChordPadTrigger);
  const onNotePlayedRef = useRef(onNotePlayed);
  const isRecordingRef = useRef<boolean>(false);
  const recordStartMsRef = useRef<number>(0);

  isSustainActiveRef.current = isSustainActive;
  codeToMidiRef.current = resolvedMap.codeToMidi;
  layoutRef.current = layout;
  onChordPadTriggerRef.current = onChordPadTrigger;
  onNotePlayedRef.current = onNotePlayed;
  isRecordingRef.current = isRecording;

  const updateActiveMidis = useCallback(() => {
    const combined = new Set([...activeMidisRef.current, ...sustainedMidisRef.current]);
    const arr = Array.from(combined).sort((a, b) => a - b);
    setActiveMidis(arr);
    onActiveMidisChange?.(arr);
    setDetectedChord(detectChordFromMidis(arr));
  }, [onActiveMidisChange]);

  const recordMidiEvent = useCallback((midi: number, durationSec: number) => {
    if (!isRecordingRef.current) return;
    const nowMs = performance.now();
    if (recordStartMsRef.current === 0) {
      recordStartMsRef.current = nowMs;
    }
    const timeSec = Number(((nowMs - recordStartMsRef.current) / 1000).toFixed(3));
    setRecordedEvents((prev) => [...prev, { midi, timeSec, durationSec }]);
  }, []);

  const triggerNoteOn = useCallback(
    (midi: number) => {
      const noteName = Note.fromMidi(midi);
      const sustain = isSustainActiveRef.current;
      pianoAudioEngine.playNote(noteName, sustain ? '1n' : '2n');
      recordMidiEvent(midi, sustain ? 1.1 : 0.55);
      onNotePlayedRef.current?.(midi);
    },
    [recordMidiEvent]
  );

  const triggerKey = useCallback(
    (code: string) => {
      const effectiveMidi = codeToMidiRef.current.get(code);
      if (effectiveMidi === undefined || effectiveMidi < 21 || effectiveMidi > 108) return;

      if (!heldKeysRef.current.has(code)) {
        heldKeysRef.current.set(code, effectiveMidi);
        activeMidisRef.current.add(effectiveMidi);
        triggerNoteOn(effectiveMidi);
        updateActiveMidis();
      }
    },
    [triggerNoteOn, updateActiveMidis]
  );

  const releaseKey = useCallback(
    (code: string) => {
      const triggeredMidi = heldKeysRef.current.get(code);
      if (triggeredMidi === undefined) return;

      heldKeysRef.current.delete(code);
      activeMidisRef.current.delete(triggeredMidi);

      if (isSustainActiveRef.current) {
        sustainedMidisRef.current.add(triggeredMidi);
      }

      updateActiveMidis();
    },
    [updateActiveMidis]
  );

  const clearNotes = useCallback(() => {
    heldKeysRef.current.clear();
    activeMidisRef.current.clear();
    sustainedMidisRef.current.clear();
    updateActiveMidis();
  }, [updateActiveMidis]);

  const resetOctave = useCallback(() => {
    setOctaveShift(0);
  }, []);

  const startRecording = useCallback(() => {
    recordStartMsRef.current = 0;
    setRecordedEvents([]);
    setIsRecording(true);
  }, []);

  const stopRecording = useCallback(() => {
    setIsRecording(false);
  }, []);

  const clearRecording = useCallback(() => {
    setIsRecording(false);
    recordStartMsRef.current = 0;
    setRecordedEvents([]);
  }, []);

  // Clear sustained visual notes whenever autoSustain turns off
  useEffect(() => {
    if (!isSustainActive && sustainedMidisRef.current.size > 0) {
      sustainedMidisRef.current.clear();
      updateActiveMidis();
    }
  }, [isSustainActive, updateActiveMidis]);

  // Clear active keys cleanly when disabled (e.g. switching from Play Stage back to Studio)
  useEffect(() => {
    if (!enabled) {
      setIsPedalHeld(false);
      clearNotes();
    }
  }, [enabled, clearNotes]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      // Explicit, unambiguous Octave Shift: [ (down) and ] (up) — NEVER hidden Z/X!
      if (e.code === 'BracketLeft') {
        e.preventDefault();
        setOctaveShift((prev) => Math.max(-2, prev - 1));
        return;
      }
      if (e.code === 'BracketRight') {
        e.preventDefault();
        setOctaveShift((prev) => Math.min(2, prev + 1));
        return;
      }

      // Sustain Pedal: Space (when enabled on Play Stage) or Shift
      if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        (allowSpacePedal && e.code === 'Space')
      ) {
        if (e.code === 'Space') e.preventDefault();
        setIsPedalHeld(true);
        return;
      }

      // One-Finger Chord Pads (Digit 1..6) in Two-Hand Chords & Scale-Jam modes
      if (layoutRef.current !== 'full-3-octave' && onChordPadTriggerRef.current) {
        const padIdx = (CHORD_PAD_DIGIT_CODES as readonly string[]).indexOf(e.code);
        if (padIdx !== -1) {
          if (!e.repeat) {
            e.preventDefault();
            onChordPadTriggerRef.current(padIdx);
          }
          return;
        }
      }

      // Piano Note Keys
      if (codeToMidiRef.current.has(e.code)) {
        if (!e.repeat) {
          e.preventDefault();
          triggerKey(e.code);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      if (
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        (allowSpacePedal && e.code === 'Space')
      ) {
        setIsPedalHeld(false);
        sustainedMidisRef.current.clear();
        updateActiveMidis();
        return;
      }

      if (heldKeysRef.current.has(e.code) || codeToMidiRef.current.has(e.code)) {
        e.preventDefault();
        releaseKey(e.code);
      }
    };

    const handleWindowBlur = () => {
      setIsPedalHeld(false);
      clearNotes();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [enabled, allowSpacePedal, triggerKey, releaseKey, updateActiveMidis, clearNotes]);

  return {
    octaveShift,
    setOctaveShift,
    resetOctave,
    anchorNoteName: resolvedMap.anchorNoteName,
    midiToLabel: resolvedMap.midiToLabel,
    isSustainActive,
    isPedalHeld,
    activeMidis,
    detectedChord,
    clearNotes,
    triggerKey,
    releaseKey,
    recordMidiEvent,
    isRecording,
    recordedEvents,
    startRecording,
    stopRecording,
    clearRecording,
  };
}
