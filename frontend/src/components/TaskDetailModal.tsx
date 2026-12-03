import { useEffect, useState } from 'react';
import {
  ActionIcon,
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Select,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import { api } from '../api';
import { fmtDateTime } from '../format';
import { usePriorityOptions } from '../priority';
import { Column, Comment, Label, Sprint, Task } from '../types';
import { useI18n } from '../i18n';
import ConfirmDialog from './ConfirmDialog';

const LABEL_COLORS = ['blue', 'green', 'teal', 'orange', 'violet', 'pink', 'cyan', 'red', 'indigo', 'yellow'];

interface Props {
  task: Task | null;
  opened: boolean;
  onClose: () => void;
  columns: Column[];
  sprints: Sprint[];
  onChanged: () => Promise<void>;
}

export default function TaskDetailModal({
  task,
  opened,
  onClose,
  columns,
  sprints,
  onChanged,
}: Props) {
  const { t } = useI18n();
  const priorityOptions = usePriorityOptions();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [columnId, setColumnId] = useState<string | null>(null);
  const [sprintId, setSprintId] = useState<string | null>(null);
  const [recurrence, setRecurrence] = useState<string | null>('none');
  const [priority, setPriority] = useState<string | null>('none');
  const [dueDate, setDueDate] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const [taskLabels, setTaskLabels] = useState<Label[]>([]);
  const [projectLabels, setProjectLabels] = useState<Label[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newLabel, setNewLabel] = useState('');
  const [newComment, setNewComment] = useState('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description ?? '');
      setColumnId(task.column_id ? String(task.column_id) : null);
      setSprintId(task.sprint_id ? String(task.sprint_id) : null);
      setRecurrence(task.recurrence || 'none');
      setPriority(task.priority || 'none');
      setDueDate(task.due_date ?? '');
      setNewLabel('');
      setNewComment('');
      refreshLabels(task.id, task.project_id);
      refreshComments(task.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [task]);

  const refreshLabels = async (taskId: number, projectId: number) => {
    const [tl, pl] = await Promise.all([api.listTaskLabels(taskId), api.listLabels(projectId)]);
    setTaskLabels(tl);
    setProjectLabels(pl);
  };

  const refreshComments = async (taskId: number) => {
    setComments(await api.listComments(taskId));
  };

  if (!task) return null;

  const availableLabels = projectLabels.filter((pl) => !taskLabels.some((tl) => tl.id === pl.id));

  const addLabel = async (labelId: number) => {
    await api.setTaskLabels(task.id, [...taskLabels.map((l) => l.id), labelId]);
    await refreshLabels(task.id, task.project_id);
  };

  const removeLabel = async (labelId: number) => {
    await api.setTaskLabels(task.id, taskLabels.filter((l) => l.id !== labelId).map((l) => l.id));
    await refreshLabels(task.id, task.project_id);
  };

  const createLabel = async () => {
    const n = newLabel.trim();
    if (!n) return;
    const color = LABEL_COLORS[projectLabels.length % LABEL_COLORS.length];
    const created = await api.createLabel(task.project_id, n, color);
    setNewLabel('');
    await api.setTaskLabels(task.id, [...taskLabels.map((l) => l.id), created.id]);
    await refreshLabels(task.id, task.project_id);
  };

  const addComment = async () => {
    const text = newComment.trim();
    if (!text) return;
    await api.createComment(task.id, text);
    setNewComment('');
    await refreshComments(task.id);
  };

  const deleteComment = async (id: number) => {
    await api.deleteComment(id);
    await refreshComments(task.id);
  };

  const save = async () => {
    await api.updateTask(task.id, {
      title: title.trim() || task.title,
      description: description.trim() || null,
      column_id: columnId ? Number(columnId) : null,
      sprint_id: sprintId ? Number(sprintId) : null,
      recurrence: recurrence ?? 'none',
      priority: priority ?? 'none',
      due_date: dueDate || null,
    });
    await onChanged();
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteTask(task.id);
      setConfirmOpen(false);
      onClose();
      await onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Modal
        opened={opened}
        onClose={onClose}
        title={t('task.titlePrefix', { id: task.id })}
        centered
        size="lg"
      >
        <Stack>
          <TextInput
            label={t('task.title')}
            value={title}
            onChange={(e) => setTitle(e.currentTarget.value)}
            data-autofocus
          />
          <Textarea
            label={t('task.description')}
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
            autosize
            minRows={3}
            maxRows={8}
            placeholder={t('task.noDescription')}
          />
          <Group grow>
            <Select
              label={t('task.column')}
              data={columns.map((c) => ({ value: String(c.id), label: c.name }))}
              value={columnId}
              onChange={setColumnId}
            />
            <Select
              label={t('task.sprint')}
              placeholder={t('task.noSprint')}
              data={sprints.map((s) => ({ value: String(s.id), label: s.name }))}
              value={sprintId}
              onChange={setSprintId}
              clearable
            />
          </Group>
          <Select
            label={t('task.recurrence')}
            data={[
              { value: 'none', label: t('task.recurrence.none') },
              { value: 'daily', label: t('task.recurrence.daily') },
              { value: 'weekly', label: t('task.recurrence.weekly') },
            ]}
            value={recurrence}
            onChange={setRecurrence}
          />
          <Group grow>
            <Select
              label={t('task.priority')}
              data={priorityOptions}
              value={priority}
              onChange={setPriority}
            />
            <TextInput
              label={t('task.dueDate')}
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.currentTarget.value)}
            />
          </Group>

          <Divider label={t('labels.title')} labelPosition="left" mt="sm" />

          {taskLabels.length > 0 ? (
            <Group gap={6}>
              {taskLabels.map((l) => (
                <Badge key={l.id} color={l.color ?? 'gray'} variant="light" size="sm">
                  {l.name}
                  <IconX
                    size={12}
                    style={{ marginLeft: 6, cursor: 'pointer', verticalAlign: 'middle' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      removeLabel(l.id);
                    }}
                    aria-label={t('nav.delete')}
                  />
                </Badge>
              ))}
            </Group>
          ) : (
            <Text size="xs" c="dimmed">
              {t('labels.none')}
            </Text>
          )}

          {availableLabels.length > 0 && (
            <Group gap={6}>
              {availableLabels.map((l) => (
                <Badge
                  key={l.id}
                  color={l.color ?? 'gray'}
                  variant="outline"
                  size="sm"
                  style={{ cursor: 'pointer' }}
                  onClick={() => addLabel(l.id)}
                >
                  + {l.name}
                </Badge>
              ))}
            </Group>
          )}

          <Group gap="xs" wrap="nowrap">
            <TextInput
              size="xs"
              placeholder={t('labels.newPlaceholder')}
              value={newLabel}
              onChange={(e) => setNewLabel(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && createLabel()}
              style={{ flex: 1 }}
            />
            <Button size="xs" variant="light" onClick={createLabel}>
              {t('labels.add')}
            </Button>
          </Group>

          <Divider label={t('comments.title')} labelPosition="left" mt="sm" />

          {comments.length === 0 ? (
            <Text size="xs" c="dimmed">
              {t('comments.none')}
            </Text>
          ) : (
            <Stack gap="xs">
              {comments.map((c) => (
                <div
                  key={c.id}
                  style={{
                    border: '1px solid var(--tf-border)',
                    borderRadius: 8,
                    padding: '8px 12px',
                    background: 'var(--tf-card)',
                  }}
                >
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Text size="sm" style={{ overflowWrap: 'anywhere' }}>
                      {c.text}
                    </Text>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="gray"
                      onClick={() => deleteComment(c.id)}
                      aria-label={t('comments.delete')}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </Group>
                  <Text size="xs" c="dimmed" mt={2}>
                    {fmtDateTime(c.created_at)}
                  </Text>
                </div>
              ))}
            </Stack>
          )}

          <Group gap="xs" align="flex-end" wrap="nowrap">
            <Textarea
              size="sm"
              placeholder={t('comments.placeholder')}
              value={newComment}
              onChange={(e) => setNewComment(e.currentTarget.value)}
              autosize
              minRows={1}
              maxRows={4}
              style={{ flex: 1 }}
            />
            <Button size="sm" onClick={addComment} disabled={!newComment.trim()}>
              {t('comments.send')}
            </Button>
          </Group>

          <Text size="xs" c="dimmed">
            {t('task.createdAt', {
              created: fmtDateTime(task.created_at),
              updated: fmtDateTime(task.updated_at),
            })}
          </Text>
          <Group justify="space-between" mt="sm">
            <Button variant="subtle" color="red" onClick={() => setConfirmOpen(true)}>
              {t('common.delete')}
            </Button>
            <Group gap="xs">
              <Button variant="default" onClick={onClose}>
                {t('common.cancel')}
              </Button>
              <Button onClick={save}>{t('common.save')}</Button>
            </Group>
          </Group>
        </Stack>
      </Modal>

      <ConfirmDialog
        opened={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('task.confirmDelete.title')}
        message={t('card.confirmDelete.message', { title: task.title })}
        loading={busy}
        onConfirm={remove}
      />
    </>
  );
}
