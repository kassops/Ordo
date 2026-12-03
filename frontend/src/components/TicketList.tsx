import { Badge, Group, Paper, Stack, Text } from '@mantine/core';
import { IconInbox } from '@tabler/icons-react';
import { fmtDate, truncate } from '../format';
import { priorityColor, priorityLabelKey } from '../priority';
import { TaskListItem } from '../types';
import { useI18n } from '../i18n';
import EmptyState from './EmptyState';

interface Props {
  items: TaskListItem[];
  onOpen: (item: TaskListItem) => void;
  showProject?: boolean;
  onOpenProject?: (projectId: number) => void;
}

export default function TicketList({ items, onOpen, showProject, onOpenProject }: Props) {
  const { t } = useI18n();

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<IconInbox size={22} />}
        title={t('list.empty.title')}
        description={t('list.empty.description')}
      />
    );
  }

  return (
    <Stack gap="xs">
      {items.map((item) => (
        <Paper
          key={item.id}
          radius="md"
          p="sm"
          className="tf-card"
          role="button"
          tabIndex={0}
          onClick={() => onOpen(item)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen(item);
            }
          }}
          style={{
            background: 'var(--tf-card)',
            border: '1px solid var(--tf-border)',
            cursor: 'pointer',
          }}
        >
          <Group justify="space-between" wrap="nowrap" align="flex-start">
            <Group gap="xs" wrap="nowrap" align="flex-start" style={{ minWidth: 0 }}>
              <Text
                size="xs"
                c="dimmed"
                fw={600}
                style={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}
              >
                TF-{item.id}
              </Text>
              <div style={{ minWidth: 0 }}>
                <Text size="sm" fw={600} style={{ overflowWrap: 'anywhere' }} title={item.title}>
                  {truncate(item.title)}
                </Text>
                {item.description && (
                  <Text size="xs" c="dimmed" lineClamp={1} mt={2}>
                    {item.description}
                  </Text>
                )}
              </div>
            </Group>
            <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
              {fmtDate(item.created_at)}
            </Text>
          </Group>

          <Group gap={6} mt={6} wrap="wrap">
            {showProject && (
              <Badge
                size="xs"
                variant="light"
                color="blue"
                radius="sm"
                style={onOpenProject ? { cursor: 'pointer' } : undefined}
                onClick={
                  onOpenProject
                    ? (e) => {
                        e.stopPropagation();
                        onOpenProject(item.project_id);
                      }
                    : undefined
                }
              >
                {item.project_name}
              </Badge>
            )}
            {item.column_name && (
              <Badge size="xs" variant="outline" color={item.is_done ? 'green' : 'gray'} radius="sm">
                {item.column_name}
              </Badge>
            )}
            {item.sprint_name && (
              <Badge size="xs" variant="light" color="violet" radius="sm">
                {item.sprint_name}
              </Badge>
            )}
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
            {item.due_date && (
              <Badge size="xs" variant="outline" color="gray" radius="sm">
                {fmtDate(item.due_date)}
              </Badge>
            )}
            {item.recurrence !== 'none' && (
              <Badge size="xs" variant="outline" color="gray" radius="sm">
                {item.recurrence === 'daily' ? t('task.recurrence.daily') : t('task.recurrence.weekly')}
              </Badge>
            )}
          </Group>
        </Paper>
      ))}
    </Stack>
  );
}
