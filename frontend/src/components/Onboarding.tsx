import { useState } from 'react';
import { Button, Center, Group, Paper, Stack, Text, TextInput, ThemeIcon, Title } from '@mantine/core';
import { IconFolder, IconLayoutKanban, IconListCheck, IconPlus } from '@tabler/icons-react';
import { useI18n } from '../i18n';

interface Props {
  onCreate: (name: string) => Promise<void>;
}

export default function Onboarding({ onCreate }: Props) {
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const n = name.trim();
    if (!n || busy) return;
    setBusy(true);
    try {
      await onCreate(n);
    } finally {
      setBusy(false);
    }
  };

  const steps = [
    { icon: <IconFolder size={20} />, title: t('onboarding.step1.title'), description: t('onboarding.step1.description') },
    { icon: <IconLayoutKanban size={20} />, title: t('onboarding.step2.title'), description: t('onboarding.step2.description') },
    { icon: <IconListCheck size={20} />, title: t('onboarding.step3.title'), description: t('onboarding.step3.description') },
  ];

  return (
    <Center style={{ minHeight: '70vh' }}>
      <Paper
        radius="lg"
        p="xl"
        withBorder
        style={{ background: 'var(--tf-panel)', maxWidth: 520, width: '100%', boxShadow: 'var(--tf-shadow-md)' }}
      >
        <Stack gap="lg" align="center" ta="center">
          <ThemeIcon size={56} radius="xl" color="blue" variant="light">
            <IconLayoutKanban size={28} />
          </ThemeIcon>
          <div>
            <Title order={2} style={{ letterSpacing: '-0.02em' }}>
              {t('onboarding.welcome')}
            </Title>
            <Text c="dimmed" size="sm" mt={4}>
              {t('onboarding.subtitle')}
            </Text>
          </div>

          <Stack gap="sm" w="100%" ta="left">
            {steps.map((s, i) => (
              <Group key={i} gap="sm" align="flex-start" wrap="nowrap">
                <ThemeIcon size={32} radius="md" variant="light" color="gray">
                  {s.icon}
                </ThemeIcon>
                <div>
                  <Text fw={600} size="sm">
                    {s.title}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {s.description}
                  </Text>
                </div>
              </Group>
            ))}
          </Stack>

          <Group w="100%" gap="xs" wrap="nowrap">
            <TextInput
              placeholder={t('onboarding.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              style={{ flex: 1 }}
              data-autofocus
            />
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={submit}
              loading={busy}
              disabled={!name.trim()}
            >
              {t('onboarding.cta')}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Center>
  );
}
