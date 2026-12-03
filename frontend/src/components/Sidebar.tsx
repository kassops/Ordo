import { useState } from 'react';
import {
  ActionIcon,
  Button,
  Divider,
  Group,
  Menu,
  Modal,
  NavLink,
  ScrollArea,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconPlus,
  IconFolder,
  IconHome,
  IconTicket,
  IconSchema,
  IconDots,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react';
import { Project, View } from '../types';
import { useI18n } from '../i18n';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  projects: Project[];
  view: View;
  selectedId: number | null;
  onNavigate: (view: View, id?: number) => void;
  onCreate: (name: string) => Promise<void>;
  onRename: (id: number, name: string) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function Sidebar({
  projects,
  view,
  selectedId,
  onNavigate,
  onCreate,
  onRename,
  onDelete,
}: Props) {
  const { t } = useI18n();
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const [renameTarget, setRenameTarget] = useState<Project | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openCreate = () => {
    setName('');
    setCreateOpen(true);
  };

  const submit = async () => {
    const n = name.trim();
    if (!n || busy) return;
    setBusy(true);
    try {
      await onCreate(n);
      setCreateOpen(false);
    } finally {
      setBusy(false);
    }
  };

  const openRename = (p: Project) => {
    setRenameTarget(p);
    setRenameValue(p.name);
  };

  const submitRename = async () => {
    const n = renameValue.trim();
    if (!renameTarget || !n || renameBusy) return;
    setRenameBusy(true);
    try {
      await onRename(renameTarget.id, n);
      setRenameTarget(null);
    } finally {
      setRenameBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <Stack gap={4} h="100%" p="sm">
        <NavLink
          label={t('nav.home')}
          leftSection={<IconHome size={16} opacity={0.7} />}
          active={view === 'home'}
          onClick={() => onNavigate('home')}
        />
        <NavLink
          label={t('nav.allTickets')}
          leftSection={<IconTicket size={16} opacity={0.7} />}
          active={view === 'tickets'}
          onClick={() => onNavigate('tickets')}
        />
        <NavLink
          label={t('nav.diagrams')}
          leftSection={<IconSchema size={16} opacity={0.7} />}
          active={view === 'diagrams'}
          onClick={() => onNavigate('diagrams')}
        />

        <Divider my={8} />

        <Group justify="space-between" px={8} mb={4}>
          <Text size="xs" fw={600} c="dimmed" tt="uppercase" style={{ letterSpacing: '0.06em' }}>
            {t('nav.projects')}
          </Text>
          <Text size="xs" c="dimmed">
            {projects.length}
          </Text>
        </Group>

        <Button
          variant="light"
          color="blue"
          fullWidth
          justify="space-between"
          leftSection={<IconPlus size={16} />}
          onClick={openCreate}
          mb={4}
        >
          {t('nav.createProject')}
        </Button>

        <ScrollArea style={{ flex: 1 }}>
          <Stack gap={2}>
            {projects.map((p) => (
              <NavLink
                key={p.id}
                label={p.name}
                leftSection={<IconFolder size={16} opacity={0.7} />}
                active={view === 'project' && p.id === selectedId}
                onClick={() => onNavigate('project', p.id)}
                rightSection={
                  <Menu shadow="md" width={160} position="bottom-end" withinPortal>
                    <Menu.Target>
                      <ActionIcon
                        size="sm"
                        variant="subtle"
                        color="gray"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={t('nav.optionsProject')}
                      >
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => openRename(p)}
                      >
                        {t('nav.rename')}
                      </Menu.Item>
                      <Menu.Item
                        leftSection={<IconTrash size={14} />}
                        color="red"
                        onClick={() => setDeleteTarget(p)}
                      >
                        {t('nav.delete')}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                }
              />
            ))}
            {projects.length === 0 && (
              <Text size="sm" c="dimmed" px={8} py={8}>
                {t('nav.noProjects')}
              </Text>
            )}
          </Stack>
        </ScrollArea>
      </Stack>

      <Modal
        opened={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t('nav.createProject')}
        centered
      >
        <TextInput
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          data-autofocus
          placeholder={t('nav.newProject')}
        />
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setCreateOpen(false)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit} loading={busy}>
            {t('common.create')}
          </Button>
        </Group>
      </Modal>

      <Modal
        opened={renameTarget != null}
        onClose={() => setRenameTarget(null)}
        title={t('nav.renameProject')}
        centered
      >
        <TextInput
          value={renameValue}
          onChange={(e) => setRenameValue(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitRename()}
          data-autofocus
          placeholder={t('nav.newProject')}
        />
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setRenameTarget(null)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submitRename} loading={renameBusy}>
            {t('common.save')}
          </Button>
        </Group>
      </Modal>

      <ConfirmDialog
        opened={deleteTarget != null}
        onClose={() => setDeleteTarget(null)}
        title={t('confirm.deleteProject.title')}
        message={t('confirm.deleteProject.message', { name: deleteTarget?.name ?? '' })}
        loading={deleteBusy}
        onConfirm={confirmDelete}
      />
    </>
  );
}
