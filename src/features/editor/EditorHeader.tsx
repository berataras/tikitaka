import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nProvider';
import { SidebarShowIcon } from './icons';
import type { IEditorHeaderProps } from './editor.types';

export function EditorHeader({ name, canUndo, canRedo, onShowSide, onRename, onArrange, onUndo, onRedo, onClear, onDelete }: IEditorHeaderProps) {
  const { t } = useI18n();
  const untitled = t('editor.untitled');
  const [text, setText] = useState(name);
  const [synced, setSynced] = useState({ name, untitled });
  const [confirm, setConfirm] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { setConfirm(false); }, [t]);
  useEffect(() => () => clearTimeout(confirmTimer.current), []);

  if (synced.name !== name || synced.untitled !== untitled) {
    setSynced({ name, untitled });
    if ((text || untitled) !== name) setText(name);
  }

  function remove() {
    clearTimeout(confirmTimer.current);
    if (!confirm) {
      setConfirm(true);
      confirmTimer.current = setTimeout(() => setConfirm(false), 2500);
      return;
    }
    setConfirm(false);
    onDelete();
  }

  return (
    <header className="pe-head">
      <button className="icon-btn" id="peSideShow" title={t('editor.showSidebar')} onClick={onShowSide}><SidebarShowIcon /></button>
      <input
        className="pe-name"
        spellCheck={false}
        maxLength={60}
        value={text}
        onChange={(e) => { setText(e.target.value); onRename(e.target.value || untitled); }}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
      <div className="pe-actions">
        <button className="accent" title={t('editor.arrangeTitle')} onClick={onArrange}>{t('editor.arrange')}</button>
        <button title={t('editor.undoTitle')} disabled={!canUndo} onClick={onUndo}>{t('editor.undo')}</button>
        <button title={t('editor.redoTitle')} disabled={!canRedo} onClick={onRedo}>{t('editor.redo')}</button>
        <button onClick={onClear}>{t('editor.clear')}</button>
        <button className={clsx('danger', { confirm })} onClick={remove}>{t(confirm ? 'editor.deleteConfirm' : 'editor.delete')}</button>
      </div>
    </header>
  );
}
