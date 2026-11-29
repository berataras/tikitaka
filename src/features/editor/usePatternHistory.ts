import { useCallback, useMemo, useRef, useState } from 'react';
import type { IPattern } from '../../../shared/pattern.types';
import type { TPatternContent } from '../../patterns/patterns.types';

const LIMIT = 200;
const snap = ({ beats, spb, bars }: IPattern): TPatternContent => ({ beats, spb, bars });

export function usePatternHistory() {
  const undoStack = useRef<TPatternContent[]>([]);
  const redoStack = useRef<TPatternContent[]>([]);
  const [sizes, setSizes] = useState({ undo: 0, redo: 0 });

  const sync = useCallback(() => setSizes({ undo: undoStack.current.length, redo: redoStack.current.length }), []);

  const push = useCallback((p: IPattern) => {
    undoStack.current.push(snap(p));
    if (undoStack.current.length > LIMIT) undoStack.current.shift();
    redoStack.current = [];
    sync();
  }, [sync]);

  const step = useCallback((from: TPatternContent[], to: TPatternContent[], p: IPattern) => {
    const prev = from.pop();
    if (!prev) return null;
    to.push(snap(p));
    sync();
    return prev;
  }, [sync]);

  const undo = useCallback((p: IPattern) => step(undoStack.current, redoStack.current, p), [step]);
  const redo = useCallback((p: IPattern) => step(redoStack.current, undoStack.current, p), [step]);

  const reset = useCallback(() => {
    undoStack.current = [];
    redoStack.current = [];
    sync();
  }, [sync]);

  return useMemo(() => ({ canUndo: sizes.undo > 0, canRedo: sizes.redo > 0, push, undo, redo, reset }), [sizes, push, undo, redo, reset]);
}
