import { useState } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import type { IEditorHeaderProps } from './editor.types';

export function EditorHeader({ name, actions, onShowSide, onRename }: IEditorHeaderProps) {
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
      {actions}
    </header>
  );
}
