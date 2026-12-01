import type { RefObject } from 'react';
import type { TView } from '../../app.types';
import type { TBeatState, TSound } from '../../audio/audio.types';
import type { TKey } from '../../i18n/i18n.types';

export type TBeatView = 'bars' | 'numbers';

export interface IMetronomeSettings {
  bpm: number;
  beats: number;
  sub: number;
  sound: TSound;
  volume: number;
  beatStates: TBeatState[];
  view: TBeatView;
  genre: string;
  grooveIdx: number;
}

export interface ITrainer {
  ttOn: boolean;
  ttStart: string;
  ttEnd: string;
  ttStep: string;
  ttBars: string;
  gapOn: boolean;
  gapPlay: string;
  gapMute: string;
}

export type TTrainerField = 'ttStart' | 'ttEnd' | 'ttStep' | 'ttBars' | 'gapPlay' | 'gapMute';

export interface ITrainerField {
  field: TTrainerField;
  label: TKey;
  min: number;
  max: number;
}

export interface IMetronomeViewProps {
  view: TView;
  onOpenEditor: () => void;
}

export interface ITempoControlsProps {
  bpm: number;
  onTap: () => void;
  tapRef: RefObject<HTMLButtonElement | null>;
}

export interface IMetronomeSettingsProps {
  settings: IMetronomeSettings;
  onClose?: () => void;
}

export interface IBackingGrooveProps {
  settings: IMetronomeSettings;
  editorOpen: boolean;
  on: boolean;
  onToggle: (on: boolean) => void;
}

export interface IPracticeToolsProps {
  trainer: ITrainer;
  onChange: (patch: Partial<ITrainer>) => void;
}
