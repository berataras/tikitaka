import { useState } from 'react';
import { isRecord } from '../../../shared/pattern-core';
import type { IEditorUi } from './editor.types';

const UI_KEY = 'tikitaka-editor-ui';

function readUi(): IEditorUi {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(UI_KEY) ?? 'null');
    const s = isRecord(saved) ? saved : {};
    return { sideHidden: s.sideHidden === true, cursor: s.cursor !== false, countIn: s.countIn === true };
  } catch {
    return { sideHidden: false, cursor: true, countIn: false };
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
