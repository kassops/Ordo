import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Collapse,
  Group,
  Menu,
  Modal,
  Paper,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconCalendarEvent,
  IconChevronDown,
  IconPlus,
  IconDots,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react';
import { api } from '../api';
import { Sprint } from '../types';
import { useI18n } from '../i18n';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  projectId: number;
  sprints: Sprint[];
  sprintFilter: number | null;
  setSprintFilter: (id: number | null) => void;
  onReload: () => Promise<void>;
}

export default function SprintsSection({
  projectId,
  sprints,
  sprintFilter,
  setSprintFilter,
  onReload,
}: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const [renameTarget, setRenameTarget] = useState<Sprint | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Sprint | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const add = async () => {
    const n = name.trim();
    if (!n) return;
    await api.createSprint(projectId, n);
    setName('');
    await onReload();
  };

  const activate = async (id: number) => {
    await api.activateSprint(id);
    await onReload();
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await api.deleteSprint(deleteTarget.id);
      if (sprintFilter === deleteTarget.id) setSprintFilter(null);
      setDeleteTarget(null);
      await onReload();
    } finally {
      setDeleteBusy(false);
    }
  };

  const submitRename = async () => {
    const n = renameValue.trim();
    if (!renameTarget || !n || renameBusy) return;
    setRenameBusy(true);
    try {
      await api.updateSprint(renameTarget.id, n);
      setRenameTarget(null);
      await onReload();
    } finally {
      setRenameBusy(false);
    }
  };

  const activeSprint = sprints.find((s) => s.is_active);

  return (
    <>
      <Paper withBorder p="md" style={{ background: 'var(--tf-panel)', boxShadow: 'var(--tf-shadow-sm)' }}>
        <Group
          justify="space-between"
          wrap="nowrap"
          style={{ cursor: 'pointer' }}
          onClick={() => setOpen((o) => !o)}
        >
          <Group gap={8} wrap="nowrap">
            <IconCalendarEvent size={16} opacity={0.7} />
            <Text fw={600} size="sm">
              {t('sprints.title')}
            </Text>
            <Badge variant="light" size="sm" radius="sm">
              {sprints.length}
            </Badge>
            {activeSprint && (
              <Badge size="sm" radius="sm" color="blue" variant="dot">
                {activeSprint.name}
              </Badge>
            )}
          </Group>
          <IconChevronDown
            size={16}
            style={{ transition: 'transform 150ms', transform: open ? 'rotate(180deg)' : 'none' }}
          />
        </Group>

        <Collapse in={open}>
          <Stack gap="xs" mt="md">
            {sprints.length === 0 && (
              <Text size="sm" c="dimmed">
                {t('sprints.empty')}
              </Text>
            )}

            {sprints.map((s) => (
              <Group key={s.id} justify="space-between" wrap="nowrap">
                <Group gap={8}>
                  <Text size="sm">{s.name}</Text>
                  {s.is_active && (
                    <Badge size="xs" color="blue" variant="light" radius="sm">
                      {t('sprints.active')}
                    </Badge>
                  )}
                </Group>
                <Group gap={6}>
                  {!s.is_active && (
                    <Button size="xs" variant="subtle" onClick={() => activate(s.id)}>
                      {t('sprints.activate')}
                    </Button>
                  )}
                  <Menu shadow="md" width={160} position="bottom-end" withinPortal>
                    <Menu.Target>
                      <ActionIcon size="sm" variant="subtle" color="gray" aria-label="Opções da sprint">
                        <IconDots size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<IconPencil size={14} />}
                        onClick={() => {
                          setRenameTarget(s);
                          setRenameValue(s.name);
                        }}
                      >
                        {t('nav.rename')}
                      </Menu.Item>
                      <Menu.Item
                        leftSection={<IconTrash size={14} />}
                        color="red"
                        onClick={() => setDeleteTarget(s)}
                      >
                        {t('nav.delete')}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </Group>
              </Group>
            ))}

            <Group gap="xs" wrap="nowrap">
              <TextInput
                size="xs"
                placeholder={t('sprints.placeholder')}
                value={name}
                onChange={(e) => setName(e.currentTarget.value)}
                onKeyDown={(e) => e.key === 'Enter' && add()}
                style={{ flex: 1 }}
              />
              <Button size="xs" variant="light" leftSection={<IconPlus size={14} />} onClick={add}>
                {t('common.add')}
              </Button>
            </Group>
          </Stack>
        </Collapse>
      </Paper>

      <Modal
        opened={renameTarget != null}
        onClose={() => setRenameTarget(null)}
        title={t('sprints.rename')}
        centered
      >
        <TextInput
          value={renameValue}
          onChange={(e) => setRenameValue(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitRename()}
          data-autofocus
          placeholder={t('sprints.placeholder')}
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
        title={t('sprints.confirmDelete.title')}
        message={t('sprints.confirmDelete.message', { name: deleteTarget?.name ?? '' })}
        loading={deleteBusy}
        onConfirm={remove}
      />
    </>
  );
}
