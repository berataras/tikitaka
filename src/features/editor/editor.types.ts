import type { ReactNode, Ref } from 'react';
import type { IBar, IPattern, TInstrumentKey } from '../../../shared/pattern.types';
import type { IStepRange } from '../../audio/audio.types';
import type { TKey, TTranslate } from '../../i18n/i18n.types';

export type TBarAction = 'dup' | 'clear' | 'del';

export type TRowKey = TInstrumentKey | 'sticking';

export interface IRamp {
  on: boolean;
  start: number | null;
  target: number | null;
  step: number;
  every: number;
}

export interface IRampPlan {
  start: number;
  target: number;
  step: number;
  every: number;
}

export interface IRampField {
  key: keyof IRampPlan;
  label: TKey;
  min: number;
  max: number;
}

export interface IRampPopoverProps {
  ramp: IRamp;
  plan: IRampPlan;
  disabled: boolean;
  onChange: (patch: Partial<IRamp>) => void;
}

export interface IEditorUi {
  sideHidden: boolean;
  cursor: boolean;
  countIn: boolean;
  follow: boolean;
  ramp: IRamp;
}

export type TLoopEdge = 'from' | 'to';

export interface ILoopState extends IStepRange {
  n: number;
}

export interface IRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ILoopGeo {
  boxes: IRect[];
  start: IRect;
  end: IRect;
}

export interface INotationLoopProps {
  geo: ILoopGeo;
  onDrag: (edge: TLoopEdge, x: number, y: number) => void;
  onNudge: (edge: TLoopEdge, delta: number) => void;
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

export interface IPlaybackOptions {
  cur: IPattern | null;
  loop: boolean;
  clickOn: boolean;
  countIn: boolean;
  range: IStepRange | null;
  ramp: IRampPlan | null;
  open: boolean;
}

export interface IGridBarProps {
  bar: IBar;
  index: number;
  stepCount: number;
  spb: number;
  playhead: number;
  inFrom: number;
  inTo: number;
  canDelete: boolean;
  t: TTranslate;
  onAction: (bar: number, act: TBarAction) => void;
}

export interface IStepGridProps {
  pattern: IPattern;
  playhead: number;
  playing: boolean;
  range: IStepRange | null;
  onEditStart: () => void;
  onPaint: (next: IPattern) => void;
  onCommit: () => void;
  onBarAction: (bar: number, act: TBarAction) => void;
  onAddBar: () => void;
  ref: Ref<IStepGridHandle>;
}

export interface ITransportProps {
  playing: boolean;
  countdown: number;
  countIn: boolean;
  barLoop: boolean;
  barLoopDisabled: boolean;
  ramp: IRamp;
  rampPlan: IRampPlan;
  tempoLocked: boolean;
  bpm: number;
  beats: number;
  spb: number;
  loop: boolean;
  clickOn: boolean;
  showNotation: boolean;
  cursorOn: boolean;
  follow: boolean;
  onTogglePlay: () => void;
  onCountIn: () => void;
  onBarLoop: () => void;
  onRamp: (patch: Partial<IRamp>) => void;
  onBpm: (bpm: number) => number;
  onBeats: (beats: number) => void;
  onDivision: (spb: number) => void;
  onLoop: () => void;
  onClick: () => void;
  onNotation: () => void;
  onCursor: () => void;
  onFollow: () => void;
  compact: boolean;
  actions: ReactNode;
  optionsOpen: boolean;
  onOptions: (open: boolean) => void;
}

export interface IEditorHeaderProps {
  name: string;
  actions: ReactNode;
  onShowSide: () => void;
  onRename: (name: string) => void;
}

export interface IEditorActionsProps {
  name: string;
  canUndo: boolean;
  canRedo: boolean;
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
  onMove: (from: number, to: number) => void;
  onDup: (i: number) => void;
  onDel: (i: number) => void;
}

export interface IPendingMove {
  from: number;
  to: number;
  rects: DOMRect[];
}

export interface IArrangeModalProps {
  open: boolean;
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
  follow: boolean;
  playhead: number;
  range: IStepRange | null;
  onFollow: (top: number, bottom: number) => void;
  onSeek: (step: number) => void;
  onPickBar: (bar: number) => void;
  onRange: (range: IStepRange) => void;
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
  onCollapse: () => void;
}
