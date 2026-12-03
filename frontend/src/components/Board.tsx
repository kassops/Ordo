import { useState } from 'react';
import { DragDropContext, Draggable, Droppable, DropResult } from '@hello-pangea/dnd';
import {
  ActionIcon,
  Button,
  Checkbox,
  Group,
  Menu,
  Modal,
  Paper,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconPlus, IconTrash, IconDots, IconPencil, IconGripVertical } from '@tabler/icons-react';
import { api } from '../api';
import { Column, Label, Sprint, Task } from '../types';
import { useI18n } from '../i18n';
import TaskCard from './TaskCard';
import ConfirmDialog from './ConfirmDialog';

interface Props {
  projectId: number;
  columns: Column[];
  tasks: Task[];
  sprints: Sprint[];
  sprintFilter: number | null;
  labelsByTask: Record<number, Label[]>;
  onReload: () => Promise<void>;
  onAddTask: (columnId: number | null) => void;
  onOpenTask: (task: Task) => void;
}

export default function Board({
  projectId,
  columns,
  tasks,
  sprints,
  sprintFilter,
  labelsByTask,
  onReload,
  onAddTask,
  onOpenTask,
}: Props) {
  const { t } = useI18n();
  const [newColumn, setNewColumn] = useState('');
  const [newColumnDone, setNewColumnDone] = useState(false);

  const [renameCol, setRenameCol] = useState<Column | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameBusy, setRenameBusy] = useState(false);

  const [deleteCol, setDeleteCol] = useState<Column | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const filtered = sprintFilter ? tasks.filter((tk) => tk.sprint_id === sprintFilter) : tasks;

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;

    if (result.type === 'COLUMN') {
      const ids = columns.map((c) => c.id);
      const moved = Number(result.draggableId.replace('col-', ''));
      ids.splice(result.source.index, 1);
      ids.splice(result.destination.index, 0, moved);
      await api.reorderColumns(projectId, ids);
      await onReload();
      return;
    }

    const sourceCol = Number(result.source.droppableId);
    const destCol = Number(result.destination.droppableId);
    const taskId = Number(result.draggableId);

    const sourceIds = filtered.filter((tk) => tk.column_id === sourceCol).map((tk) => tk.id);
    const destIds = filtered.filter((tk) => tk.column_id === destCol).map((tk) => tk.id);

    const columnsOrder: { column_id: number; task_ids: number[] }[] = [];

    if (sourceCol === destCol) {
      const arr = [...sourceIds];
      arr.splice(result.source.index, 1);
      arr.splice(result.destination.index, 0, taskId);
      columnsOrder.push({ column_id: destCol, task_ids: arr });
    } else {
      const src = [...sourceIds];
      src.splice(result.source.index, 1);
      const dst = [...destIds];
      dst.splice(result.destination.index, 0, taskId);
      columnsOrder.push({ column_id: sourceCol, task_ids: src });
      columnsOrder.push({ column_id: destCol, task_ids: dst });
    }

    await api.reorderTasks(projectId, columnsOrder);
    await onReload();
  };

  const addColumn = async () => {
    const n = newColumn.trim();
    if (!n) return;
    await api.createColumn(projectId, n, newColumnDone);
    setNewColumn('');
    setNewColumnDone(false);
    await onReload();
  };

  const removeColumn = async () => {
    if (!deleteCol) return;
    setDeleteBusy(true);
    try {
      await api.deleteColumn(deleteCol.id);
      setDeleteCol(null);
      await onReload();
    } finally {
      setDeleteBusy(false);
    }
  };

  const submitRename = async () => {
    const n = renameValue.trim();
    if (!renameCol || !n || renameBusy) return;
    setRenameBusy(true);
    try {
      await api.updateColumn(renameCol.id, n);
      setRenameCol(null);
      await onReload();
    } finally {
      setRenameBusy(false);
    }
  };

  return (
    <>
      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="columns" type="COLUMN" direction="horizontal">
          {(boardProvided) => (
            <div
              ref={boardProvided.innerRef}
              {...boardProvided.droppableProps}
              style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 12 }}
            >
              {columns.map((col, index) => {
                const colTasks = filtered.filter((tk) => tk.column_id === col.id);
                return (
                  <Draggable key={col.id} draggableId={`col-${col.id}`} index={index}>
                    {(dragProvided, dragSnapshot) => (
                      <div
                        ref={dragProvided.innerRef}
                        {...dragProvided.draggableProps}
                        style={{
                          flexShrink: 0,
                          ...dragProvided.draggableProps.style,
                        }}
                      >
                        <Paper
                          w={300}
                          radius="md"
                          style={{
                            background: 'var(--tf-column)',
                            border: dragSnapshot.isDragging
                              ? '1px solid var(--mantine-color-blue-5)'
                              : '1px solid var(--tf-border)',
                            transition: 'border-color 120ms ease',
                            display: 'flex',
                            flexDirection: 'column',
                            maxHeight: 'calc(100vh - 260px)',
                            boxShadow: dragSnapshot.isDragging
                              ? 'var(--tf-shadow-lg)'
                              : 'var(--tf-shadow-sm)',
                          }}
                        >
                          <Group justify="space-between" wrap="nowrap" px="sm" py="xs">
                            <Group
                              gap={6}
                              wrap="nowrap"
                              {...dragProvided.dragHandleProps}
                              style={{ cursor: 'grab' }}
                            >
                              <IconGripVertical size={14} opacity={0.4} />
                              <Text fw={600} size="sm">
                                {col.name}
                              </Text>
                              <Text size="xs" c="dimmed" fw={500}>
                                {colTasks.length}
                              </Text>
                            </Group>
                            <Group gap={2} wrap="nowrap">
                              <Tooltip label={t('board.addTask')} openDelay={500}>
                                <ActionIcon
                                  size="sm"
                                  variant="subtle"
                                  color="gray"
                                  onClick={() => onAddTask(col.id)}
                                >
                                  <IconPlus size={16} />
                                </ActionIcon>
                              </Tooltip>
                              <Menu shadow="md" width={160} position="bottom-end" withinPortal>
                                <Menu.Target>
                                  <ActionIcon
                                    size="sm"
                                    variant="subtle"
                                    color="gray"
                                    aria-label={t('board.optionsColumn')}
                                  >
                                    <IconDots size={16} />
                                  </ActionIcon>
                                </Menu.Target>
                                <Menu.Dropdown>
                                  <Menu.Item
                                    leftSection={<IconPencil size={14} />}
                                    onClick={() => {
                                      setRenameCol(col);
                                      setRenameValue(col.name);
                                    }}
                                  >
                                    {t('nav.rename')}
                                  </Menu.Item>
                                  <Menu.Item
                                    leftSection={<IconTrash size={14} />}
                                    color="red"
                                    onClick={() => setDeleteCol(col)}
                                  >
                                    {t('nav.delete')}
                                  </Menu.Item>
                                </Menu.Dropdown>
                              </Menu>
                            </Group>
                          </Group>

                          <Droppable droppableId={String(col.id)} type="TASK">
                            {(dropProvided, dropSnapshot) => (
                              <Stack
                                ref={dropProvided.innerRef}
                                {...dropProvided.droppableProps}
                                gap="xs"
                                px="sm"
                                pb="sm"
                                style={{
                                  overflowY: 'auto',
                                  flex: 1,
                                  minHeight: 40,
                                  borderRadius: 8,
                                  background: dropSnapshot.isDraggingOver
                                    ? 'var(--tf-hover)'
                                    : 'transparent',
                                }}
                              >
                                {colTasks.map((tk, i) => (
                                  <TaskCard
                                    key={tk.id}
                                    task={tk}
                                    index={i}
                                    sprints={sprints}
                                    labels={labelsByTask[tk.id] ?? []}
                                    onReload={onReload}
                                    onOpen={onOpenTask}
                                  />
                                ))}
                                {dropProvided.placeholder}
                                {colTasks.length === 0 && (
                                  <div
                                    style={{
                                      border: '1px dashed var(--tf-border-strong)',
                                      borderRadius: 8,
                                      padding: '16px 12px',
                                      textAlign: 'center',
                                    }}
                                  >
                                    <Text size="xs" c="dimmed">
                                      {t('board.empty')}
                                    </Text>
                                  </div>
                                )}
                              </Stack>
                            )}
                          </Droppable>
                        </Paper>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {boardProvided.placeholder}

              <Paper
                w={300}
                radius="md"
                p="sm"
                style={{
                  flexShrink: 0,
                  background: 'transparent',
                  border: '1px dashed var(--tf-border-strong)',
                }}
              >
                <Text fw={600} size="sm" mb="xs" c="dimmed">
                  {t('board.newColumn')}
                </Text>
                <Stack gap="xs">
                  <TextInput
                    size="xs"
                    placeholder={t('board.columnName')}
                    value={newColumn}
                    onChange={(e) => setNewColumn(e.currentTarget.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addColumn()}
                  />
                  <Checkbox
                    size="xs"
                    label={t('board.doneColumn')}
                    checked={newColumnDone}
                    onChange={(e) => setNewColumnDone(e.currentTarget.checked)}
                  />
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconPlus size={14} />}
                    onClick={addColumn}
                  >
                    {t('board.addColumn')}
                  </Button>
                </Stack>
              </Paper>
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <Modal
        opened={renameCol != null}
        onClose={() => setRenameCol(null)}
        title={t('board.renameColumn')}
        centered
      >
        <TextInput
          value={renameValue}
          onChange={(e) => setRenameValue(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitRename()}
          data-autofocus
          placeholder={t('board.columnName')}
        />
        <Group justify="flex-end" mt="md">
          <Button variant="default" onClick={() => setRenameCol(null)}>
            {t('common.cancel')}
          </Button>
          <Button onClick={submitRename} loading={renameBusy}>
            {t('common.save')}
          </Button>
        </Group>
      </Modal>

      <ConfirmDialog
        opened={deleteCol != null}
        onClose={() => setDeleteCol(null)}
        title={t('board.confirmDeleteColumn.title')}
        message={t('board.confirmDeleteColumn.message', { name: deleteCol?.name ?? '' })}
        loading={deleteBusy}
        onConfirm={removeColumn}
      />
    </>
  );
}
