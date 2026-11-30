import { Popover } from '@base-ui/react/popover';
import { clsx } from 'clsx';
import { LIMITS } from '../../../shared/pattern-core';
import { useI18n } from '../../i18n/I18nProvider';
import { TrendingUp } from 'lucide-react';
import type { IRamp, IRampField, IRampPopoverProps } from './editor.types';

const FIELDS: IRampField[] = [
  { key: 'start', label: 'editor.rampStart', min: LIMITS.bpm[0], max: LIMITS.bpm[1] },
  { key: 'target', label: 'editor.rampTarget', min: LIMITS.bpm[0], max: LIMITS.bpm[1] },
  { key: 'step', label: 'editor.rampStep', min: 1, max: 50 },
  { key: 'every', label: 'editor.rampEvery', min: 1, max: 32 },
];

export function RampPopover({ ramp, plan, disabled, onChange }: IRampPopoverProps) {
  const { t } = useI18n();
  const title = t(disabled ? 'editor.rampNeedsLoop' : 'editor.ramp');

  return (
    <Popover.Root>
      <Popover.Trigger className={clsx('pe-icon-pill', { active: ramp.on && !disabled })} disabled={disabled} title={title} aria-label={title}>
        <TrendingUp className="ico" strokeWidth={1.75} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="start" className="pe-popover-pos">
          <Popover.Popup className="pe-popover">
            <div className="pe-popover-head">
              <Popover.Title render={<h3 />}>{t('editor.rampOn')}</Popover.Title>
              <label className="switch">
                <input type="checkbox" checked={ramp.on} onChange={(e) => onChange({ on: e.target.checked })} />
                <span />
              </label>
            </div>
            <p className="hint">{t('editor.rampHint')}</p>
            <div className="fields">
              {FIELDS.map(({ key, label, min, max }) => (
                <label key={key}>
                  {t(label)}
                  <input
                    type="number"
                    min={min}
                    max={max}
                    defaultValue={plan[key]}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isFinite(v)) return;
                      const patch: Partial<IRamp> = {};
                      patch[key] = Math.min(max, Math.max(min, v));
                      onChange(patch);
                    }}
                    onBlur={(e) => {
                      const v = parseInt(e.target.value, 10);
                      e.target.value = String(Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : plan[key]);
                    }}
                  />
                </label>
              ))}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
