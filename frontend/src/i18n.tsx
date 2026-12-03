import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Locale = 'pt' | 'en';

const STORAGE_KEY = 'taskflow_locale';

const translations: Record<Locale, Record<string, string>> = {
  pt: {
    'app.name': 'Ordo',
    'app.settings': 'Configurações',
    'app.theme': 'Aparência',
    'app.theme.light': 'Claro',
    'app.theme.dark': 'Escuro',
    'app.theme.system': 'Sistema',
    'app.language': 'Idioma',
    'app.language.pt': 'Português',
    'app.language.en': 'English',
    'app.auth.title': 'Autenticação',
    'app.auth.description': 'Insira o token de acesso para usar o Ordo.',
    'app.auth.placeholder': 'Token de acesso',
    'app.auth.submit': 'Entrar',
    'app.auth.error': 'Falha na autenticação',
    'app.error.createProject': 'Erro ao criar projeto',
    'app.error.deleteProject': 'Erro ao excluir projeto',
    'app.error.renameProject': 'Erro ao renomear projeto',

    'header.toggleSidebar': 'Abrir/fechar barra lateral',
    'header.recentTickets': 'Tickets recentes',
    'header.recentDiagrams': 'Diagramas recentes',
    'header.noRecentTickets': 'Nenhum ticket ainda',
    'header.noRecentDiagrams': 'Nenhum diagrama ainda',

    'home.title': 'Início',
    'home.subtitle': 'Seus itens recentes em todos os projetos',
    'home.recentTickets': 'Tickets recentes',
    'home.recentDiagrams': 'Diagramas recentes',
    'home.noTickets': 'Nenhum ticket ainda.',
    'home.noDiagrams': 'Nenhum diagrama ainda.',
    'home.viewAllTickets': 'Ver todos',
    'home.viewAllDiagrams': 'Ver todos',

    'nav.allTickets': 'Todos os tickets',
    'nav.diagrams': 'Diagramas',
    'nav.home': 'Início',
    'nav.projects': 'Projetos',
    'nav.newProject': 'Novo projeto...',
    'nav.createProject': 'Criar projeto',
    'nav.rename': 'Renomear',
    'nav.delete': 'Excluir',
    'nav.renameProject': 'Renomear projeto',
    'nav.noProjects': 'Nenhum projeto ainda. Use o campo acima para criar o primeiro.',
    'nav.optionsProject': 'Opções do projeto',

    'common.cancel': 'Cancelar',
    'common.save': 'Salvar',
    'common.delete': 'Excluir',
    'common.add': 'Adicionar',
    'common.create': 'Criar',

    'confirm.deleteProject.title': 'Excluir projeto',
    'confirm.deleteProject.message': 'Excluir o projeto "{name}"? Todas as suas tarefas, colunas e sprints serão removidas.',

    'tickets.title': 'Todos os tickets',
    'tickets.count': '{count} ticket(s) em todos os projetos',
    'tickets.search': 'Buscar por título ou descrição...',
    'tickets.empty.title': 'Nenhum ticket ainda',
    'tickets.empty.description': 'Crie um projeto e comece a organizar suas tarefas.',

    'list.empty.title': 'Nenhum ticket encontrado',
    'list.empty.description': 'Ajuste a busca ou crie uma nova tarefa.',

    'project.newTask': 'Nova tarefa',
    'project.board': 'Quadro',
    'project.list': 'Lista',
    'project.search': 'Buscar tickets...',
    'project.allSprints': 'Todas as sprints',
    'project.activeSprint': 'Sprint ativa: {name}',

    'board.empty': 'Sem tarefas',
    'board.newColumn': 'Nova coluna',
    'board.columnName': 'Nome da coluna',
    'board.doneColumn': 'Coluna de concluído',
    'board.addColumn': 'Adicionar coluna',
    'board.addTask': 'Adicionar tarefa',
    'board.optionsColumn': 'Opções da coluna',
    'board.renameColumn': 'Renomear coluna',
    'board.confirmDeleteColumn.title': 'Excluir coluna',
    'board.confirmDeleteColumn.message': 'Excluir a coluna "{name}"? As tarefas ficarão sem coluna.',

    'card.recurrence.daily': 'Diária',
    'card.recurrence.weekly': 'Semanal',
    'card.recurrence.weeklyDays': 'Semanal ({days})',
    'card.delete': 'Excluir tarefa',
    'card.confirmDelete.message': 'Excluir "{title}"? Esta ação não pode ser desfeita.',

    'task.title': 'Título',
    'task.titlePlaceholder': 'O que precisa ser feito?',
    'task.description': 'Descrição',
    'task.descriptionPlaceholder': 'Detalhes (opcional)',
    'task.noDescription': 'Sem descrição',
    'task.column': 'Coluna',
    'task.sprint': 'Sprint',
    'task.noSprint': 'Sem sprint',
    'task.recurrence': 'Recorrência',
    'task.recurrence.none': 'Sem repetição',
    'task.recurrence.daily': 'Diária',
    'task.recurrence.weekly': 'Semanal',
    'task.priority': 'Prioridade',
    'task.dueDate': 'Data de vencimento',
    'task.create': 'Criar tarefa',
    'task.createdAt': 'Criada em {created} · Atualizada em {updated}',
    'task.titlePrefix': 'Tarefa TF-{id}',
    'task.confirmDelete.title': 'Excluir tarefa',

    'priority.none': 'Sem prioridade',
    'priority.low': 'Baixa',
    'priority.medium': 'Média',
    'priority.high': 'Alta',
    'priority.urgent': 'Urgente',

    'rules.title': 'Regras',
    'rules.empty': 'Nenhuma regra ainda.',
    'rules.placeholder': 'Adicionar regra (ex: Disciplina, Persistência, Constância)',

    'sprints.title': 'Sprints',
    'sprints.empty': 'Nenhuma sprint ainda.',
    'sprints.active': 'ativa',
    'sprints.activate': 'Ativar',
    'sprints.placeholder': 'Nova sprint (ex: Sprint 1)',
    'sprints.rename': 'Renomear sprint',
    'sprints.confirmDelete.title': 'Excluir sprint',
    'sprints.confirmDelete.message': 'Excluir a sprint "{name}"? As tarefas associadas ficarão sem sprint.',

    'diagrams.title': 'Diagramas',
    'diagrams.count': '{count} diagrama(s)',
    'diagrams.new': 'Novo diagrama...',
    'diagrams.empty.title': 'Nenhum diagrama ainda',
    'diagrams.empty.description': 'Crie o primeiro diagrama para visualizar suas ideias.',
    'diagrams.rename': 'Renomear diagrama',
    'diagrams.confirmDelete.title': 'Excluir diagrama',
    'diagrams.confirmDelete.message': 'Excluir "{name}"? Esta ação não pode ser desfeita.',
    'diagrams.saved': 'Diagrama salvo',
    'diagrams.savedMessage': 'Alterações salvas.',
    'diagrams.saveError': 'Erro ao salvar',
    'diagrams.back': 'Voltar',
    'diagrams.options': 'Opções do diagrama',
    'diagrams.saveAction': 'Salvar',
    'diagrams.importAction': 'Importar',

    'labels.title': 'Etiquetas',
    'labels.none': 'Sem etiquetas',
    'labels.add': 'Adicionar etiqueta',
    'labels.newPlaceholder': 'Nova etiqueta...',

    'comments.title': 'Comentários',
    'comments.none': 'Nenhum comentário ainda.',
    'comments.placeholder': 'Escreva um comentário...',
    'comments.send': 'Comentar',
    'comments.delete': 'Excluir comentário',

    'error.loadFailed': 'Não foi possível carregar os dados.',
    'error.retry': 'Tentar novamente',

    'onboarding.welcome': 'Bem-vindo ao Ordo',
    'onboarding.subtitle': 'Organize suas tarefas, sprints e projetos em um só lugar.',
    'onboarding.step1.title': 'Crie seu primeiro projeto',
    'onboarding.step1.description': 'Projetos agrupam tarefas relacionadas. Cada projeto tem seu próprio quadro Kanban.',
    'onboarding.step2.title': 'Adicione tarefas às colunas',
    'onboarding.step2.description': 'Colunas representam etapas como "A fazer", "Em andamento" e "Concluído". Arraste as tarefas entre elas.',
    'onboarding.step3.title': 'Acompanhe com sprints e regras',
    'onboarding.step3.description': 'Use sprints para ciclos de trabalho e regras para manter o foco.',
    'onboarding.cta': 'Criar meu primeiro projeto',
    'onboarding.namePlaceholder': 'Nome do projeto...',
    'onboarding.start': 'Começar a usar',
  },
  en: {
    'app.name': 'Ordo',
    'app.settings': 'Settings',
    'app.theme': 'Appearance',
    'app.theme.light': 'Light',
    'app.theme.dark': 'Dark',
    'app.theme.system': 'System',
    'app.language': 'Language',
    'app.language.pt': 'Português',
    'app.language.en': 'English',
    'app.auth.title': 'Authentication',
    'app.auth.description': 'Enter the access token to use Ordo.',
    'app.auth.placeholder': 'Access token',
    'app.auth.submit': 'Sign in',
    'app.auth.error': 'Authentication failed',
    'app.error.createProject': 'Failed to create project',
    'app.error.deleteProject': 'Failed to delete project',
    'app.error.renameProject': 'Failed to rename project',

    'header.toggleSidebar': 'Toggle sidebar',
    'header.recentTickets': 'Recent tickets',
    'header.recentDiagrams': 'Recent diagrams',
    'header.noRecentTickets': 'No tickets yet',
    'header.noRecentDiagrams': 'No diagrams yet',

    'home.title': 'Home',
    'home.subtitle': 'Your recent items across all projects',
    'home.recentTickets': 'Recent tickets',
    'home.recentDiagrams': 'Recent diagrams',
    'home.noTickets': 'No tickets yet.',
    'home.noDiagrams': 'No diagrams yet.',
    'home.viewAllTickets': 'View all',
    'home.viewAllDiagrams': 'View all',

    'nav.allTickets': 'All tickets',
    'nav.diagrams': 'Diagrams',
    'nav.home': 'Home',
    'nav.projects': 'Projects',
    'nav.newProject': 'New project...',
    'nav.createProject': 'Create project',
    'nav.rename': 'Rename',
    'nav.delete': 'Delete',
    'nav.renameProject': 'Rename project',
    'nav.noProjects': 'No projects yet. Use the field above to create your first one.',
    'nav.optionsProject': 'Project options',

    'common.cancel': 'Cancel',
    'common.save': 'Save',
    'common.delete': 'Delete',
    'common.add': 'Add',
    'common.create': 'Create',

    'confirm.deleteProject.title': 'Delete project',
    'confirm.deleteProject.message': 'Delete project "{name}"? All its tasks, columns and sprints will be removed.',

    'tickets.title': 'All tickets',
    'tickets.count': '{count} tickets across all projects',
    'tickets.search': 'Search by title or description...',
    'tickets.empty.title': 'No tickets yet',
    'tickets.empty.description': 'Create a project and start organizing your tasks.',

    'list.empty.title': 'No tickets found',
    'list.empty.description': 'Adjust your search or create a new task.',

    'project.newTask': 'New task',
    'project.board': 'Board',
    'project.list': 'List',
    'project.search': 'Search tickets...',
    'project.allSprints': 'All sprints',
    'project.activeSprint': 'Active sprint: {name}',

    'board.empty': 'No tasks',
    'board.newColumn': 'New column',
    'board.columnName': 'Column name',
    'board.doneColumn': 'Done column',
    'board.addColumn': 'Add column',
    'board.addTask': 'Add task',
    'board.optionsColumn': 'Column options',
    'board.renameColumn': 'Rename column',
    'board.confirmDeleteColumn.title': 'Delete column',
    'board.confirmDeleteColumn.message': 'Delete column "{name}"? Tasks will have no column.',

    'card.recurrence.daily': 'Daily',
    'card.recurrence.weekly': 'Weekly',
    'card.recurrence.weeklyDays': 'Weekly ({days})',
    'card.delete': 'Delete task',
    'card.confirmDelete.message': 'Delete "{title}"? This action cannot be undone.',

    'task.title': 'Title',
    'task.titlePlaceholder': 'What needs to be done?',
    'task.description': 'Description',
    'task.descriptionPlaceholder': 'Details (optional)',
    'task.noDescription': 'No description',
    'task.column': 'Column',
    'task.sprint': 'Sprint',
    'task.noSprint': 'No sprint',
    'task.recurrence': 'Recurrence',
    'task.recurrence.none': 'No repeat',
    'task.recurrence.daily': 'Daily',
    'task.recurrence.weekly': 'Weekly',
    'task.priority': 'Priority',
    'task.dueDate': 'Due date',
    'task.create': 'Create task',
    'task.createdAt': 'Created on {created} · Updated on {updated}',
    'task.titlePrefix': 'Task TF-{id}',
    'task.confirmDelete.title': 'Delete task',

    'priority.none': 'No priority',
    'priority.low': 'Low',
    'priority.medium': 'Medium',
    'priority.high': 'High',
    'priority.urgent': 'Urgent',

    'rules.title': 'Rules',
    'rules.empty': 'No rules yet.',
    'rules.placeholder': 'Add a rule (e.g. Discipline, Persistence, Consistency)',

    'sprints.title': 'Sprints',
    'sprints.empty': 'No sprints yet.',
    'sprints.active': 'active',
    'sprints.activate': 'Activate',
    'sprints.placeholder': 'New sprint (e.g. Sprint 1)',
    'sprints.rename': 'Rename sprint',
    'sprints.confirmDelete.title': 'Delete sprint',
    'sprints.confirmDelete.message': 'Delete sprint "{name}"? Associated tasks will have no sprint.',

    'diagrams.title': 'Diagrams',
    'diagrams.count': '{count} diagram(s)',
    'diagrams.new': 'New diagram...',
    'diagrams.empty.title': 'No diagrams yet',
    'diagrams.empty.description': 'Create your first diagram to visualize your ideas.',
    'diagrams.rename': 'Rename diagram',
    'diagrams.confirmDelete.title': 'Delete diagram',
    'diagrams.confirmDelete.message': 'Delete "{name}"? This action cannot be undone.',
    'diagrams.saved': 'Diagram saved',
    'diagrams.savedMessage': 'Changes saved.',
    'diagrams.saveError': 'Failed to save',
    'diagrams.back': 'Back',
    'diagrams.options': 'Diagram options',
    'diagrams.saveAction': 'Save',
    'diagrams.importAction': 'Import',

    'labels.title': 'Labels',
    'labels.none': 'No labels',
    'labels.add': 'Add label',
    'labels.newPlaceholder': 'New label...',

    'comments.title': 'Comments',
    'comments.none': 'No comments yet.',
    'comments.placeholder': 'Write a comment...',
    'comments.send': 'Comment',
    'comments.delete': 'Delete comment',

    'error.loadFailed': 'Could not load the data.',
    'error.retry': 'Try again',

    'onboarding.welcome': 'Welcome to Ordo',
    'onboarding.subtitle': 'Organize your tasks, sprints and projects in one place.',
    'onboarding.step1.title': 'Create your first project',
    'onboarding.step1.description': 'Projects group related tasks. Each project has its own Kanban board.',
    'onboarding.step2.title': 'Add tasks to columns',
    'onboarding.step2.description': 'Columns represent stages like "To do", "In progress" and "Done". Drag tasks between them.',
    'onboarding.step3.title': 'Track with sprints and rules',
    'onboarding.step3.description': 'Use sprints for work cycles and rules to stay focused.',
    'onboarding.cta': 'Create my first project',
    'onboarding.namePlaceholder': 'Project name...',
    'onboarding.start': 'Get started',
  },
};

export function translate(locale: Locale, key: string, params?: Record<string, string | number>): string {
  let s = translations[locale]?.[key] ?? translations.pt[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      s = s.split(`{${k}}`).join(String(v));
    }
  }
  return s;
}

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function initialLocale(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'en' ? 'en' : 'pt';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    document.documentElement.lang = locale === 'en' ? 'en' : 'pt-BR';
  }, [locale]);

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    localStorage.setItem(STORAGE_KEY, l);
  };

  const t = (key: string, params?: Record<string, string | number>) =>
    translate(locale, key, params);

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
