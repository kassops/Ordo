import { useState } from 'react';
import { ActionIcon, Badge, Button, Collapse, Group, Paper, Stack, Text, TextInput } from '@mantine/core';
import { IconChevronDown, IconX, IconListCheck, IconPlus } from '@tabler/icons-react';
import { api } from '../api';
import { Rule } from '../types';
import { useI18n } from '../i18n';

interface Props {
  projectId: number;
  rules: Rule[];
  onReload: () => Promise<void>;
}

export default function RulesSection({ projectId, rules, onReload }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');

  const add = async () => {
    const t = text.trim();
    if (!t) return;
    await api.createRule(projectId, t);
    setText('');
    await onReload();
  };

  const remove = async (id: number) => {
    await api.deleteRule(id);
    await onReload();
  };

  return (
    <Paper withBorder p="md" style={{ background: 'var(--tf-panel)', boxShadow: 'var(--tf-shadow-sm)' }}>
      <Group
        justify="space-between"
        wrap="nowrap"
        style={{ cursor: 'pointer' }}
        onClick={() => setOpen((o) => !o)}
      >
        <Group gap={8} wrap="nowrap">
          <IconListCheck size={16} opacity={0.7} />
          <Text fw={600} size="sm">
            {t('rules.title')}
          </Text>
          <Badge variant="light" size="sm" radius="sm">
            {rules.length}
          </Badge>
        </Group>
        <IconChevronDown
          size={16}
          style={{ transition: 'transform 150ms', transform: open ? 'rotate(180deg)' : 'none' }}
        />
      </Group>

      <Collapse in={open}>
        <Stack gap="xs" mt="md">
          {rules.length === 0 ? (
            <Text size="sm" c="dimmed">
              {t('rules.empty')}
            </Text>
          ) : (
            rules.map((r) => (
              <Group key={r.id} justify="space-between" wrap="nowrap">
                <Text size="sm">{r.text}</Text>
                <ActionIcon size="sm" variant="subtle" color="gray" onClick={() => remove(r.id)}>
                  <IconX size={14} />
                </ActionIcon>
              </Group>
            ))
          )}
          <Group gap="xs" wrap="nowrap">
            <TextInput
              size="xs"
              placeholder={t('rules.placeholder')}
              value={text}
              onChange={(e) => setText(e.currentTarget.value)}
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
  );
}
