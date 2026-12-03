import { useEffect, useRef, type ChangeEvent } from 'react';
import { Button } from '@mantine/core';
import { IconDeviceFloppy, IconUpload } from '@tabler/icons-react';
import { Editor, Tldraw, getSnapshot, loadSnapshot } from 'tldraw';
import 'tldraw/tldraw.css';
import { useI18n } from '../i18n';

interface Props {
  initialData: string;
  theme: 'light' | 'dark';
  onSave: (data: string) => void;
}

export default function DiagramEditor({ initialData, theme, onSave }: Props) {
  const { t } = useI18n();
  const editorRef = useRef<Editor | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const onSaveRef = useRef(onSave);
  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  const save = () => {
    if (editorRef.current) {
      onSaveRef.current(JSON.stringify(getSnapshot(editorRef.current.store)));
    }
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        if (editorRef.current) loadSnapshot(editorRef.current.store, data);
      } catch {
        // ignore invalid file
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: 'calc(100vh - 160px)',
        minHeight: 480,
        width: '100%',
        borderRadius: 8,
        overflow: 'hidden',
        border: '1px solid var(--tf-border)',
        background: 'var(--tf-panel)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 8,
          padding: '8px 12px',
          borderBottom: '1px solid var(--tf-border)',
        }}
      >
        <Button
          size="xs"
          variant="default"
          leftSection={<IconUpload size={14} />}
          onClick={() => fileInputRef.current?.click()}
        >
          {t('diagrams.importAction')}
        </Button>
        <Button size="xs" leftSection={<IconDeviceFloppy size={14} />} onClick={save}>
          {t('diagrams.saveAction')}
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.tldr,application/json"
        style={{ display: 'none' }}
        onChange={handleFile}
      />

      <div style={{ flex: 1, minHeight: 0 }}>
        <Tldraw
          colorScheme={theme}
          onMount={(editor) => {
            editorRef.current = editor;
            try {
              const snap = JSON.parse(initialData);
              if (snap && typeof snap === 'object' && Object.keys(snap).length > 0) {
                loadSnapshot(editor.store, snap);
              }
            } catch {
              // malformed or empty data — start fresh
            }
          }}
          overrides={{
            actions(editor, actions) {
              return {
                ...actions,
                'save-diagram': {
                  id: 'save-diagram',
                  label: t('diagrams.saveAction'),
                  kbd: '$s',
                  onSelect: () => onSaveRef.current(JSON.stringify(getSnapshot(editor.store))),
                },
              };
            },
          }}
        />
      </div>
    </div>
  );
}
