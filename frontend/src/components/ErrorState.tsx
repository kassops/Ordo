import { Button, Center, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconAlertCircle } from '@tabler/icons-react';

interface Props {
  title: string;
  description?: string;
  retryLabel: string;
  onRetry: () => void;
}

export default function ErrorState({ title, description, retryLabel, onRetry }: Props) {
  return (
    <Center py={48} px="lg">
      <Stack align="center" gap={6} maw={380} ta="center">
        <ThemeIcon size={44} radius="xl" variant="light" color="red">
          <IconAlertCircle size={22} />
        </ThemeIcon>
        <Text fw={600} size="sm">
          {title}
        </Text>
        {description && (
          <Text size="sm" c="dimmed">
            {description}
          </Text>
        )}
        <Button variant="light" onClick={onRetry} style={{ marginTop: 8 }}>
          {retryLabel}
        </Button>
      </Stack>
    </Center>
  );
}
