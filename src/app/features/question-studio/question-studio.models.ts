export type AssessmentFormat = 'single-choice' | 'multi-select' | 'free-proof' | 'numerical';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'challenging';

export type BloomLevel = 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';

export type AlternativeLabel = 'A' | 'B' | 'C' | 'D' | 'E';

export interface QuestionAlternative {
  readonly id: string;
  readonly label: AlternativeLabel;
  readonly expression: string;
  readonly rationale: string;
  readonly isCorrect: boolean;
}

export interface AttachedFile {
  readonly id: string;
  readonly name: string;
  readonly sizeLabel: string;
  readonly status: 'uploaded' | 'staged';
  readonly description?: string;
}

export interface FreeProofAnswer {
  readonly expectedSolution: string;
  readonly gradingRubric: string;
}

export interface NumericalAnswer {
  readonly expectedValue: string;
  readonly tolerance: string;
  readonly unit: string;
}

export interface TaxonomyState {
  readonly departmentId: string;
  readonly topicId: string;
  readonly bloomLevel: BloomLevel;
  readonly difficulty: DifficultyLevel;
  readonly format: AssessmentFormat;
}

export interface TopicCatalogItem {
  readonly id: string;
  readonly name: string;
}

export interface DepartmentCatalogItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly domain: string;
  readonly topics: readonly TopicCatalogItem[];
}

export interface PsychometricEstimate {
  readonly discrimination: string;
  readonly discriminationLabel: string;
  readonly difficulty: string;
  readonly difficultyLabel: string;
  readonly curvePath: string;
  readonly inflectionX: number;
}

export interface ValidationSummary {
  readonly isValid: boolean;
  readonly katexErrors: readonly string[];
  readonly missingRequirements: readonly string[];
  readonly contentHash: string;
}

export interface GuidelineItem {
  readonly id: string;
  readonly text: string;
  readonly passed: boolean;
}

export interface QuestionDraftState {
  readonly stemId: string;
  readonly uid: string;
  readonly title: string;
  readonly stem: string;
  readonly attachments: readonly AttachedFile[];
  readonly alternatives: readonly QuestionAlternative[];
  readonly freeProof: FreeProofAnswer;
  readonly numerical: NumericalAnswer;
  readonly taxonomy: TaxonomyState;
  readonly savedAtLabel: string;
  readonly sessionId: string;
}

export const DEPARTMENT_CATALOG: readonly DepartmentCatalogItem[] = [
  {
    id: 'phy-201',
    code: 'FIS-201',
    name: 'FIS-201: Mecânica Clássica e Dinâmica',
    domain: 'Dinâmica Clássica',
    topics: [
      { id: 'unit-4', name: 'Unidade 4: Dinâmica Lagrangiana e Hamiltoniana' },
      { id: 'unit-1', name: "Unidade 1: Coordenadas Generalizadas e D'Alembert" },
      { id: 'unit-2', name: 'Unidade 2: Cálculo Variacional e Ação' },
      { id: 'unit-3', name: 'Unidade 3: Movimento de Força Central e Espalhamento' },
      { id: 'unit-5', name: 'Unidade 5: Transformações Canônicas' },
    ],
  },
  {
    id: 'phy-301',
    code: 'FIS-301',
    name: 'FIS-301: Eletrodinâmica Avançada',
    domain: 'Eletromagnetismo',
    topics: [
      { id: 'em-1', name: 'Unidade 1: Equações de Maxwell e Potenciais' },
      { id: 'em-2', name: 'Unidade 2: Ondas Eletromagnéticas em Meios' },
      { id: 'em-3', name: 'Unidade 3: Radiação de Dipolo e Antenas' },
    ],
  },
  {
    id: 'mth-240',
    code: 'MAT-240',
    name: 'MAT-240: Geometria Diferencial',
    domain: 'Geometria e Topologia',
    topics: [
      { id: 'geo-1', name: 'Unidade 1: Curvas Parametrizadas e Frenet-Serret' },
      { id: 'geo-2', name: 'Unidade 2: Primeira e Segunda Formas Fundamentais' },
      { id: 'geo-3', name: 'Unidade 3: Teorema Egregium de Gauss' },
    ],
  },
  {
    id: 'cs-310',
    code: 'COMP-310',
    name: 'COMP-310: Projeto e Análise de Algoritmos',
    domain: 'Algoritmos e Complexidade',
    topics: [
      { id: 'alg-1', name: 'Unidade 1: Divisão e Conquista e Recorrências' },
      { id: 'alg-2', name: 'Unidade 2: Programação Dinâmica e Fluxos' },
      { id: 'alg-3', name: 'Unidade 3: NP-Completude e Aproximação' },
    ],
  },
];

export const BLOOM_OPTIONS: readonly { readonly value: BloomLevel; readonly label: string }[] = [
  { value: 'remember', label: 'Nível 1 - Lembrar' },
  { value: 'understand', label: 'Nível 2 - Compreender' },
  { value: 'apply', label: 'Nível 3 - Aplicar' },
  { value: 'analyze', label: 'Nível 4 - Analisar' },
  { value: 'evaluate', label: 'Nível 5 - Avaliar' },
  { value: 'create', label: 'Nível 6 - Criar' },
];

export const DIFFICULTY_OPTIONS: readonly {
  readonly value: DifficultyLevel;
  readonly label: string;
}[] = [
  { value: 'easy', label: 'Fácil (Taxa de acerto esperada > 75%)' },
  { value: 'medium', label: 'Média (Taxa de acerto esperada 45–75%)' },
  { value: 'hard', label: 'Difícil (Taxa de acerto esperada 25–45%)' },
  { value: 'challenging', label: 'Desafiadora (Nível olímpico < 25%)' },
];

export const FORMAT_OPTIONS: readonly {
  readonly value: AssessmentFormat;
  readonly label: string;
  readonly badgeLabel: string;
}[] = [
  {
    value: 'single-choice',
    label: 'Múltipla Escolha (Gabarito Único [A–E])',
    badgeLabel: 'Múltipla Escolha [A–E]',
  },
  {
    value: 'multi-select',
    label: 'Múltipla Seleção (Vários Gabaritos Válidos)',
    badgeLabel: 'Múltipla Seleção',
  },
  {
    value: 'free-proof',
    label: 'Derivação Simbólica / Demonstração Discursiva',
    badgeLabel: 'Discursiva / Prova',
  },
  {
    value: 'numerical',
    label: 'Valor Numérico com Tolerância',
    badgeLabel: 'Numérica (±)',
  },
];

export const PSYCHOMETRIC_BY_DIFFICULTY: Record<DifficultyLevel, PsychometricEstimate> = {
  easy: {
    discrimination: '1.12',
    discriminationLabel: 'Separabilidade Moderada',
    difficulty: '-0.85',
    difficultyLabel: 'Quartil Inferior',
    curvePath: 'M0,34 C35,32 55,20 75,10 C105,3 145,2 200,2',
    inflectionX: 65,
  },
  medium: {
    discrimination: '1.48',
    discriminationLabel: 'Boa Separabilidade',
    difficulty: '+0.18',
    difficultyLabel: 'Mediana da Turma',
    curvePath: 'M0,38 C45,37 75,30 100,20 C125,10 155,3 200,2',
    inflectionX: 100,
  },
  hard: {
    discrimination: '1.84',
    discriminationLabel: 'Alta Separabilidade',
    difficulty: '+1.32',
    difficultyLabel: 'Quartil Superior',
    curvePath: 'M0,38 C60,38 90,36 110,24 C130,10 160,2 200,2',
    inflectionX: 118,
  },
  challenging: {
    discrimination: '2.15',
    discriminationLabel: 'Separabilidade Extrema',
    difficulty: '+2.05',
    difficultyLabel: 'Topo 10%',
    curvePath: 'M0,39 C85,39 115,38 138,24 C155,12 175,3 200,2',
    inflectionX: 140,
  },
};

export function createInitialDraft(): QuestionDraftState {
  return {
    stemId: 'Q-9082',
    uid: '#CL-MECH-408',
    title: 'Movimento restrito de partícula em superfície paraboloide via mecânica Lagrangiana',
    stem: [
      'Uma partícula de massa $m$ está restrita a se mover na superfície de um paraboloide de revolução sem atrito dado por $z = c(x^2 + y^2)$ em coordenadas cilíndricas $(r, \\theta, z)$ sob aceleração gravitacional uniforme para baixo $g\\hat{k}$.',
      '',
      'Determine o potencial efetivo unidimensional $V_{\\text{eff}}(r)$ que governa o movimento radial em termos do momento angular conservado $\\ell = mr^2\\dot{\\theta}$.',
    ].join('\n'),
    attachments: [
      {
        id: 'att-initial-1',
        name: 'paraboloid_constraint_schematic_v1.svg',
        sizeLabel: '48 KB',
        status: 'uploaded',
        description:
          'Diagrama vetorial: vetor radial cilíndrico r, coordenada vertical z=cr² e vetor reação normal N',
      },
    ],
    alternatives: [
      {
        id: 'opt-a',
        label: 'A',
        expression: '$V_{\\text{eff}}(r) = \\frac{\\ell^2}{2mr^2} + mgcr^2$',
        rationale:
          'Barreira centrífuga padrão mais potencial gravitacional ao longo do paraboloide; omite o coeficiente de curvatura da coordenada radial.',
        isCorrect: false,
      },
      {
        id: 'opt-b',
        label: 'B',
        expression: '$V_{\\text{eff}}(r) = \\frac{\\ell^2}{2m(1 + 4c^2r^2)r^2} + mgcr^2$',
        rationale:
          'Incorpora corretamente o componente métrico generalizado $g_{rr} = 1 + 4c^2r^2$ na energia cinética antes de isolar o momento radial generalizado.',
        isCorrect: true,
      },
      {
        id: 'opt-c',
        label: 'C',
        expression: '$V_{\\text{eff}}(r) = \\frac{\\ell^2}{2mr^2(1 + 2cr)} - mgcr^2$',
        rationale:
          'Erro de sinal no potencial gravitacional; falta o termo quadrático da derivada métrica no denominador.',
        isCorrect: false,
      },
      {
        id: 'opt-d',
        label: 'D',
        expression: '$V_{\\text{eff}}(r) = \\frac{\\ell^2}{4mcr^3} + 2mgcr$',
        rationale:
          'Inconsistência dimensional no fator do polo centrífugo; escala incorretamente o trabalho gravitacional.',
        isCorrect: false,
      },
      {
        id: 'opt-e',
        label: 'E',
        expression: '$V_{\\text{eff}}(r) = \\frac{\\ell^2}{2mr^2} + \\frac{1}{2}m\\omega^2 r^2$',
        rationale:
          'Confunde velocidade angular constante com momento angular conservado; modela armadilha harmônica em vez de gravidade.',
        isCorrect: false,
      },
    ],
    freeProof: {
      expectedSolution:
        'A partir de $L = \\frac{1}{2}m\\left[(1 + 4c^2r^2)\\dot{r}^2 + r^2\\dot{\\theta}^2\\right] - mgcr^2$, eliminando $\\dot{\\theta} = \\frac{\\ell}{mr^2}$ obtém-se a energia efetiva radial.',
      gradingRubric:
        '40% pela Lagrangiana correta em coordenadas cilíndricas; 30% pela conservação de $\\ell$; 30% pela redução ao potencial efetivo.',
    },
    numerical: {
      expectedValue: '1.414',
      tolerance: '0.01',
      unit: 'rad/s',
    },
    taxonomy: {
      departmentId: 'phy-201',
      topicId: 'unit-4',
      bloomLevel: 'analyze',
      difficulty: 'hard',
      format: 'single-choice',
    },
    savedAtLabel: 'Rascunho inicial',
    sessionId: '#SES-9821',
  };
}

