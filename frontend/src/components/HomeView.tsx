import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Center,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { IconArrowRight, IconSchema, IconTicket } from '@tabler/icons-react';
import { api } from '../api';
import { Column, Diagram, Sprint, Task, TaskListItem } from '../types';
import { useI18n } from '../i18n';
import { fmtDate, truncate } from '../format';
import { priorityColor, priorityLabelKey } from '../priority';
import TaskDetailModal from './TaskDetailModal';

interface Props {
  onOpenProject: (id: number) => void;
  onOpenDiagram: (id: number) => void;
  onOpenAllTickets: () => void;
  onOpenAllDiagrams: () => void;
}

export default function HomeView({
  onOpenProject,
  onOpenDiagram,
  onOpenAllTickets,
  onOpenAllDiagrams,
}: Props) {
  const { t } = useI18n();
  const [tickets, setTickets] = useState<TaskListItem[]>([]);
  const [diagrams, setDiagrams] = useState<Diagram[]>([]);
  const [loading, setLoading] = useState(true);

  const [detailTask, setDetailTask] = useState<Task | null>(null);
  const [detailColumns, setDetailColumns] = useState<Column[]>([]);
  const [detailSprints, setDetailSprints] = useState<Sprint[]>([]);
  const [detailOpened, setDetailOpened] = useState(false);

  const load = async () => {
    try {
      const [tk, dg] = await Promise.all([api.listAllTasks(), api.listDiagrams()]);
      setTickets(tk.slice(0, 10));
      setDiagrams(
        dg
          .slice()
          .sort((a, b) => (b.created_at < a.created_at ? -1 : 1))
          .slice(0, 10),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openTask = async (item: TaskListItem) => {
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
          {t('home.title')}
        </Title>
        <Text size="sm" c="dimmed" mt={4}>
          {t('home.subtitle')}
        </Text>
      </div>

      {loading ? (
        <Center py="xl">
          <Loader size="sm" />
        </Center>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
          <Paper
            withBorder
            p="md"
            radius="md"
            style={{ background: 'var(--tf-panel)', boxShadow: 'var(--tf-shadow-sm)' }}
          >
            <Group justify="space-between" mb="sm" wrap="nowrap">
              <Group gap={8} wrap="nowrap">
                <IconTicket size={16} opacity={0.7} />
                <Text fw={600}>{t('home.recentTickets')}</Text>
              </Group>
              <Button
                variant="subtle"
                size="xs"
                rightSection={<IconArrowRight size={14} />}
                onClick={onOpenAllTickets}
              >
                {t('home.viewAllTickets')}
              </Button>
            </Group>

            {tickets.length === 0 ? (
              <Text size="sm" c="dimmed">
                {t('home.noTickets')}
              </Text>
            ) : (
              <Stack gap="xs">
                {tickets.map((item) => (
                  <Paper
                    key={item.id}
                    radius="md"
                    p="sm"
                    className="tf-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => openTask(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openTask(item);
                      }
                    }}
                    style={{
                      background: 'var(--tf-card)',
                      border: '1px solid var(--tf-border)',
                      cursor: 'pointer',
                    }}
                  >
                    <Group justify="space-between" wrap="nowrap" align="flex-start">
                      <div style={{ minWidth: 0 }}>
                        <Text size="sm" fw={600} title={item.title}>
                          {truncate(item.title)}
                        </Text>
                        <Text size="xs" c="dimmed" mt={2} truncate>
                          TF-{item.id} · {item.project_name}
                        </Text>
                      </div>
                      {item.priority !== 'none' && (
                        <Badge
                          size="xs"
                          variant="light"
                          color={priorityColor[item.priority] ?? 'gray'}
                          radius="sm"
                        >
                          {t(priorityLabelKey(item.priority))}
                        </Badge>
                      )}
                    </Group>
                  </Paper>
                ))}
              </Stack>
            )}
          </Paper>

          <Paper
            withBorder
            p="md"
            radius="md"
            style={{ background: 'var(--tf-panel)', boxShadow: 'var(--tf-shadow-sm)' }}
          >
            <Group justify="space-between" mb="sm" wrap="nowrap">
              <Group gap={8} wrap="nowrap">
                <IconSchema size={16} opacity={0.7} />
                <Text fw={600}>{t('home.recentDiagrams')}</Text>
              </Group>
              <Button
                variant="subtle"
                size="xs"
                rightSection={<IconArrowRight size={14} />}
                onClick={onOpenAllDiagrams}
              >
                {t('home.viewAllDiagrams')}
              </Button>
            </Group>

            {diagrams.length === 0 ? (
              <Text size="sm" c="dimmed">
                {t('home.noDiagrams')}
              </Text>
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
                    onClick={() => onOpenDiagram(d.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenDiagram(d.id);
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
                        <Text size="sm" fw={600} title={d.name}>
                          {truncate(d.name)}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
                        {fmtDate(d.created_at)}
                      </Text>
                    </Group>
                  </Paper>
                ))}
              </Stack>
            )}
          </Paper>
        </SimpleGrid>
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
