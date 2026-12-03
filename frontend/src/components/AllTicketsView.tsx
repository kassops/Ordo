import { useEffect, useState } from 'react';
import { Center, Loader, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconInbox, IconSearch } from '@tabler/icons-react';
import { api } from '../api';
import { Column, Sprint, Task, TaskListItem } from '../types';
import { useI18n } from '../i18n';
import TicketList from './TicketList';
import TaskDetailModal from './TaskDetailModal';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

interface Props {
  onOpenProject: (id: number) => void;
}

export default function AllTicketsView({ onOpenProject }: Props) {
  const { t } = useI18n();
  const [all, setAll] = useState<TaskListItem[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [detailColumns, setDetailColumns] = useState<Column[]>([]);
  const [detailSprints, setDetailSprints] = useState<Sprint[]>([]);
  const [detailOpened, setDetailOpened] = useState(false);

  const load = async () => {
    setLoadError(false);
    try {
      setAll(await api.listAllTasks());
      setLoading(false);
    } catch {
      setLoadError(true);
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? all.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          (item.description ?? '').toLowerCase().includes(q),
      )
    : all;

  const open = async (item: TaskListItem) => {
    const [cols, sprints, task] = await Promise.all([
      api.listColumns(item.project_id),
      api.listSprints(item.project_id),
      api.getTask(item.id),
    ]);
    setDetailColumns(cols);
    setDetailSprints(sprints);
    setDetailTask(task);
    setDetailOpened(true);
  };

  const onChanged = async () => {
    await load();
    if (detailTask) setDetailTask(await api.getTask(detailTask.id));
  };

  return (
    <Stack gap="lg">
      <div>
        <Title order={3} style={{ letterSpacing: '-0.01em' }}>
          {t('tickets.title')}
        </Title>
        <Text size="sm" c="dimmed" mt={4}>
          {t('tickets.count', { count: all.length })}
        </Text>
      </div>

      <TextInput
        placeholder={t('tickets.search')}
        leftSection={<IconSearch size={16} />}
        value={query}
        onChange={(e) => setQuery(e.currentTarget.value)}
      />

      {loading ? (
        <Center py="xl">
          <Loader size="sm" />
        </Center>
      ) : loadError ? (
        <ErrorState title={t('error.loadFailed')} retryLabel={t('error.retry')} onRetry={load} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={<IconInbox size={22} />}
          title={t('tickets.empty.title')}
          description={t('tickets.empty.description')}
        />
      ) : (
        <TicketList items={filtered} onOpen={open} showProject onOpenProject={onOpenProject} />
      )}

      <TaskDetailModal
        task={detailTask}
        opened={detailOpened && detailTask != null}
        onClose={() => setDetailOpened(false)}
        columns={detailColumns}
        sprints={detailSprints}
        onChanged={onChanged}
      />
    </Stack>
  );
}
