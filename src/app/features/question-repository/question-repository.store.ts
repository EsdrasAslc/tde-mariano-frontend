import { Injectable, signal } from '@angular/core';
import {
  RepositoryCourseFolder,
  RepositoryQuestionComment,
  RepositoryQuestionItem,
  RepositoryQuestionStatus,
  RepositorySubjectFolder,
  RepositorySubtopicFolder,
} from './question-repository.models';

const HARMONIC_OSCILLATOR_SVG = `<svg aria-label="Espectro discreto de energia de um oscilador harmônico quântico 1D" viewBox="0 0 460 210" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:460px;height:auto;display:block;margin:0 auto;">
  <path d="M 70 20 Q 190 260 310 20" fill="none" stroke="#c2c6d6" stroke-dasharray="4 4" stroke-width="1.75"/>
  <line stroke="#0969da" stroke-linecap="round" stroke-width="2.5" x1="115" x2="265" y1="165" y2="165"/>
  <line stroke="#0969da" stroke-linecap="round" stroke-width="2.5" x1="102" x2="278" y1="125" y2="125"/>
  <line stroke="#0969da" stroke-linecap="round" stroke-width="2.5" x1="90" x2="290" y1="85" y2="85"/>
  <line stroke="#0969da" stroke-linecap="round" stroke-width="2.5" x1="78" x2="302" y1="45" y2="45"/>
  <text fill="#171c22" font-family="JetBrains Mono, monospace" font-size="12" font-weight="500" x="315" y="169">E₀ = 1/2 ℏω</text>
  <text fill="#171c22" font-family="JetBrains Mono, monospace" font-size="12" font-weight="500" x="315" y="129">E₁ = 3/2 ℏω</text>
  <text fill="#171c22" font-family="JetBrains Mono, monospace" font-size="12" font-weight="500" x="315" y="89">E₂ = 5/2 ℏω</text>
  <text fill="#171c22" font-family="JetBrains Mono, monospace" font-size="12" font-weight="500" x="315" y="49">E₃ = 7/2 ℏω</text>
  <line stroke="#424753" stroke-width="1.5" x1="45" x2="45" y1="162" y2="128"/>
  <polygon fill="#424753" points="45,125 41,132 49,132"/>
  <polygon fill="#424753" points="45,165 41,158 49,158"/>
  <text fill="#424753" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" x="8" y="149">ΔE=ℏω</text>
</svg>`;

const INITIAL_COURSES: readonly RepositoryCourseFolder[] = [
  {
    id: 'course-eng-comp',
    slug: 'eng-computacao',
    name: 'Engenharia da Computação',
    code: 'ENG-CMP',
    updatedLabel: 'há 2 horas',
  },
  {
    id: 'course-sis-info',
    slug: 'sistemas-de-informacao',
    name: 'Sistemas de Informação',
    code: 'SIS-INF',
    updatedLabel: 'ontem',
  },
];

const INITIAL_SUBJECTS: readonly RepositorySubjectFolder[] = [
  {
    id: 'subj-aed',
    courseId: 'course-eng-comp',
    slug: 'algoritmos-e-estruturas-de-dados',
    name: 'Algoritmos e Estruturas de Dados',
    code: 'CMP-204',
    updatedLabel: 'há 3 horas',
  },
  {
    id: 'subj-sd',
    courseId: 'course-eng-comp',
    slug: 'sistemas-distribuidos',
    name: 'Sistemas Distribuídos',
    code: 'CMP-401',
    updatedLabel: 'há 5 horas',
  },
  {
    id: 'subj-fq',
    courseId: 'course-eng-comp',
    slug: 'fisica-quantica-e-termodinamica',
    name: 'Física Quântica e Termodinâmica',
    code: 'PHY-330',
    updatedLabel: 'ontem',
  },
  {
    id: 'subj-calc2',
    courseId: 'course-eng-comp',
    slug: 'calculo-diferencial-integral-ii',
    name: 'Cálculo Diferencial e Integral II',
    code: 'MAT-202',
    updatedLabel: 'Out 2026',
  },
  {
    id: 'subj-bd',
    courseId: 'course-sis-info',
    slug: 'banco-de-dados-avancado',
    name: 'Banco de Dados Avançado',
    code: 'CMP-310',
    updatedLabel: 'Out 2026',
  },
];

const INITIAL_SUBTOPICS: readonly RepositorySubtopicFolder[] = [
  {
    id: 'sub-grafos',
    subjectId: 'subj-aed',
    slug: 'grafos-e-componentes-conexas',
    name: 'Grafos e Componentes Conexas',
    updatedLabel: 'há 3 horas',
  },
  {
    id: 'sub-escalabilidade',
    subjectId: 'subj-sd',
    slug: 'escalabilidade-e-balanceamento',
    name: 'Escalabilidade e Balanceamento',
    updatedLabel: 'há 5 horas',
  },
  {
    id: 'sub-mecanica-estatistica',
    subjectId: 'subj-fq',
    slug: 'mecanica-estatistica-quantica',
    name: 'Mecânica Estatística Quântica',
    updatedLabel: 'há 3 horas',
  },
  {
    id: 'sub-integrais-duplas',
    subjectId: 'subj-calc2',
    slug: 'integrais-duplas-polares',
    name: 'Integrais Duplas em Coordenadas Polares',
    updatedLabel: 'Out 2026',
  },
  {
    id: 'sub-indexacao',
    subjectId: 'subj-bd',
    slug: 'arvores-b-plus-e-isolamento',
    name: 'Árvores B+ e Isolamento de Transações',
    updatedLabel: 'Out 2026',
  },
];

const INITIAL_QUESTIONS: readonly RepositoryQuestionItem[] = [
  {
    id: 9480,
    uid: '#Q-9480',
    courseId: 'course-eng-comp',
    subjectId: 'subj-fq',
    subtopicId: 'sub-mecanica-estatistica',
    title:
      'Função de Partição Canônica Z para um Conjunto de N Osciladores Harmônicos Quânticos Não Interagentes',
    stem: [
      'Considere um conjunto de $N$ osciladores harmônicos quânticos unidimensionais, indistinguíveis e não interagentes, em equilíbrio térmico com um reservatório à temperatura absoluta $T$ (onde $\\beta = \\frac{1}{k_B T}$). O hamiltoniano total do sistema é dado por:',
      '',
      '$$H = \\sum_{i=1}^{N} \\hbar \\omega \\left(n_i + \\frac{1}{2}\\right), \\quad n_i \\in \\mathbb{N}_0$$',
      '',
      'Utilizando o formalismo do ensemble canônico e levando em consideração a indistinguibilidade quântica, determine a expressão exata para a **função de partição canônica de N partículas** $Z_N(T)$.',
    ].join('\n'),
    figure: {
      id: 'fig-oscilador-1d',
      caption: 'Figura 1: Espaçamento dos níveis de energia para um oscilador harmônico quântico 1D.',
      svgMarkup: HARMONIC_OSCILLATOR_SVG,
    },
    format: 'single-choice',
    difficulty: 'hard',
    difficultyIndex: '0.82',
    bloomLevel: 'analyze',
    status: 'await_revision',
    usedInExamsCount: 7,
    authorName: 'Prof. L. Boltzmann',
    authorHandle: '@l_boltzmann',
    authorEmail: 'boltzmann@unifan.edu.br',
    authorInitials: 'LB',
    updatedLabel: 'há 3 horas',
    activitySummary: 'Aberta há 3h por @l_boltzmann • Última resposta de @prof_chandrasekhar há 20m',
    upvotes: 14,
    upvotedByMe: false,
    alternatives: [
      {
        label: 'A',
        expression: '$Z_N = \\left[\\frac{e^{-\\beta\\hbar\\omega/2}}{1 - e^{-\\beta\\hbar\\omega}}\\right]^N$',
        rationale: 'Desconsidera o fator de correção de Gibbs $1/N!$ necessário para partículas indistinguíveis.',
        isCorrect: false,
      },
      {
        label: 'B',
        expression: '$Z_N = \\frac{1}{N!}\\left[\\frac{e^{-\\beta\\hbar\\omega/2}}{1 - e^{-\\beta\\hbar\\omega}}\\right]^N$',
        rationale: 'Aplica corretamente a série geométrica de $Z_1$ elevada a $N$ com o fator de indistinguibilidade $1/N!$.',
        isCorrect: true,
      },
      {
        label: 'C',
        expression: '$Z_N = \\frac{1}{N!}\\left[\\frac{1}{1 - e^{-\\beta\\hbar\\omega}}\\right]^N$',
        rationale: 'Omite a energia de ponto zero $\\frac{1}{2}\\hbar\\omega$ no numerador de $Z_1$.',
        isCorrect: false,
      },
      {
        label: 'D',
        expression: '$Z_N = \\left[2\\sinh\\left(\\frac{\\beta\\hbar\\omega}{2}\\right)\\right]^N$',
        rationale: 'Inverte o seno hiperbólico ($Z_1 = [2\\sinh(\\beta\\hbar\\omega/2)]^{-1}$) e omite o fator $1/N!$.',
        isCorrect: false,
      },
      {
        label: 'E',
        expression: '$Z_N = N!\\left[\\frac{e^{-\\beta\\hbar\\omega/2}}{1 - e^{-\\beta\\hbar\\omega}}\\right]^N$',
        rationale: 'Multiplica por $N!$ em vez de dividir, superestimando a contagem de microestados.',
        isCorrect: false,
      },
    ],
    teachingNotes:
      'Para um único oscilador harmônico quântico 1D, a função de partição é $Z_1 = \\sum_{n=0}^{\\infty} e^{-\\beta\\hbar\\omega(n + 1/2)} = \\frac{e^{-\\beta\\hbar\\omega/2}}{1 - e^{-\\beta\\hbar\\omega}}$. Como os $N$ osciladores são não interagentes e indistinguíveis no limite clássico de ocupação, incluímos o fator de correção de Gibbs $1/N!$, obtendo $Z_N = (Z_1)^N / N!$.',
    comments: [
      {
        id: 'c-9480-1',
        authorName: 'Prof. Chandrasekhar',
        authorHandle: '@prof_chandrasekhar',
        authorInitials: 'PC',
        avatarBg: '#D8E2FF',
        avatarFg: '#004493',
        createdAtLabel: 'há 2 dias',
        content:
          'Apliquei esta questão na AV2 do semestre passado. Cerca de 35% dos alunos esqueceram o fator 1/N! de Gibbs e marcaram a Alternativa A — excelente discriminador conceitual.',
      },
      {
        id: 'c-9480-2',
        authorName: 'Prof. Esdras',
        authorHandle: '@prof_esdras',
        authorInitials: 'PE',
        avatarBg: '#E8F9DF',
        avatarFg: '#00531E',
        createdAtLabel: 'há 5 dias',
        content:
          'O diagrama de níveis de energia está super claro para os alunos. Vou incluir no banco da prova final de PHY-330.',
      },
    ],
  },
  {
    id: 9477,
    uid: '#Q-9477',
    courseId: 'course-eng-comp',
    subjectId: 'subj-aed',
    subtopicId: 'sub-grafos',
    title:
      'Complexidade Assintótica e Custo de Memória do Algoritmo de Tarjan para Componentes Fortemente Conexas',
    stem: [
      'Considere um grafo direcionado $G = (V, E)$ representado por listas de adjacência. O algoritmo de **Tarjan** identifica todas as componentes fortemente conexas (SCCs) em uma única travessia em profundidade (DFS), mantendo uma pilha auxiliar e os vetores `disc[]` e `low[]`.',
      '',
      '```java',
      'void dfs(int u) {',
      '  disc[u] = low[u] = ++timer;',
      '  stack.push(u); onStack[u] = true;',
      '  for (int v : adj.get(u)) {',
      '    if (disc[v] == 0) { dfs(v); low[u] = Math.min(low[u], low[v]); }',
      '    else if (onStack[v]) { low[u] = Math.min(low[u], disc[v]); }',
      '  }',
      '}',
      '```',
      '',
      'Assinale a alternativa que apresenta corretamente a complexidade de tempo e de espaço auxiliar no pior caso.',
    ].join('\n'),
    format: 'single-choice',
    difficulty: 'medium',
    bloomLevel: 'apply',
    status: 'approved',
    usedInExamsCount: 12,
    authorName: 'Prof. R. Tarjan',
    authorHandle: '@r_tarjan',
    authorEmail: 'tarjan@unifan.edu.br',
    authorInitials: 'RT',
    reviewedByLabel: 'Aprovada pela Coordenação',
    updatedLabel: 'há 2 dias',
    activitySummary: 'Aprovada há 2 dias por @r_tarjan • Verificada pela Coordenação',
    upvotes: 85,
    upvotedByMe: false,
    alternatives: [
      {
        label: 'A',
        expression: 'Tempo $O(|V| + |E|)$ e espaço auxiliar $O(|V|)$',
        rationale: 'Cada vértice e aresta é visitado uma única vez; pilha e vetores auxiliares crescem linearmente com $|V|$.',
        isCorrect: true,
      },
      {
        label: 'B',
        expression: 'Tempo $O(|V| \\cdot |E|)$ e espaço auxiliar $O(|V|)$',
        rationale: 'Superestima o custo temporal ao assumir reprocessamento completo de arestas por vértice.',
        isCorrect: false,
      },
      {
        label: 'C',
        expression: 'Tempo $O(|V| + |E|)$ e espaço auxiliar $O(|V|^2)$',
        rationale: 'Confunde lista de adjacência com matriz de adjacência.',
        isCorrect: false,
      },
      {
        label: 'D',
        expression: 'Tempo $O(|E| \\log |V|)$ e espaço auxiliar $O(|E|)$',
        rationale: 'Complexidade típica de Dijkstra com heap binário, não de DFS pura.',
        isCorrect: false,
      },
      {
        label: 'E',
        expression: 'Tempo $O(|V|^2)$ e espaço auxiliar $O(|V| + |E|)$',
        rationale: 'Não corresponde à implementação com listas de adjacência.',
        isCorrect: false,
      },
    ],
    teachingNotes:
      'Diferente de Kosaraju (que executa duas passagens DFS e constrói o grafo transposto), o algoritmo de Tarjan realiza apenas uma passagem DFS mantendo invariantes de pilha em $O(|V| + |E|)$ de tempo e $O(|V|)$ de espaço auxiliar.',
    comments: [
      {
        id: 'c-9477-1',
        authorName: 'Profa. Ana Clara',
        authorHandle: '@prof_ana_clara',
        authorInitials: 'AC',
        avatarBg: '#FFF4E5',
        avatarFg: '#B85D00',
        createdAtLabel: 'há 1 dia',
        content: 'Trecho em Java ficou muito legível e direto ao ponto para a turma do 4º período.',
      },
    ],
  },
  {
    id: 9465,
    uid: '#Q-9465',
    courseId: 'course-eng-comp',
    subjectId: 'subj-sd',
    subtopicId: 'sub-escalabilidade',
    title:
      'Discursiva: Escalonamento Horizontal e Balanceamento de Carga em Arquiteturas Distribuídas de Tempo Real',
    stem: [
      'Uma plataforma de telemetria acadêmica recebe picos de $12\\,000$ requisições por segundo durante o período de matrícula. Atualmente, a aplicação mantém sessões de usuário em memória local no servidor de aplicação.',
      '',
      'Explique **dois gargalos arquiteturais** que impedem o escalonamento horizontal imediato dessa solução e proponha uma estratégia de balanceamento de carga com tolerância a falhas.',
    ].join('\n'),
    format: 'free-proof',
    difficulty: 'hard',
    bloomLevel: 'evaluate',
    status: 'revision_requested',
    usedInExamsCount: 0,
    authorName: 'Prof. Esdras',
    authorHandle: '@prof_esdras',
    authorEmail: 'esdras@unifan.edu.br',
    authorInitials: 'PE',
    updatedLabel: 'há 5 horas',
    activitySummary: 'Aberta há 5h por @prof_esdras • 2 professores discutindo critérios da rubrica',
    upvotes: 9,
    upvotedByMe: false,
    alternatives: [],
    freeProofSolution:
      '1) Sessão em memória cria estado acoplado (stateful), exigindo sticky sessions ou causando perda de autenticação em falhas de réplica. 2) Banco de dados único sem pool/réplicas de leitura vira ponto único de estrangulamento. Solução: externalizar sessões para Redis/JWT stateless + balanceador L7 (Nginx/Envoy) com health checks ativos e circuit breaker.',
    freeProofRubric:
      '40% identificação clara do estado em memória; 30% gargalo de persistência/SPOF; 30% coerência da proposta com health checks e statelessness.',
    teachingNotes:
      'Valorize respostas que diferenciem balanceamento L4 vs L7 e discutam o trade-off entre sticky sessions e externalização de estado.',
    comments: [
      {
        id: 'c-9465-1',
        authorName: 'Prof. Roberto',
        authorHandle: '@prof_roberto',
        authorInitials: 'PR',
        avatarBg: '#F0F4FC',
        avatarFg: '#424753',
        createdAtLabel: 'há 3 horas',
        content:
          'Sugestão: explicitar na rubrica se o uso de JWT com refresh token rotacionado também pontua integralmente no critério de externalização de estado.',
      },
    ],
  },
  {
    id: 9451,
    uid: '#Q-9451',
    courseId: 'course-eng-comp',
    subjectId: 'subj-calc2',
    subtopicId: 'sub-integrais-duplas',
    title: 'Integrais Duplas sobre Regiões Polares — Área e Volume sob Paraboloide',
    stem: [
      'Calcule o valor numérico da integral dupla sobre o disco $D = \\{(x,y) \\in \\mathbb{R}^2 : x^2 + y^2 \\le 4\\}$:',
      '',
      '$$I = \\iint_D (x^2 + y^2)\\,dA$$',
      '',
      'Informe o valor numérico aproximado com duas casas decimais (considere $\\pi \\approx 3{,}1416$).',
    ].join('\n'),
    format: 'numerical',
    difficulty: 'medium',
    bloomLevel: 'apply',
    status: 'approved',
    usedInExamsCount: 5,
    authorName: 'Prof. Marcos',
    authorHandle: '@prof_marcos',
    authorEmail: 'marcos@unifan.edu.br',
    authorInitials: 'PM',
    reviewedByLabel: 'Aprovada pela Coordenação',
    updatedLabel: 'Out 2026',
    activitySummary: 'Aprovada em Out 2026 por @prof_marcos • Usada em 5 provas',
    upvotes: 27,
    upvotedByMe: false,
    alternatives: [],
    numericalExpected: '25.13',
    numericalTolerance: '0.05',
    numericalUnit: 'u.v.',
    teachingNotes:
      'Convertendo para coordenadas polares ($x^2 + y^2 = r^2$ e $dA = r\\,dr\\,d\\theta$): $I = \\int_0^{2\\pi} \\int_0^2 r^3\\,dr\\,d\\theta = 2\\pi \\cdot \\left[\\frac{r^4}{4}\\right]_0^2 = 8\\pi \\approx 25{,}13$.',
    comments: [],
  },
  {
    id: 9440,
    uid: '#Q-9440',
    courseId: 'course-sis-info',
    subjectId: 'subj-bd',
    subtopicId: 'sub-indexacao',
    title: 'Indexação em Árvores B+ e Níveis de Isolamento de Transações no PostgreSQL',
    stem: [
      'Em um SGBD relacional utilizando índices **B+ Tree** e controle de concorrência MVCC (como no PostgreSQL), qual anomalia de leitura **ainda pode ocorrer** no nível de isolamento padrão `READ COMMITTED`, mas é eliminada no nível `REPEATABLE READ`?',
    ].join('\n'),
    format: 'single-choice',
    difficulty: 'medium',
    bloomLevel: 'understand',
    status: 'approved',
    usedInExamsCount: 4,
    authorName: 'Prof. Roberto',
    authorHandle: '@prof_roberto',
    authorEmail: 'roberto@unifan.edu.br',
    authorInitials: 'PR',
    reviewedByLabel: 'Aprovada pela Coordenação',
    updatedLabel: 'Out 2026',
    activitySummary: 'Aprovada em Out 2026 por @prof_roberto • Verificada pela Coordenação',
    upvotes: 31,
    upvotedByMe: false,
    alternatives: [
      {
        label: 'A',
        expression: 'Leitura suja (*Dirty Read*)',
        rationale: 'O PostgreSQL nunca permite Dirty Read em nenhum nível de isolamento.',
        isCorrect: false,
      },
      {
        label: 'B',
        expression: 'Leitura não repetível (*Non-Repeatable Read*)',
        rationale: 'Em READ COMMITTED cada comando vê um novo snapshot; em REPEATABLE READ o snapshot da transação é fixo.',
        isCorrect: true,
      },
      {
        label: 'C',
        expression: 'Perda de integridade referencial de chave estrangeira',
        rationale: 'Constraints FK são sempre verificadas independentemente do nível de isolamento.',
        isCorrect: false,
      },
      {
        label: 'D',
        expression: 'Corrupção de folhas da Árvore B+ durante `VACUUM`',
        rationale: 'O VACUUM opera de forma concorrente segura com latches internos.',
        isCorrect: false,
      },
      {
        label: 'E',
        expression: 'Escrita fora de transação sem registro no WAL',
        rationale: 'Toda escrita durável passa pelo Write-Ahead Log.',
        isCorrect: false,
      },
    ],
    teachingNotes:
      'No PostgreSQL, o nível REPEATABLE READ implementa Snapshot Isolation, eliminando Dirty Read, Non-Repeatable Read e Phantom Read (mantendo apenas anomalias de Serialization Anomaly, resolvidas por SERIALIZABLE).',
    comments: [],
  },
];

@Injectable({ providedIn: 'root' })
export class QuestionRepositoryStore {
  readonly courses = signal<readonly RepositoryCourseFolder[]>(INITIAL_COURSES);
  readonly subjects = signal<readonly RepositorySubjectFolder[]>(INITIAL_SUBJECTS);
  readonly subtopics = signal<readonly RepositorySubtopicFolder[]>(INITIAL_SUBTOPICS);
  readonly questions = signal<readonly RepositoryQuestionItem[]>(INITIAL_QUESTIONS);

  getQuestionById(id: number): RepositoryQuestionItem | null {
    return this.questions().find((q) => q.id === id) ?? null;
  }

  toggleUpvote(questionId: number): void {
    this.questions.update((list) =>
      list.map((q) => {
        if (q.id !== questionId) {
          return q;
        }
        const nextVoted = !q.upvotedByMe;
        return {
          ...q,
          upvotedByMe: nextVoted,
          upvotes: nextVoted ? q.upvotes + 1 : Math.max(0, q.upvotes - 1),
        };
      }),
    );
  }

  addComment(
    questionId: number,
    payload: {
      readonly authorName: string;
      readonly authorHandle: string;
      readonly content: string;
    },
  ): void {
    const trimmed = payload.content.trim();
    if (!trimmed) {
      return;
    }
    const initials = payload.authorName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'PR';

    const newComment: RepositoryQuestionComment = {
      id: `c-${questionId}-${Date.now()}`,
      authorName: payload.authorName,
      authorHandle: payload.authorHandle,
      authorInitials: initials,
      avatarBg: '#D8E2FF',
      avatarFg: '#004493',
      createdAtLabel: 'agora mesmo',
      content: trimmed,
    };

    this.questions.update((list) =>
      list.map((q) =>
        q.id === questionId
          ? {
              ...q,
              comments: [...q.comments, newComment],
            }
          : q,
      ),
    );
  }

  reviewQuestion(
    questionId: number,
    decision: 'approve' | 'request_revision',
    reviewerName: string,
    reviewerHandle: string,
    note?: string,
  ): void {
    const nextStatus: RepositoryQuestionStatus =
      decision === 'approve' ? 'approved' : 'revision_requested';
    const reviewedByLabel =
      decision === 'approve'
        ? `Aprovada por ${reviewerName}`
        : `Revisão solicitada por ${reviewerName}`;

    this.questions.update((list) =>
      list.map((q) =>
        q.id === questionId
          ? {
              ...q,
              status: nextStatus,
              reviewedByLabel,
              updatedLabel: 'agora mesmo',
            }
          : q,
      ),
    );

    if (note && note.trim()) {
      const prefix = decision === 'approve' ? '[Aprovada] ' : '[Revisão solicitada] ';
      this.addComment(questionId, {
        authorName: reviewerName,
        authorHandle: reviewerHandle,
        content: `${prefix}${note.trim()}`,
      });
    }
  }

  createSubtopicFolder(subjectId: string, name: string): RepositorySubtopicFolder | null {
    const trimmed = name.trim();
    if (!trimmed) {
      return null;
    }
    const slug = trimmed
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const created: RepositorySubtopicFolder = {
      id: `sub-${Date.now()}`,
      subjectId,
      slug: slug || `pasta-${Date.now()}`,
      name: trimmed,
      updatedLabel: 'agora mesmo',
    };

    this.subtopics.update((list) => [...list, created]);
    return created;
  }
}
