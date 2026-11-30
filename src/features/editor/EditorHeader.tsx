import { useState } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { ArrowLeftRight, Eraser, PanelLeftOpen, Redo2, Trash2, Undo2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import type { IEditorHeaderProps } from './editor.types';

export function EditorHeader({ name, canUndo, canRedo, onShowSide, onRename, onArrange, onUndo, onRedo, onClear, onDelete }: IEditorHeaderProps) {
  const { t } = useI18n();
  const untitled = t('editor.untitled');
  const [text, setText] = useState(name);
  const [synced, setSynced] = useState({ name, untitled });

  if (synced.name !== name || synced.untitled !== untitled) {
    setSynced({ name, untitled });
    if ((text || untitled) !== name) setText(name);
  }

  return (
    <header className="pe-head">
      <button className="icon-btn" id="peSideShow" title={t('editor.showSidebar')} onClick={onShowSide}><PanelLeftOpen className="ico" strokeWidth={1.75} /></button>
      <input
        className="pe-name"
        spellCheck={false}
        maxLength={60}
        value={text}
        onChange={(e) => { setText(e.target.value); onRename(e.target.value || untitled); }}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
      <div className="pe-actions">
        <button title={t('editor.arrangeTitle')} aria-label={t('editor.arrange')} onClick={onArrange}><ArrowLeftRight className="ico" strokeWidth={1.75} /></button>
        <button title={t('editor.undoTitle')} aria-label={t('editor.undo')} disabled={!canUndo} onClick={onUndo}><Undo2 className="ico" strokeWidth={1.75} /></button>
        <button title={t('editor.redoTitle')} aria-label={t('editor.redo')} disabled={!canRedo} onClick={onRedo}><Redo2 className="ico" strokeWidth={1.75} /></button>
        <button title={t('editor.clearTitle')} aria-label={t('editor.clear')} onClick={onClear}><Eraser className="ico" strokeWidth={1.75} /></button>
        <AlertDialog.Root>
          <AlertDialog.Trigger className="danger" title={t('editor.deleteTitle')} aria-label={t('editor.deleteTitle')}>
            <Trash2 className="ico" strokeWidth={1.75} />
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop className="pe-modal-backdrop" />
            <AlertDialog.Popup className="pe-alert">
              <AlertDialog.Title render={<h2 />}>{t('editor.deleteConfirm')}</AlertDialog.Title>
              <AlertDialog.Description className="hint">{t('editor.deleteBody', { name })}</AlertDialog.Description>
              <div className="pe-alert-actions">
                <AlertDialog.Close>{t('editor.cancel')}</AlertDialog.Close>
                <AlertDialog.Close className="danger" onClick={onDelete}>{t('editor.delete')}</AlertDialog.Close>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </div>
    </header>
  );
}
