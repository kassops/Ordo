import { useEffect, useState } from 'react';
import {
  ActionIcon,
  AppShell,
  Box,
  Button,
  Group,
  Menu,
  Modal,
  PasswordInput,
  Text,
  useMantineColorScheme,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
  IconSettings,
  IconSun,
  IconMoon,
  IconDeviceDesktop,
  IconCheck,
  IconLanguage,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
} from '@tabler/icons-react';
import { api, setAuthToken, setOnUnauthorized } from './api';
import { Project, View } from './types';
import { useI18n } from './i18n';
import Sidebar from './components/Sidebar';
import ProjectView from './components/ProjectView';
import AllTicketsView from './components/AllTicketsView';
import DiagramsView from './components/DiagramsView';
import HomeView from './components/HomeView';
import Onboarding from './components/Onboarding';

export default function App() {
  const { t, locale, setLocale } = useI18n();

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [view, setView] = useState<View>('home');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pendingDiagramId, setPendingDiagramId] = useState<number | null>(null);
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = Number(localStorage.getItem('taskflow_sidebar_width'));
    return saved >= 200 && saved <= 480 ? saved : 264;
  });

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('taskflow_sidebar_collapsed') === '1';
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((c) => {
      localStorage.setItem('taskflow_sidebar_collapsed', c ? '0' : '1');
      return !c;
    });
  };

  const [authPrompt, setAuthPrompt] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const startSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;
    let current = startWidth;
    const onMove = (ev: MouseEvent) => {
      current = Math.min(480, Math.max(200, startWidth + (ev.clientX - startX)));
      setSidebarWidth(current);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      localStorage.setItem('taskflow_sidebar_width', String(current));
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const loadProjects = async () => {
    setProjects(await api.listProjects());
    setProjectsLoaded(true);
  };

  useEffect(() => {
    setOnUnauthorized(() => setAuthPrompt(true));
    loadProjects().catch(() => setProjectsLoaded(true));
  }, []);

  const navigate = (v: View, id?: number) => {
    setView(v);
    if (id != null) setSelectedId(id);
  };

  const openDiagram = (id: number) => {
    setPendingDiagramId(id);
    navigate('diagrams');
  };

  const handleCreate = async (name: string) => {
    try {
      const p = await api.createProject(name);
      await loadProjects();
      navigate('project', p.id);
    } catch (e) {
      notifications.show({ title: t('app.error.createProject'), message: String(e), color: 'red' });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteProject(id);
      if (selectedId === id) {
        setSelectedId(null);
        setView('tickets');
      }
      await loadProjects();
    } catch (e) {
      notifications.show({ title: t('app.error.deleteProject'), message: String(e), color: 'red' });
    }
  };

  const handleRename = async (id: number, name: string) => {
    try {
      await api.updateProject(id, name);
      await loadProjects();
    } catch (e) {
      notifications.show({ title: t('app.error.renameProject'), message: String(e), color: 'red' });
    }
  };

  const submitToken = async () => {
    const token = tokenInput.trim();
    if (!token) return;
    setAuthBusy(true);
    try {
      setAuthToken(token);
      setAuthPrompt(false);
      setTokenInput('');
      await loadProjects();
    } catch (e) {
      setAuthPrompt(true);
      notifications.show({ title: t('app.auth.error'), message: String(e), color: 'red' });
    } finally {
      setAuthBusy(false);
    }
  };

  const schemeLabel =
    colorScheme === 'auto' ? t('app.theme.system') : colorScheme === 'dark' ? t('app.theme.dark') : t('app.theme.light');

  const currentProject = view === 'project' ? projects.find((p) => p.id === selectedId) : undefined;
  const showOnboarding = projectsLoaded && projects.length === 0;

  return (
    <>
      <AppShell
        header={{ height: 56 }}
        navbar={{
          width: sidebarWidth,
          collapsed: { desktop: sidebarCollapsed },
          breakpoint: 'sm',
        }}
        padding="lg"
        styles={{
          header: {
            background: 'var(--tf-nav)',
            borderBottom: '1px solid var(--tf-border)',
            boxShadow: 'var(--tf-shadow-sm)',
          },
          navbar: {
            background: 'var(--tf-nav)',
            borderRight: '1px solid var(--tf-border)',
          },
          main: { background: 'var(--tf-bg)' },
        }}
      >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap={8}>
            <ActionIcon
              variant="subtle"
              color="gray"
              onClick={toggleSidebar}
              aria-label={t('header.toggleSidebar')}
            >
              {sidebarCollapsed ? (
                <IconLayoutSidebarLeftExpand size={20} />
              ) : (
                <IconLayoutSidebarLeftCollapse size={20} />
              )}
            </ActionIcon>
            <Group
              gap={10}
              wrap="nowrap"
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              onClick={() => navigate('home')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate('home');
                }
              }}
            >
              <Box
                w={24}
                h={24}
                style={{
                  borderRadius: 7,
                  background: 'linear-gradient(135deg, #3b82f6, #7c3aed)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 13,
                  boxShadow: '0 2px 6px rgba(59, 130, 246, 0.4)',
                }}
              >
                O
              </Box>
              <Text fw={700} size="md">
                {t('app.name')}
              </Text>
            </Group>
            {currentProject && (
              <Group gap={8} wrap="nowrap">
                <Text c="dimmed" size="md">
                  /
                </Text>
                <Text size="md" fw={600} c="dimmed">
                  {currentProject.name}
                </Text>
              </Group>
            )}
          </Group>

          <Menu shadow="md" width={220} position="bottom-end">
            <Menu.Target>
              <ActionIcon variant="subtle" color="gray" aria-label={t('app.settings')}>
                <IconSettings size={20} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Label>{t('app.theme')} · {schemeLabel}</Menu.Label>
              <Menu.Item
                leftSection={<IconSun size={16} />}
                rightSection={colorScheme === 'light' ? <IconCheck size={14} /> : null}
                onClick={() => setColorScheme('light')}
              >
                {t('app.theme.light')}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconMoon size={16} />}
                rightSection={colorScheme === 'dark' ? <IconCheck size={14} /> : null}
                onClick={() => setColorScheme('dark')}
              >
                {t('app.theme.dark')}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconDeviceDesktop size={16} />}
                rightSection={colorScheme === 'auto' ? <IconCheck size={14} /> : null}
                onClick={() => setColorScheme('auto')}
              >
                {t('app.theme.system')}
              </Menu.Item>
              <Menu.Divider />
              <Menu.Label>{t('app.language')}</Menu.Label>
              <Menu.Item
                leftSection={<IconLanguage size={16} />}
                rightSection={locale === 'pt' ? <IconCheck size={14} /> : null}
                onClick={() => setLocale('pt')}
              >
                {t('app.language.pt')}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconLanguage size={16} />}
                rightSection={locale === 'en' ? <IconCheck size={14} /> : null}
                onClick={() => setLocale('en')}
              >
                {t('app.language.en')}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar>
        <div style={{ position: 'relative', height: '100%' }}>
          <Sidebar
            projects={projects}
            view={view}
            selectedId={selectedId}
            onNavigate={navigate}
            onCreate={handleCreate}
            onRename={handleRename}
            onDelete={handleDelete}
          />
          <div
            onMouseDown={startSidebarResize}
            style={{
              position: 'absolute',
              top: 0,
              right: -3,
              bottom: 0,
              width: 6,
              cursor: 'col-resize',
              zIndex: 20,
            }}
            aria-hidden
          />
        </div>
      </AppShell.Navbar>

      <AppShell.Main>
        {showOnboarding ? (
          <Onboarding onCreate={handleCreate} />
        ) : view === 'home' ? (
          <HomeView
            onOpenProject={(id) => navigate('project', id)}
            onOpenDiagram={openDiagram}
            onOpenAllTickets={() => navigate('tickets')}
            onOpenAllDiagrams={() => navigate('diagrams')}
          />
        ) : view === 'tickets' ? (
          <AllTicketsView onOpenProject={(id) => navigate('project', id)} />
        ) : view === 'diagrams' ? (
          <DiagramsView
            openDiagramId={pendingDiagramId}
            onDiagramConsumed={() => setPendingDiagramId(null)}
          />
        ) : selectedId != null ? (
          <ProjectView projectId={selectedId} />
        ) : null}
      </AppShell.Main>
      </AppShell>

      <Modal
        opened={authPrompt}
        onClose={() => {}}
        title={t('app.auth.title')}
        centered
        closeOnClickOutside={false}
        closeOnEscape={false}
        withCloseButton={false}
      >
        <Text size="sm" c="dimmed" mb="sm">
          {t('app.auth.description')}
        </Text>
        <PasswordInput
          placeholder={t('app.auth.placeholder')}
          value={tokenInput}
          onChange={(e) => setTokenInput(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitToken()}
          data-autofocus
        />
        <Group justify="flex-end" mt="md">
          <Button onClick={submitToken} loading={authBusy}>
            {t('app.auth.submit')}
          </Button>
        </Group>
      </Modal>
    </>
  );
}
