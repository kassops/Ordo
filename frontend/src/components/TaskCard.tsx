import { useState } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { ActionIcon, Badge, Group, Paper, Text } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import { api } from '../api';
import { fmtDate, truncate } from '../format';
import { priorityColor, priorityLabelKey } from '../priority';
import { Label, Sprint, Task } from '../types';
import { useI18n } from '../i18n';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  task: Task;
  index: number;
  sprints: Sprint[];
  labels: Label[];
  onReload: () => Promise<void>;
  onOpen: (task: Task) => void;
}

export default function TaskCard({ task, index, sprints, labels, onReload, onOpen }: Props) {
  const { t } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const sprint = sprints.find((s) => s.id === task.sprint_id);
  const rec =
    task.recurrence === 'weekly' && task.recurrence_days
      ? t('card.recurrence.weeklyDays', { days: task.recurrence_days })
      : task.recurrence === 'daily'
        ? t('card.recurrence.daily')
        : task.recurrence === 'weekly'
          ? t('card.recurrence.weekly')
          : '';

  const today = new Date().toISOString().slice(0, 10);
  const overdue = !!task.due_date && task.due_date < today && !task.last_completed_at;

  const remove = async () => {
    setBusy(true);
    try {
      await api.deleteTask(task.id);
      setConfirmOpen(false);
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Draggable draggableId={String(task.id)} index={index}>
        {(provided, snapshot) => (
          <Paper
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            radius="md"
            p="sm"
            className="tf-card"
            onClick={() => onOpen(task)}
            style={{
              background: 'var(--tf-card)',
              border: snapshot.isDragging
                ? '1px solid var(--mantine-color-blue-5)'
                : '1px solid var(--tf-border)',
              position: 'relative',
              cursor: snapshot.isDragging ? 'grabbing' : 'grab',
              boxShadow: snapshot.isDragging ? '0 4px 12px rgba(0,0,0,0.35)' : 'none',
              ...provided.draggableProps.style,
            }}
          >
            <Group gap={6} mb={4} wrap="nowrap">
              <Text size="xs" c="dimmed" fw={600} style={{ fontFamily: 'monospace' }}>
                TF-{task.id}
              </Text>
            </Group>
            <Text size="sm" fw={600} pr="md" style={{ overflowWrap: 'anywhere' }} title={task.title}>
              {truncate(task.title)}
            </Text>
            {task.description && (
              <Text size="xs" c="dimmed" mt={2} lineClamp={2} style={{ overflowWrap: 'anywhere' }}>
                {task.description}
              </Text>
            )}
            {labels.length > 0 && (
              <Group gap={4} mt={6}>
                {labels.map((l) => (
                  <Badge key={l.id} size="xs" variant="light" color={l.color ?? 'gray'} radius="sm">
                    {l.name}
                  </Badge>
                ))}
              </Group>
            )}
            {(sprint || rec || task.priority !== 'none' || task.due_date) && (
              <Group gap={4} mt={6}>
                {task.priority !== 'none' && (
                  <Badge
                    size="xs"
                    variant="light"
                    color={priorityColor[task.priority] ?? 'gray'}
                    radius="sm"
                  >
                    {t(priorityLabelKey(task.priority))}
                  </Badge>
                )}
                {task.due_date && (
                  <Badge size="xs" variant="outline" color={overdue ? 'red' : 'gray'} radius="sm">
                    {fmtDate(task.due_date)}
                  </Badge>
                )}
                {sprint && (
                  <Badge size="xs" variant="light" radius="sm">
                    {sprint.name}
                  </Badge>
                )}
                {rec && (
                  <Badge size="xs" variant="outline" color="gray" radius="sm">
                    {rec}
                  </Badge>
                )}
              </Group>
            )}
            <ActionIcon
              size="xs"
              variant="subtle"
              color="gray"
              className="tf-delete"
              style={{ position: 'absolute', top: 6, right: 6 }}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setConfirmOpen(true);
              }}
              aria-label={t('card.delete')}
            >
              <IconX size={14} />
            </ActionIcon>
          </Paper>
        )}
      </Draggable>
      <ConfirmDialog
        opened={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={t('card.delete')}
        message={t('card.confirmDelete.message', { title: task.title })}
        loading={busy}
        onConfirm={remove}
      />
    </>
  );
}
