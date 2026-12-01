import { AlertDialog } from '@base-ui/react/alert-dialog';
import { ArrowLeftRight, Eraser, Redo2, Trash2, Undo2 } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import type { IEditorActionsProps } from './editor.types';

export function EditorActions({ name, canUndo, canRedo, onArrange, onUndo, onRedo, onClear, onDelete }: IEditorActionsProps) {
  const { t } = useI18n();

  return (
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
  );
}
