export type StreakSubTab = 'quests' | 'badges';
export type BadgeFilter = 'all' | 'unlocked' | 'in-progress';
export type CalendarDayStatus = 'done' | 'frozen' | 'today' | 'empty';

export interface QuestItem {
  readonly id: string;
  readonly icon: string;
  readonly iconTheme: 'green' | 'blue' | 'gold';
  readonly title: string;
  readonly current: number;
  readonly target: number;
  readonly completed: boolean;
  readonly rewardLabel?: string;
  readonly progressTheme: 'green' | 'gold' | 'blue';
}

export interface CalendarDayCell {
  readonly day: number | null;
  readonly status: CalendarDayStatus;
  readonly tooltip?: string;
}

export interface CalendarMonthData {
  readonly label: string;
  readonly cells: readonly CalendarDayCell[];
}

export interface LeaderboardEntry {
  readonly rank: number;
  readonly handle: string;
  readonly department: string;
  readonly initials: string;
  readonly avatarBg: string;
  readonly avatarFg: string;
  readonly streakDays: number;
  readonly isCurrentUser?: boolean;
}

export interface AchievementBadge {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: string;
  readonly iconColor: string;
  readonly circleBg: string;
  readonly circleBorder: string;
  readonly status: 'unlocked' | 'in-progress';
  readonly statusLabel: string;
  readonly current: number;
  readonly target: number;
  readonly progressTheme: 'green' | 'blue';
}

export const DAILY_QUESTS: readonly QuestItem[] = [
  {
    id: 'daily-1',
    icon: 'check',
    iconTheme: 'green',
    title: 'Criar 1 nova questão ou revisar 1 questão de colega',
    current: 1,
    target: 1,
    completed: true,
    rewardLabel: 'CONCLUÍDA +10 XP',
    progressTheme: 'green',
  },
  {
    id: 'daily-2',
    icon: 'find_in_page',
    iconTheme: 'blue',
    title: 'Maratona de Revisão: Revisar 3 questões pendentes',
    current: 2,
    target: 3,
    completed: false,
    progressTheme: 'green',
  },
];

export const WEEKLY_QUESTS: readonly QuestItem[] = [
  {
    id: 'weekly-1',
    icon: 'menu_book',
    iconTheme: 'gold',
    title: 'Elaborar 5 questões aprovadas para o Banco de Questões',
    current: 3,
    target: 5,
    completed: false,
    progressTheme: 'gold',
  },
  {
    id: 'weekly-2',
    icon: 'forum',
    iconTheme: 'green',
    title: 'Deixar 4 comentários construtivos em revisões por pares',
    current: 4,
    target: 4,
    completed: true,
    progressTheme: 'green',
  },
];

export const LEADERBOARD_ENTRIES: readonly LeaderboardEntry[] = [
  {
    rank: 1,
    handle: '@prof_ana_clara',
    department: 'Eng. de Software',
    initials: 'AC',
    avatarBg: '#FFF4E5',
    avatarFg: '#B85D00',
    streakDays: 42,
  },
  {
    rank: 2,
    handle: '@prof_marcos',
    department: 'Cálculo e Física',
    initials: 'PM',
    avatarBg: '#EAECEF',
    avatarFg: '#24292F',
    streakDays: 31,
  },
  {
    rank: 3,
    handle: '@prof_esdras',
    department: 'Eng. da Computação',
    initials: 'PE',
    avatarBg: '#D8E2FF',
    avatarFg: '#004493',
    streakDays: 12,
    isCurrentUser: true,
  },
  {
    rank: 4,
    handle: '@prof_juliana',
    department: 'Sistemas de Info',
    initials: 'PJ',
    avatarBg: '#F0F4FC',
    avatarFg: '#424753',
    streakDays: 9,
  },
  {
    rank: 5,
    handle: '@prof_roberto',
    department: 'Banco de Dados',
    initials: 'PR',
    avatarBg: '#F0F4FC',
    avatarFg: '#424753',
    streakDays: 7,
  },
];

export const ACHIEVEMENT_BADGES: readonly AchievementBadge[] = [
  {
    id: 'badge-curator',
    name: 'Curador Acadêmico',
    description: 'Revisou 50 questões de colegas para manter o banco afiado!',
    icon: 'shield',
    iconColor: '#58CC02',
    circleBg: '#FFF8DC',
    circleBorder: '#FFC800',
    status: 'unlocked',
    statusLabel: 'Conquistada em 18/10/2026',
    current: 50,
    target: 50,
    progressTheme: 'green',
  },
  {
    id: 'badge-flame',
    name: 'Chama Ininterrupta',
    description: 'Manteve uma sequência ativa de missões diárias por 14 dias seguidos.',
    icon: 'local_fire_department',
    iconColor: '#FF9600',
    circleBg: '#FFF4E5',
    circleBorder: '#FF9600',
    status: 'unlocked',
    statusLabel: 'Conquistada em 29/09/2026',
    current: 14,
    target: 14,
    progressTheme: 'green',
  },
  {
    id: 'badge-centurion',
    name: 'Autor Centenário',
    description: 'Obtenha 100 questões elaboradas aprovadas no banco oficial.',
    icon: 'history_edu',
    iconColor: '#AFAFAF',
    circleBg: '#F7F7F7',
    circleBorder: '#E5E5E5',
    status: 'in-progress',
    statusLabel: 'Nível 2/3',
    current: 42,
    target: 100,
    progressTheme: 'blue',
  },
  {
    id: 'badge-multidisciplinary',
    name: 'Mestre Multidisciplinar',
    description: 'Contribua com questões aprovadas em 5 disciplinas diferentes.',
    icon: 'school',
    iconColor: '#AFAFAF',
    circleBg: '#F7F7F7',
    circleBorder: '#E5E5E5',
    status: 'in-progress',
    statusLabel: 'Em progresso',
    current: 3,
    target: 5,
    progressTheme: 'green',
  },
];

export const CALENDAR_MONTHS: readonly CalendarMonthData[] = [
  {
    label: 'Nov 2026',
    cells: [
      { day: 1, status: 'done', tooltip: '01 Nov: Sequência mantida! 1 questão elaborada' },
      { day: 2, status: 'done', tooltip: '02 Nov: Sequência mantida! 2 questões revisadas' },
      { day: 3, status: 'done', tooltip: '03 Nov: Sequência mantida! 1 questão elaborada' },
      { day: 4, status: 'frozen', tooltip: '04 Nov: Congelamento usado! Sequência protegida' },
      { day: 5, status: 'done', tooltip: '05 Nov: Sequência mantida! 1 questão revisada' },
      { day: 6, status: 'empty' },
      { day: 7, status: 'empty' },
      { day: 8, status: 'done', tooltip: '08 Nov: Sequência mantida! 2 questões elaboradas' },
      { day: 9, status: 'done', tooltip: '09 Nov: Sequência mantida! 1 questão revisada' },
      { day: 10, status: 'done', tooltip: '10 Nov: Sequência mantida! 1 questão elaborada' },
      { day: 11, status: 'done', tooltip: '11 Nov: Sequência mantida! 3 questões revisadas' },
      { day: 12, status: 'done', tooltip: '12 Nov: Sequência mantida! 1 questão elaborada' },
      { day: 13, status: 'frozen', tooltip: '13 Nov: Congelamento usado! Sequência protegida' },
      { day: 14, status: 'done', tooltip: '14 Nov: Sequência mantida! 2 questões revisadas' },
      { day: 15, status: 'done', tooltip: '15 Nov: Sequência mantida! 1 questão elaborada' },
      { day: 16, status: 'done', tooltip: '16 Nov: Sequência mantida! 2 questões revisadas' },
      { day: 17, status: 'done', tooltip: '17 Nov: Sequência mantida! 1 questão elaborada' },
      { day: 18, status: 'done', tooltip: '18 Nov: Sequência mantida! 1 questão revisada' },
      { day: 19, status: 'done', tooltip: '19 Nov: Sequência mantida! 2 questões elaboradas' },
      { day: 20, status: 'done', tooltip: '20 Nov: Sequência mantida! 1 questão revisada' },
      { day: 21, status: 'empty' },
    ],
  },
  {
    label: 'Dez 2026',
    cells: [
      { day: null, status: 'empty' },
      { day: null, status: 'empty' },
      { day: 1, status: 'done', tooltip: '01 Dez: Sequência mantida! 1 questão elaborada' },
      { day: 2, status: 'done', tooltip: '02 Dez: Sequência mantida! 2 questões revisadas' },
      { day: 3, status: 'done', tooltip: '03 Dez: Sequência mantida! 2 questões revisadas' },
      { day: 4, status: 'frozen', tooltip: '04 Dez: Congelamento usado! Sequência protegida' },
      { day: 5, status: 'done', tooltip: '05 Dez: Sequência mantida! 1 questão elaborada' },
      { day: 6, status: 'done', tooltip: '06 Dez: Sequência mantida! 3 questões revisadas' },
      { day: 7, status: 'done', tooltip: '07 Dez: Sequência mantida! 1 questão elaborada' },
      { day: 8, status: 'done', tooltip: '08 Dez: Sequência mantida! 2 questões revisadas' },
      { day: 9, status: 'done', tooltip: '09 Dez: Sequência mantida! 1 questão elaborada' },
      { day: 10, status: 'done', tooltip: '10 Dez: Sequência mantida! 2 questões revisadas' },
      { day: 11, status: 'done', tooltip: '11 Dez: Sequência mantida! 1 questão elaborada' },
      { day: 12, status: 'today', tooltip: '12 Dez: Hoje! Conclua mais 1 tarefa para garantir o dia' },
      { day: 13, status: 'empty' },
      { day: 14, status: 'empty' },
      { day: 15, status: 'empty' },
      { day: 16, status: 'empty' },
      { day: 17, status: 'empty' },
      { day: 18, status: 'empty' },
      { day: 19, status: 'empty' },
    ],
  },
];
