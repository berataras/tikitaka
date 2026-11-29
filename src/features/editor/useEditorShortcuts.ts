import { useEffect } from 'react';
import type { IEditorShortcuts } from './editor.types';

export function useEditorShortcuts({ open, arrangeOpen, expanded, onTogglePlay, onUndo, onRedo, onCloseArrange, onCollapse }: IEditorShortcuts) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target;
      const typing = target instanceof HTMLInputElement || target instanceof HTMLSelectElement;
      if (e.key === 'Escape') {
        if (typing) target.blur();
        else if (arrangeOpen) onCloseArrange();
        else if (expanded) onCollapse();
        return;
      }
      if (typing) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (e.code === 'Space') { e.preventDefault(); onTogglePlay(); }
      else if (mod && key === 'z') { e.preventDefault(); if (e.shiftKey) onRedo(); else onUndo(); }
      else if (mod && key === 'y') { e.preventDefault(); onRedo(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, arrangeOpen, expanded, onTogglePlay, onUndo, onRedo, onCloseArrange, onCollapse]);
}
