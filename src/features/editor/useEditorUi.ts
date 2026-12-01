import { useState } from 'react';
import { isRecord } from '../../../shared/pattern-core';
import type { IEditorUi, IRamp } from './editor.types';

const UI_KEY = 'tikitaka-editor-ui';
const RAMP: IRamp = { on: false, start: null, target: null, step: 5, every: 2 };

const numOr = <T,>(v: unknown, fallback: T) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);

function readRamp(v: unknown): IRamp {
  if (!isRecord(v)) return RAMP;
  return { on: v.on === true, start: numOr(v.start, null), target: numOr(v.target, null), step: numOr(v.step, RAMP.step), every: numOr(v.every, RAMP.every) };
}

function readUi(): IEditorUi {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(UI_KEY) ?? 'null');
    const s = isRecord(saved) ? saved : {};
    return { sideHidden: s.sideHidden === true, cursor: s.cursor !== false, countIn: s.countIn === true, follow: s.follow !== false, ramp: readRamp(s.ramp) };
  } catch {
    return { sideHidden: false, cursor: true, countIn: false, follow: true, ramp: RAMP };
  }
}

export function useEditorUi(onChange: () => void) {
  const [ui, setUi] = useState(readUi);

  const updateUi = (patch: Partial<IEditorUi>) => {
    const next = { ...ui, ...patch };
    setUi(next);
    try { localStorage.setItem(UI_KEY, JSON.stringify(next)); } catch {}
    onChange();
  };

  return { ui, updateUi };
}
