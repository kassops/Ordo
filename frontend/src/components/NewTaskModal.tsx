import { useEffect, useState } from 'react';
import { Button, Group, Modal, Select, Stack, Textarea, TextInput } from '@mantine/core';
import { api } from '../api';
import { usePriorityOptions } from '../priority';
import { Column, Sprint } from '../types';
import { useI18n } from '../i18n';

interface Props {
  opened: boolean;
  onClose: () => void;
  projectId: number;
  columns: Column[];
  sprints: Sprint[];
  defaultColumnId: number | null;
  onCreated: () => Promise<void>;
}

export default function NewTaskModal({
  opened,
  onClose,
  projectId,
  columns,
  sprints,
  defaultColumnId,
  onCreated,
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

  useEffect(() => {
    if (opened) {
      setTitle('');
      setDescription('');
      setSprintId(null);
      setRecurrence('none');
      setPriority('none');
      setDueDate('');
      const target = defaultColumnId ?? columns[0]?.id ?? null;
      setColumnId(target ? String(target) : null);
    }
  }, [opened, defaultColumnId, columns]);

  const submit = async () => {
    const ttl = title.trim();
    if (!ttl) return;
    await api.createTask(projectId, {
      title: ttl,
      description: description.trim() || null,
      column_id: columnId ? Number(columnId) : null,
      sprint_id: sprintId ? Number(sprintId) : null,
      recurrence: recurrence ?? 'none',
      priority: priority ?? 'none',
      due_date: dueDate || null,
    });
    onClose();
    await onCreated();
  };

  return (
    <Modal opened={opened} onClose={onClose} title={t('project.newTask')} centered size="lg">
      <Stack>
        <TextInput
          label={t('task.title')}
          placeholder={t('task.titlePlaceholder')}
          value={title}
          onChange={(e) => setTitle(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          data-autofocus
        />
        <Textarea
          label={t('task.description')}
          placeholder={t('task.descriptionPlaceholder')}
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          autosize
          minRows={2}
          maxRows={5}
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
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submit}>{t('task.create')}</Button>
        </Group>
      </Stack>
    </Modal>
  );
}
