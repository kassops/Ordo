import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Button,
  Center,
  Group,
  Loader,
  Menu,
  Modal,
  Paper,
  Stack,
  Text,
  TextInput,
  Title,
  useComputedColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconArrowLeft,
  IconDots,
  IconPencil,
  IconPlus,
  IconSchema,
  IconTrash,
} from '@tabler/icons-react';
import { api } from '../api';
import { Diagram } from '../types';
import { useI18n } from '../i18n';
import { truncate } from '../format';
import DiagramEditor from './DiagramEditor';
import EmptyState from './EmptyState';
import ConfirmDialog from './ConfirmDialog';
import ErrorState from './ErrorState';

interface Props {
  openDiagramId?: number | null;
  onDiagramConsumed?: () => void;
}

export default function DiagramsView({ openDiagramId = null, onDiagramConsumed }: Props) {
  const { t } = useI18n();
  const computedScheme = useComputedColorScheme('light');
  const theme: 'light' | 'dark' = computedScheme === 'dark' ? 'dark' : 'light';

  const [diagrams, setDiagrams] = useState<Diagram[]>([]);
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [selected, setSelected] = useState<Diagram | null>(null);

  const [renameTarget, setRenameTarget] = useState<Diagram | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Diagram | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = async () => {
    setLoadError(false);
    try {
      const list = await api.listDiagrams();
      setDiagrams(list);
      if (openDiagramId != null) {
        const target = list.find((d) => d.id === openDiagramId);
        if (target) {
          setSelected(target);
          onDiagramConsumed?.();
        }
      }
      setLoading(false);
    } catch {
      setLoadError(true);
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    const n = newName.trim();
    if (!n || busy) return;
    setBusy(true);
    try {
      const d = await api.createDiagram(n);
      setNewName('');
      await load();
      setSelected(d);
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async (data: string) => {
    if (!selected) return;
    try {
      const updated = await api.updateDiagram(selected.id, { data });
      setSelected(updated);
      await load();
      notifications.show({ title: t('diagrams.saved'), message: t('diagrams.savedMessage'), color: 'green' });
    } catch (e) {
      notifications.show({ title: t('diagrams.saveError'), message: String(e), color: 'red' });
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await api.deleteDiagram(deleteTarget.id);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      await load();
    } finally {
      setDeleteBusy(false);
    }
  };

  const submitRename = async () => {
    const n = renameValue.trim();
    if (!renameTarget || !n) return;
    await api.updateDiagram(renameTarget.id, { name: n });
    setRenameTarget(null);
    await load();
  };

  if (selected) {
    return (
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap="xs">
            <ActionIcon variant="subtle" onClick={() => setSelected(null)} aria-label={t('diagrams.back')}>
              <IconArrowLeft size={18} />
            </ActionIcon>
            <Title order={3} style={{ letterSpacing: '-0.01em' }}>
              {selected.name}
            </Title>
          </Group>
        </Group>
        <DiagramEditor key={selected.id} initialData={selected.data} theme={theme} onSave={handleSave} />
      </Stack>
    );
  }

  return (
    <Stack gap="lg">
      <div>
        <Title order={3} style={{ letterSpacing: '-0.01em' }}>
          {t('diagrams.title')}
        </Title>
        <Text size="sm" c="dimmed" mt={4}>
          {t('diagrams.count', { count: diagrams.length })}
        </Text>
      </div>

      <Group gap="xs" wrap="nowrap">
        <TextInput
          placeholder={t('diagrams.new')}
          value={newName}
          onChange={(e) => setNewName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          style={{ flex: 1, maxWidth: 400 }}
        />
        <Button variant="light" leftSection={<IconPlus size={16} />} onClick={create} loading={busy}>
          {t('common.create')}
        </Button>
      </Group>

      {loading ? (
        <Center py="xl">
          <Loader size="sm" />
        </Center>
      ) : loadError ? (
        <ErrorState title={t('error.loadFailed')} retryLabel={t('error.retry')} onRetry={load} />
      ) : diagrams.length === 0 ? (
        <EmptyState
          icon={<IconSchema size={22} />}
          title={t('diagrams.empty.title')}
          description={t('diagrams.empty.description')}
        />
      ) : (
        <Stack gap="xs">
          {diagrams.map((d) => (
            <Paper
              key={d.id}
              radius="md"
              p="sm"
              className="tf-card"
              role="button"
              tabIndex={0}
              onClick={() => setSelected(d)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelected(d);
                }
              }}
              style={{
                background: 'var(--tf-card)',
                border: '1px solid var(--tf-border)',
                cursor: 'pointer',
              }}
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap="xs" wrap="nowrap">
                  <IconSchema size={16} opacity={0.6} />
                  <Text fw={600} size="sm" title={d.name}>
                    {truncate(d.name)}
                  </Text>
                </Group>
                <Group gap={6} wrap="nowrap">
                  <Text size="xs" c="dimmed">
                    {d.updated_at.slice(0, 10)}
                  </Text>
                  <Menu shadow="md" width={160} position="bottom-end" withinPortal>
                    <Menu.Target>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="gray"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={t('diagrams.options')}
                      >
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => {
                          setRenameTarget(d);
                          setRenameValue(d.name);
                        }}
                      >
                        {t('nav.rename')}
                      </Menu.Item>
                      <Menu.Item
                        leftSection={<IconTrash size={14} />}
                        color="red"
                        onClick={() => setDeleteTarget(d)}
                      >
                        {t('nav.delete')}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>
              </Group>
            </Paper>
          ))}
        </Stack>
      )}

      <Modal
        opened={renameTarget != null}
        onClose={() => setRenameTarget(null)}
        title={t('diagrams.rename')}
        centered
      >
        <TextInput
          value={renameValue}
          onChange={(e) => setRenameValue(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitRename()}
          data-autofocus
          placeholder={t('diagrams.new')}
        />
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setRenameTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submitRename}>{t('common.save')}</Button>
        </Group>
      </Modal>

      <ConfirmDialog
        opened={deleteTarget != null}
        onClose={() => setDeleteTarget(null)}
        title={t('diagrams.confirmDelete.title')}
        message={t('diagrams.confirmDelete.message', { name: deleteTarget?.name ?? '' })}
        loading={deleteBusy}
        onConfirm={remove}
      />
    </Stack>
  );
}
