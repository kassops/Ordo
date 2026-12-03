import { ReactNode } from 'react';
import { Center, Stack, Text, ThemeIcon } from '@mantine/core';

interface Props {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, description, action }: Props) {
  return (
    <Center
      py={48}
      px="lg"
      style={{ border: '1px dashed var(--tf-border-strong)', borderRadius: 8 }}
    >
      <Stack align="center" gap={6} maw={380} ta="center">
        {icon && (
          <ThemeIcon size={44} radius="xl" variant="light" color="gray">
            {icon}
          </ThemeIcon>
        )}
        <Text fw={600} size="sm">
          {title}
        </Text>
        {description && (
          <Text size="sm" c="dimmed">
            {description}
          </Text>
        )}
        {action && <div style={{ marginTop: 8 }}>{action}</div>}
      </Stack>
    </Center>
  );
}
