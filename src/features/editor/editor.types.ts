import type { Ref } from 'react';
import type { IBar, IPattern, TInstrumentKey } from '../../../shared/pattern.types';
import type { TTranslate } from '../../i18n/i18n.types';

export type TBarAction = 'dup' | 'clear' | 'del';

export type TRowKey = TInstrumentKey | 'sticking';

export interface IEditorUi {
  sideHidden: boolean;
  cursor: boolean;
}

export interface ICell {
  key: TRowKey;
  bar: number;
  step: number;
}

export interface IPaint {
  key: TInstrumentKey;
  value: string;
}

export interface IStepGridHandle {
  revealBar: (bar: number) => void;
  scrollToEnd: () => void;
}

export interface IDropTarget {
  i: number;
  before: boolean;
}

export interface IPlaybackOptions {
  cur: IPattern | null;
  loop: boolean;
  clickOn: boolean;
  open: boolean;
}

export interface IGridBarProps {
  bar: IBar;
  index: number;
  stepCount: number;
  spb: number;
  playhead: number;
  canDelete: boolean;
  t: TTranslate;
  onAction: (bar: number, act: TBarAction) => void;
}

export interface IStepGridProps {
  pattern: IPattern;
  playhead: number;
  playing: boolean;
  onEditStart: () => void;
  onPaint: (next: IPattern) => void;
  onCommit: () => void;
  onBarAction: (bar: number, act: TBarAction) => void;
  onAddBar: () => void;
  ref: Ref<IStepGridHandle>;
}

export interface ITransportProps {
  playing: boolean;
  bpm: number;
  beats: number;
  spb: number;
  loop: boolean;
  clickOn: boolean;
  showNotation: boolean;
  cursorOn: boolean;
  onTogglePlay: () => void;
  onBpm: (bpm: number) => number;
  onBeats: (beats: number) => void;
  onDivision: (spb: number) => void;
  onLoop: () => void;
  onClick: () => void;
  onNotation: () => void;
  onCursor: () => void;
}

export interface IEditorHeaderProps {
  name: string;
  canUndo: boolean;
  canRedo: boolean;
  onShowSide: () => void;
  onRename: (name: string) => void;
  onArrange: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onDelete: () => void;
}

export interface IArrangeCardProps {
  bar: IBar;
  i: number;
  last: number;
  beats: number;
  spb: number;
  drop: 'before' | 'after' | null;
  dragging: boolean;
  onMove: (from: number, to: number) => void;
  onDup: (i: number) => void;
  onDel: (i: number) => void;
}

export interface IArrangeModalProps {
  pattern: IPattern;
  onMove: (from: number, to: number) => void;
  onDup: (i: number) => void;
  onDel: (i: number) => void;
  onClose: () => void;
}

export interface INotationProps {
  pattern: IPattern;
  version: number;
  visible: boolean;
  expanded: boolean;
  cursorOn: boolean;
  playhead: number;
  onSeek: (step: number) => void;
  onToggleExpand: () => void;
}

export interface IPatternListProps {
  items: IPattern[];
  activeId: string;
  onSelect: (p: IPattern) => void;
  onNew: () => void;
  onDuplicate: () => void;
  onHide: () => void;
}

export interface IEditorShortcuts {
  open: boolean;
  arrangeOpen: boolean;
  expanded: boolean;
  onTogglePlay: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCloseArrange: () => void;
  onCollapse: () => void;
}
