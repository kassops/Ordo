import { useEffect, useState } from 'react';
import { Button, Center, Group, Loader, SegmentedControl, Select, Stack, Text, TextInput, Title } from '@mantine/core';
import { IconPlus, IconSearch } from '@tabler/icons-react';
import { api } from '../api';
import { Column, Label, Project, Rule, Sprint, Task, TaskLabel, TaskListItem } from '../types';
import { useI18n } from '../i18n';
import RulesSection from './RulesSection';
import SprintsSection from './SprintsSection';
import Board from './Board';
import NewTaskModal from './NewTaskModal';
import TaskDetailModal from './TaskDetailModal';
import TicketList from './TicketList';
import ErrorState from './ErrorState';

export default function ProjectView({ projectId }: { projectId: number }) {
  const { t } = useI18n();
  const [project, setProject] = useState<Project | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [columns, setColumns] = useState<Column[]>([]);
  const [sprints, setSprints] = useState<Sprint[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [labels, setLabels] = useState<Label[]>([]);
  const [taskLabels, setTaskLabels] = useState<TaskLabel[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sprintFilter, setSprintFilter] = useState<number | null>(null);
  const [view, setView] = useState<'board' | 'list'>('board');
  const [search, setSearch] = useState('');

  const [modalOpened, setModalOpened] = useState(false);
  const [modalColumn, setModalColumn] = useState<number | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [detailOpened, setDetailOpened] = useState(false);

  const load = async () => {
    setLoadError(false);
    try {
      const [p, r, c, s, tk, lb, tl] = await Promise.all([
        api.getProject(projectId),
        api.listRules(projectId),
        api.listColumns(projectId),
        api.listSprints(projectId),
        api.listTasks(projectId),
        api.listLabels(projectId),
        api.listProjectTaskLabels(projectId),
      ]);
      setProject(p);
      setRules(r);
      setColumns(c);
      setSprints(s);
      setTasks(tk);
      setLabels(lb);
      setTaskLabels(tl);
      setLoading(false);
    } catch {
      setLoadError(true);
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  if (loading) {
    return (
      <Center py="xl">
        <Loader size="sm" />
      </Center>
    );
  }

  if (loadError || !project) {
    return (
      <ErrorState
        title={t('error.loadFailed')}
        retryLabel={t('error.retry')}
        onRetry={load}
      />
    );
  }

  const openCreate = (columnId: number | null = null) => {
    setModalColumn(columnId);
    setModalOpened(true);
  };

  const openTask = (task: { id: number }) => {
    setSelectedTaskId(task.id);
    setDetailOpened(true);
  };

  const selectedTask = tasks.find((tk) => tk.id === selectedTaskId) ?? null;

  const activeSprint = sprints.find((s) => s.is_active);

  const q = search.trim().toLowerCase();
  const searchFiltered = q
    ? tasks.filter(
        (tk) =>
          tk.title.toLowerCase().includes(q) ||
          (tk.description ?? '').toLowerCase().includes(q),
      )
    : tasks;

  const listSource = sprintFilter
    ? searchFiltered.filter((tk) => tk.sprint_id === sprintFilter)
    : searchFiltered;

  const listItems: TaskListItem[] = listSource.map((tk) => ({
    ...tk,
    project_name: project.name,
    column_name: columns.find((c) => c.id === tk.column_id)?.name ?? null,
    sprint_name: sprints.find((s) => s.id === tk.sprint_id)?.name ?? null,
    is_done: columns.find((c) => c.id === tk.column_id)?.is_done ?? false,
  }));

  const labelsByTask: Record<number, Label[]> = {};
  for (const tl of taskLabels) {
    const lb = labels.find((l) => l.id === tl.label_id);
    if (lb) {
      (labelsByTask[tl.task_id] ??= []).push(lb);
    }
  }

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <div>
          <Title order={3} style={{ letterSpacing: '-0.01em' }}>
            {project.name}
          </Title>
          {project.description && (
            <Text size="sm" c="dimmed" mt={4}>
              {project.description}
            </Text>
          )}
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={() => openCreate()}>
          {t('project.newTask')}
        </Button>
      </Group>

      <RulesSection projectId={projectId} rules={rules} onReload={load} />
      <SprintsSection
        projectId={projectId}
        sprints={sprints}
        sprintFilter={sprintFilter}
        setSprintFilter={setSprintFilter}
        onReload={load}
      />

      <Group justify="space-between" align="center" wrap="wrap">
        <SegmentedControl
          size="xs"
          value={view}
          onChange={(v) => setView(v as 'board' | 'list')}
          data={[
            { label: t('project.board'), value: 'board' },
            { label: t('project.list'), value: 'list' },
          ]}
        />
        <Group gap="xs" wrap="wrap">
          <TextInput
            size="xs"
            placeholder={t('project.search')}
            leftSection={<IconSearch size={14} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            w={220}
          />
          <Select
            size="xs"
            placeholder={t('project.allSprints')}
            data={[
              { value: '', label: t('project.allSprints') },
              ...sprints.map((s) => ({ value: String(s.id), label: s.name })),
            ]}
            value={sprintFilter === null ? '' : String(sprintFilter)}
            onChange={(v) => setSprintFilter(v ? Number(v) : null)}
            w={180}
            clearable={false}
          />
        </Group>
      </Group>

      {activeSprint && (
        <Text size="xs" c="dimmed" mt={-8}>
          {t('project.activeSprint', { name: activeSprint.name })}
        </Text>
      )}

      {view === 'board' ? (
        <Board
          projectId={projectId}
          columns={columns}
          tasks={searchFiltered}
          sprints={sprints}
          sprintFilter={sprintFilter}
          labelsByTask={labelsByTask}
          onReload={load}
          onAddTask={openCreate}
          onOpenTask={openTask}
        />
      ) : (
        <TicketList items={listItems} onOpen={openTask} />
      )}

      <NewTaskModal
        opened={modalOpened}
        onClose={() => setModalOpened(false)}
        projectId={projectId}
        columns={columns}
        sprints={sprints}
        defaultColumnId={modalColumn}
        onCreated={load}
      />

      <TaskDetailModal
        task={selectedTask}
        opened={detailOpened && selectedTask != null}
        onClose={() => setDetailOpened(false)}
        columns={columns}
        sprints={sprints}
        onChanged={load}
      />
    </Stack>
  );
}
