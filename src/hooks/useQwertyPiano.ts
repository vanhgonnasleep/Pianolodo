import { useState, useEffect, useRef, useCallback } from 'react';
import { Note } from '@tonaljs/tonal';
import { pianoAudioEngine } from '../audio/pianoAudioEngine';
import { detectChordFromMidis, DetectedChordResult } from '../engine/reverseChordDetector';

const KEY_TO_BASE_MIDI: Record<string, number> = {
  // White keys (bottom row)
  KeyA: 60, // C4
  KeyS: 62, // D4
  KeyD: 64, // E4
  KeyF: 65, // F4
  KeyG: 67, // G4
  KeyH: 69, // A4
  KeyJ: 71, // B4
  KeyK: 72, // C5
  KeyL: 74, // D5
  Semicolon: 76, // E5
  Quote: 77, // F5

  // Black keys (top row)
  KeyW: 61, // C#4
  KeyE: 63, // D#4
  KeyT: 66, // F#4
  KeyY: 68, // G#4
  KeyU: 70, // A#4
  KeyO: 73, // C#5
  KeyP: 75, // D#5
};

const SCALE_LOCK_KEYS = [
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyF',
  'KeyG',
  'KeyH',
  'KeyJ',
  'KeyK',
  'KeyL',
  'Semicolon',
] as const;

export const SCALE_LOCK_LABELS = ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';'] as const;

interface UseQwertyPianoOptions {
  enabled?: boolean;
  scaleLockMidis?: number[] | null;
  onActiveMidisChange?: (midis: number[]) => void;
}

export function useQwertyPiano({
  enabled = true,
  scaleLockMidis = null,
  onActiveMidisChange,
}: UseQwertyPianoOptions = {}) {
  const [octaveShift, setOctaveShift] = useState<number>(0); // in octaves (-2..+2)
  const [isSustainActive, setIsSustainActive] = useState<boolean>(false);
  const [activeMidis, setActiveMidis] = useState<number[]>([]);
  const [detectedChord, setDetectedChord] = useState<DetectedChordResult | null>(null);

  const heldKeysRef = useRef<Map<string, number>>(new Map());
  const activeMidisRef = useRef<Set<number>>(new Set());
  const sustainedMidisRef = useRef<Set<number>>(new Set());
  const isSustainActiveRef = useRef<boolean>(false);
  const octaveShiftRef = useRef<number>(0);
  const scaleLockMidisRef = useRef<number[] | null>(null);

  isSustainActiveRef.current = isSustainActive;
  octaveShiftRef.current = octaveShift;
  scaleLockMidisRef.current = scaleLockMidis;

  const updateActiveMidis = useCallback(() => {
    const combined = new Set([...activeMidisRef.current, ...sustainedMidisRef.current]);
    const arr = Array.from(combined).sort((a, b) => a - b);
    setActiveMidis(arr);
    onActiveMidisChange?.(arr);
    setDetectedChord(detectChordFromMidis(arr));
  }, [onActiveMidisChange]);

  const triggerNoteOn = useCallback((midi: number) => {
    const noteName = Note.fromMidi(midi);
    pianoAudioEngine.playNote(noteName, '2n');
  }, []);

  const resolveBaseMidi = useCallback((code: string): number | undefined => {
    const locked = scaleLockMidisRef.current;
    if (locked && locked.length > 0) {
      const idx = (SCALE_LOCK_KEYS as readonly string[]).indexOf(code);
      return idx !== -1 ? locked[idx] : undefined;
    }
    return KEY_TO_BASE_MIDI[code];
  }, []);

  const triggerKey = useCallback(
    (code: string) => {
      const baseMidi = resolveBaseMidi(code);
      if (baseMidi === undefined) return;

      const effectiveMidi = baseMidi + octaveShiftRef.current * 12;
      if (effectiveMidi < 21 || effectiveMidi > 108) return;

      if (!heldKeysRef.current.has(code)) {
        heldKeysRef.current.set(code, effectiveMidi);
        activeMidisRef.current.add(effectiveMidi);
        triggerNoteOn(effectiveMidi);
        updateActiveMidis();
      }
    },
    [resolveBaseMidi, triggerNoteOn, updateActiveMidis]
  );

  const releaseKey = useCallback(
    (code: string) => {
      const triggeredMidi = heldKeysRef.current.get(code);
      const baseMidi = resolveBaseMidi(code);
      if (triggeredMidi === undefined && baseMidi === undefined) return;

      const effectiveMidi = triggeredMidi ?? ((baseMidi as number) + octaveShiftRef.current * 12);
      heldKeysRef.current.delete(code);
      activeMidisRef.current.delete(effectiveMidi);

      if (isSustainActiveRef.current) {
        sustainedMidisRef.current.add(effectiveMidi);
      }

      updateActiveMidis();
    },
    [resolveBaseMidi, updateActiveMidis]
  );

  const clearNotes = useCallback(() => {
    heldKeysRef.current.clear();
    activeMidisRef.current.clear();
    sustainedMidisRef.current.clear();
    updateActiveMidis();
  }, [updateActiveMidis]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Never hijack browser shortcuts (Ctrl+C, Ctrl+A, Ctrl+F, Cmd+R, Alt+H...)
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      // Ignore if typing in text input or interactive element
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      // Octave Shift: Z (down), X (up)
      if (e.code === 'KeyZ') {
        e.preventDefault();
        setOctaveShift((prev) => Math.max(-2, prev - 1));
        return;
      }
      if (e.code === 'KeyX') {
        e.preventDefault();
        setOctaveShift((prev) => Math.min(2, prev + 1));
        return;
      }

      // Sustain Pedal: Shift
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        setIsSustainActive(true);
        return;
      }

      // Note keys (either Smart Scale Lock home row or standard Chromatic map)
      if (resolveBaseMidi(e.code) !== undefined) {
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

      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        setIsSustainActive(false);
        sustainedMidisRef.current.clear();
        updateActiveMidis();
        return;
      }

      if (heldKeysRef.current.has(e.code) || resolveBaseMidi(e.code) !== undefined) {
        e.preventDefault();
        releaseKey(e.code);
      }
    };

    const handleWindowBlur = () => {
      setIsSustainActive(false);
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
  }, [enabled, resolveBaseMidi, triggerKey, releaseKey, updateActiveMidis, clearNotes]);

  return {
    octaveShift,
    setOctaveShift,
    isSustainActive,
    activeMidis,
    detectedChord,
    clearNotes,
    triggerKey,
    releaseKey,
  };
}
