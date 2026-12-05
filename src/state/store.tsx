import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { answered, blankProfile, type Profile, type Screen } from './profile';

const KEY = 'chi27-attendee-profile-v1';

export type Rect = { x: number; y: number; w: number; h: number };
export type NavDir = 'fwd' | 'bwd' | 'up' | 'none';

/** Transient UI state: never persisted. */
type Ui = {
  nameErr: boolean;
  /** 'reveal' right after onboarding, 'view' when opened from home. */
  from: 'reveal' | 'view';
  dir: NavDir;
  /** Where the robot on the card sat when Enter CHI was pressed (window coords). */
  flip: Rect | null;
  cardRect: Rect | null;
  enterAnim: boolean;
  toast: { msg: string; id: number } | null;
};

type Patch = Partial<Profile> | ((p: Profile) => Partial<Profile>);

type Store = {
  p: Profile;
  ui: Ui;
  editingFromHome: boolean;
  update: (patch: Patch) => void;
  setUi: (patch: Partial<Ui>) => void;
  navigate: (screen: Screen, dir?: NavDir, patch?: Partial<Profile>) => void;
  goStep: (n: number) => void;
  finishOnboarding: () => void;
  startEdit: () => void;
  cancelEdit: () => void;
  saveEdit: () => boolean;
  restart: () => void;
  toast: (msg: string) => void;
};

const Ctx = createContext<Store | null>(null);

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}

const initialUi = (): Ui => ({
  nameErr: false,
  from: 'view',
  dir: 'up',
  flip: null,
  cardRect: null,
  enterAnim: false,
  toast: null,
});

export function StoreProvider({ children, onReady }: { children: React.ReactNode; onReady?: () => void }) {
  const [p, setP] = useState<Profile | null>(null);
  const [ui, setUiState] = useState<Ui>(initialUi);
  const editSnap = useRef<Profile | null>(null);

  // Load once.
  useEffect(() => {
    (async () => {
      let loaded = blankProfile();
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) loaded = { ...loaded, ...JSON.parse(raw) };
      } catch {
        /* corrupted storage: start fresh */
      }
      // Never resume mid-animation or mid-edit.
      if (loaded.screen === 'edit' || loaded.screen === 'handoff') loaded.screen = loaded.created ? 'home' : 'step';
      if (loaded.screen === 'profile' && !loaded.created) loaded.screen = 'step';
      setP(loaded);
      onReady?.();
    })();
  }, [onReady]);

  // The editor previews its draft live. Only the saved card survives a reload.
  const savedProfile = p?.screen === 'edit' ? editSnap.current : p;
  useEffect(() => {
    if (!savedProfile) return;
    const save = () => { AsyncStorage.setItem(KEY, JSON.stringify(savedProfile)).catch(() => {}); };
    if (savedProfile.screen !== 'step') { save(); return; }
    const t = setTimeout(save, 150);
    return () => clearTimeout(t);
  }, [savedProfile]);

  const update = useCallback((patch: Patch) => {
    setP((prev) => (prev ? { ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) } : prev));
  }, []);

  const setUi = useCallback((patch: Partial<Ui>) => setUiState((u) => ({ ...u, ...patch })), []);

  const toast = useCallback((msg: string) => setUiState((u) => ({ ...u, toast: { msg, id: Date.now() } })), []);

  const navigate = useCallback(
    (screen: Screen, dir: NavDir = 'fwd', patch: Partial<Profile> = {}) => {
      setUiState((u) => ({ ...u, dir }));
      update({ ...patch, screen });
    },
    [update],
  );

  const store = useMemo<Store | null>(() => {
    if (!p) return null;

    const goStep = (n: number) => {
      if (p.step === 1 && n > 1 && !p.name.trim()) {
        setUi({ nameErr: true });
        return;
      }
      const skipped = n > p.step ? { ...p.skipped, [p.step]: !answered(p, p.step) } : p.skipped;
      setUi({ dir: n > p.step ? 'fwd' : 'bwd' });
      update({ step: n, visited: Math.max(p.visited, n), skipped, screen: 'step' });
    };

    const finishOnboarding = () => {
      if (!p.name.trim()) {
        setUi({ nameErr: true, dir: 'bwd' });
        update({ step: 1, screen: 'step' });
        return;
      }
      setUi({ from: 'reveal', dir: 'up' });
      update({ skipped: { ...p.skipped, 5: !answered(p, 5) }, created: true, screen: 'profile' });
    };

    const startEdit = () => {
      editSnap.current = p;
      setUi({ nameErr: false, dir: 'up' });
      update({ screen: 'edit' });
    };

    const cancelEdit = () => {
      const original = editSnap.current;
      editSnap.current = null;
      setUi({ nameErr: false, dir: 'bwd' });
      if (original) setP(original);
      else update({ screen: 'profile' });
    };

    const saveEdit = () => {
      if (!p.name.trim()) {
        setUi({ nameErr: true });
        return false;
      }
      setUi({ dir: 'bwd' });
      update({ screen: editSnap.current?.screen ?? 'profile' });
      editSnap.current = null;
      toast('Profile updated');
      return true;
    };

    const restart = () => {
      setUiState(initialUi());
      setP(blankProfile());
    };

    const editingFromHome = p.screen === 'edit' && editSnap.current?.screen === 'home';
    return { p, ui, editingFromHome, update, setUi, navigate, goStep, finishOnboarding, startEdit, cancelEdit, saveEdit, restart, toast };
  }, [p, ui, update, setUi, navigate, toast]);

  if (!store) return null;
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
