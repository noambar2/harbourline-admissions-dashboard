/**
 * Fake data used while `VITE_USE_MOCKS=true`.
 * Shapes match `src/api/types.ts` exactly, so these double as response examples.
 */
import type {
  CandidateSearchResult,
  FilterOptions,
  FrameworkItem,
  IndicatorDetails,
  KpiSummary,
  TaskRow,
  TaskStatusKey,
} from '@/api/types'

export const filterOptions: FilterOptions = {
  taskStatus: [
    { id: 'breach', label: 'Overdue tasks' },
    { id: 'nearBreach', label: 'Due soon' },
    { id: 'treatment', label: 'Tasks to action' },
    { id: 'paused', label: 'Tasks on hold' },
  ],
  indicatorRating: [
    { id: 'high', label: 'High-scoring KPIs' },
    { id: 'medium', label: 'Mid-scoring KPIs' },
    { id: 'low', label: 'Low-scoring KPIs' },
  ],
  orgUnits: [
    { id: 'arts', label: 'Faculty of Arts' },
    { id: 'business', label: 'Faculty of Business' },
    { id: 'engineering', label: 'Faculty of Engineering' },
    { id: 'health', label: 'Faculty of Health' },
    { id: 'law', label: 'Faculty of Law' },
    { id: 'medicine', label: 'Faculty of Medicine' },
    { id: 'science', label: 'Faculty of Science' },
    { id: 'education', label: 'Faculty of Education' },
    { id: 'computing', label: 'Faculty of Computing' },
    { id: 'design', label: 'Faculty of Design' },
    { id: 'music', label: 'Faculty of Music' },
    { id: 'nursing', label: 'Faculty of Nursing' },
    { id: 'psychology', label: 'Faculty of Psychology' },
    { id: 'environment', label: 'Faculty of Environment' },
    { id: 'social-work', label: 'Faculty of Social Work' },
  ],
  professionalFields: [
    { id: 'domestic', label: 'Domestic applications' },
    { id: 'international', label: 'International applications' },
    { id: 'pathways', label: 'Pathways and equity' },
    { id: 'scholarships', label: 'Scholarships and deferrals' },
  ],
  applicationChannels: [
    { id: 'channel-tac', label: 'Via the tertiary admissions centre' },
    { id: 'channel-direct', label: 'Direct to Harbourline' },
  ],
  indicatorClassifications: [
    { id: 'processes', label: 'Processes' },
    { id: 'routine', label: 'Routine' },
  ],
}

export const kpis: KpiSummary = {
  score: { value: 93, changePct: -12 },
  taskStatus: {
    total: 373_027,
    changePct: 30,
    segments: [
      { key: 'breach', label: 'Overdue', count: 131_261 },
      { key: 'nearBreach', label: 'Due soon', count: 99_708 },
      { key: 'treatment', label: 'To action', count: 141_992 },
      { key: 'paused', label: 'On hold', count: 66 },
    ],
  },
  indicatorRating: {
    total: 460,
    segments: [
      { key: 'high', label: 'High', count: 446 },
      { key: 'medium', label: 'Medium', count: 10 },
      { key: 'low', label: 'Low', count: 4 },
    ],
  },
  taskClassification: {
    total: 373_027,
    segments: [
      { key: 'processes', label: 'Processes', count: 291_602 },
      { key: 'routine', label: 'Routine', count: 81_425 },
    ],
  },
}

// ---------------------------------------------------------------------------
// Faculty hierarchy: faculties → faculty → study level → task groups
// ---------------------------------------------------------------------------

export interface FrameworkNode {
  id: string
  name: string
  breakdown: Record<TaskStatusKey, number>
  score: number
  children?: FrameworkNode[]
}

const leafGroups = (prefix: string, seed: number): FrameworkNode[] =>
  ['Applications', 'Document checks', 'Assessments', 'Interviews', 'Offers', 'Offer conditions', 'Acceptances', 'Deferrals', 'Credit transfer', 'Enrolments', 'Scholarships', 'Appeals'].map((name, i) => {
    const s = (seed + i * 7) % 11
    return {
      id: `${prefix}-g${i}`,
      name,
      breakdown: { treatment: 3 + ((s * 3) % 6), nearBreach: (s * 5) % 5, breach: (s * 2) % 6, paused: s % 4 === 0 ? 1 : 0 },
      score: 55 + ((s * 13) % 45),
    }
  })

const departments = (prefix: string, seed: number): FrameworkNode[] =>
  ['Undergrad', 'Postgrad', 'Research', 'Pathways', 'International'].map((name, i) => {
    const children = leafGroups(`${prefix}-d${i}`, seed + i)
    return { id: `${prefix}-d${i}`, name, children, ...sumNodes(children, seed * 5 + i) }
  })

export const frameworksRoot: FrameworkNode[] = filterOptions.orgUnits.map((unit, i) => {
  const children = departments(unit.id, i * 3)
  return { id: unit.id, name: unit.label, children, ...sumNodes(children, i) }
})

/** Sums the children; `spread` nudges the averaged score so parents don't all land on the same number. */
function sumNodes(nodes: FrameworkNode[], spread = 0): Pick<FrameworkNode, 'breakdown' | 'score'> {
  const breakdown = { treatment: 0, nearBreach: 0, breach: 0, paused: 0 }
  for (const n of nodes) for (const k of Object.keys(breakdown) as TaskStatusKey[]) breakdown[k] += n.breakdown[k]
  const avg = nodes.reduce((a, n) => a + n.score, 0) / nodes.length
  const score = Math.max(40, Math.min(100, Math.round(avg + ((spread * 37) % 41) - 18)))
  return { breakdown, score }
}

export function toFrameworkItem(node: FrameworkNode): Omit<FrameworkItem, 'breakdown' | 'score' | 'total'> {
  return { id: node.id, name: node.name, hasChildren: !!node.children?.length }
}

// ---------------------------------------------------------------------------
// History
// ---------------------------------------------------------------------------

export const historyDates = ['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01']
export const historyTasks = [2, 11, 7, 18, 14]
export const historyParentTasks = [4, 9, 8.5, 8.5, 15.5]
export const historyScores = [78, 84, 81, 90, 93]
export const historyParentScores = [84, 80, 86, 85, 89]

// ---------------------------------------------------------------------------
// Tasks table
// ---------------------------------------------------------------------------

const row = (
  id: string,
  name: string,
  values: [number, number, number, number, number, number | null, number, number | null],
  extra: Partial<TaskRow> = {},
): TaskRow => {
  const [treatment, nearBreach, breach, paused, total, sla, weightPct, score] = values
  return { id, name, treatment, nearBreach, breach, paused, total, sla, weightPct, score, trendPct: null, hasReport: true, ...extra }
}

/** A lowest-level indicator row with made-up but stable numbers (`k` varies them). */
const leaf = (id: string, name: string, k: number): TaskRow => {
  const [t, n, b, p] = [20 + ((k * 13) % 60), 15 + ((k * 7) % 40), 80 + ((k * 37) % 300), k % 4 === 0 ? 1 : 0]
  return row(id, name, [t, n, b, p, t + n + b + p, 14 + ((k * 5) % 30), 1 + (k % 4), 50 + ((k * 17) % 50)], {
    indicatorId: `ind-${id}`,
    trendPct: k % 3 === 0 ? (k % 2 ? 3 : -5) : null,
  })
}

/** A parent row whose counts are the sum of its children and whose score is their average. */
const group = (id: string, name: string, children: TaskRow[]): TaskRow => {
  const sum = (key: 'treatment' | 'nearBreach' | 'breach' | 'paused' | 'total' | 'weightPct') => children.reduce((a, c) => a + c[key], 0)
  const scores = children.map((c) => c.score).filter((v): v is number => v !== null)
  const score = scores.length ? Math.round(scores.reduce((a, v) => a + v, 0) / scores.length) : null
  return row(id, name, [sum('treatment'), sum('nearBreach'), sum('breach'), sum('paused'), sum('total'), null, sum('weightPct'), score], { children })
}

/** Branch → section → office → team → KPI: five levels deep, to exercise the tree, filters and Excel export. */
const deepBranch = group('recruit', 'Student Recruitment', [
  group('recruit-dom', 'Domestic Admissions', [
    group('recruit-dom-mel', 'Melbourne office', [
      group('recruit-dom-mel-assess', 'Assessment team', [
        leaf('recruit-dom-mel-assess-1', 'Applicant interviews', 1),
        leaf('recruit-dom-mel-assess-2', 'Portfolio reviews', 2),
      ]),
      group('recruit-dom-mel-comp', 'Compliance team', [
        leaf('recruit-dom-mel-comp-1', 'Identity checks', 3),
        leaf('recruit-dom-mel-comp-2', 'Missing documents', 4),
        leaf('recruit-dom-mel-comp-3', 'Appeal reviews', 5),
      ]),
    ]),
    group('recruit-dom-bne', 'Brisbane office', [
      group('recruit-dom-bne-assess', 'Assessment team', [
        leaf('recruit-dom-bne-assess-1', 'Applicant interviews', 6),
        leaf('recruit-dom-bne-assess-2', 'Portfolio reviews', 7),
      ]),
    ]),
    leaf('recruit-dom-per', 'Perth office', 8),
  ]),
  group('recruit-onb', 'Onboarding', [
    group('recruit-onb-north', 'Northern office', [
      leaf('recruit-onb-north-1', 'Course placement', 9),
      leaf('recruit-onb-north-2', 'Enrolment follow-up', 10),
    ]),
    leaf('recruit-onb-south', 'Southern office', 11),
  ]),
])

export const taskRows: TaskRow[] = [
  row('office', 'Admissions Office', [8371, 2008, 11059, 3, 21441, null, 15, 100]),
  deepBranch,
  row('offers', 'Offers', [249, 406, 3700, 0, 4355, null, 0, 100], {
    children: [
      row('offers-issued', 'Offers issued', [42, 181, 1732, 0, 1955, 30, 5, 86], { indicatorId: 'ind-offers-issued' }),
      row('offers-conditional', 'Conditional offers', [42, 181, 1732, 0, 1955, 30, 5, 96], { indicatorId: 'ind-conditional', trendPct: 4 }),
    ],
  }),
  row('lapsed', 'Lapsed offers', [249, 406, 3700, 0, 4355, null, 0, 50], {
    children: [
      row('lapsed-declined', 'Declined offers', [42, 181, 1732, 0, 1955, 30, 5, 96], { indicatorId: 'ind-declined' }),
      row('lapsed-unresponsive', 'Unresponsive applicants', [61, 210, 1205, 2, 1478, 21, 5, 62], { indicatorId: 'ind-unresponsive', trendPct: -8 }),
      row('lapsed-overseas', 'Applicants overseas', [33, 95, 664, 0, 792, 45, 3, 71], { indicatorId: 'ind-overseas' }),
    ],
  }),
  row('interviews', 'Interviews', [512, 288, 1950, 1, 2751, null, 10, 81], {
    children: [
      // Three levels deep, to show how a consolidated report handles grandchildren.
      row('interviews-first', 'First interview', [301, 140, 1100, 0, 1541, 14, 6, 88], {
        children: [
          row('interviews-first-syd', 'First interview – Sydney', [180, 80, 650, 0, 910, 14, 3, 91], { indicatorId: 'ind-first' }),
          row('interviews-first-per', 'First interview – Perth', [121, 60, 450, 0, 631, 14, 3, 84], { indicatorId: 'ind-first' }),
        ],
      }),
      row('interviews-health', 'Health course clearances', [211, 148, 850, 1, 1210, 30, 4, 74], { indicatorId: 'ind-health', trendPct: 2 }),
    ],
  }),
  // More groups, so there's enough to scroll in the table (also in full screen).
  ...['Applications', 'Assessment', 'Onboarding', 'Scholarships', 'Alumni', 'Health courses', 'Student services', 'Integrity'].map((name, g) => {
    const children = ['A', 'B', 'C'].map((suffix, c) => {
      const k = (g * 3 + c) % 7
      const [t, n, b, p] = [30 + k * 11, 60 + k * 17, 400 + k * 133, k % 3 === 0 ? 1 : 0]
      return row(`g${g}-c${c}`, `${name} - ${suffix}`, [t, n, b, p, t + n + b + p, 14 + k * 5, 2 + (k % 4), 55 + ((k * 13) % 45)], {
        indicatorId: `ind-g${g}-c${c}`,
        trendPct: k % 2 ? null : k - 3,
      })
    })
    const sum = (key: 'treatment' | 'nearBreach' | 'breach' | 'paused' | 'total') => children.reduce((a, c) => a + c[key], 0)
    return row(`g${g}`, name, [sum('treatment'), sum('nearBreach'), sum('breach'), sum('paused'), sum('total'), null, 5, 60 + ((g * 17) % 40)], { children })
  }),
]

export const indicators: Record<string, IndicatorDetails> = {
  'ind-offers-issued': {
    id: 'ind-offers-issued',
    name: 'Offers issued',
    description: 'Issue an offer to every eligible applicant once their assessment is complete',
    handling: 'Send the offer, or record why the application was unsuccessful',
    classification: 'Processes',
    professionalField: 'Admissions – Offers',
    penalty: 0,
    note: 'Real-time data is not available from the student records system',
  },
}

export function fallbackIndicator(id: string, name: string): IndicatorDetails {
  return {
    id,
    name,
    description: `Tracks open tasks for the "${name}" KPI`,
    handling: 'Work through tasks in priority order and update their status',
    classification: 'Routine',
    professionalField: 'Admissions',
    penalty: 0,
  }
}

const firstNames = ['Olivia', 'Liam', 'Charlotte', 'Noah', 'Amelia', 'Jack', 'Isla', 'Oliver', 'Mia', 'Leo', 'Ava', 'Harrison']
const lastNames = ['Nguyen', 'Smith', 'Patel', 'Wilson', 'Chen', 'Brown', 'Kelly', 'Taylor', 'Murphy', 'Singh']

export const candidates: CandidateSearchResult[] = Array.from({ length: 60 }, (_, i) => ({
  id: `c${i + 1}`,
  fullName: `${firstNames[i % firstNames.length]} ${lastNames[(i * 7) % lastNames.length]}`,
  idNumber: String(300_000_000 + i * 104_729).slice(0, 9),
}))

// ---------------------------------------------------------------------------
// Named report task lines
// ---------------------------------------------------------------------------

export const reportValues = {
  tracks: ['ATAR entry', 'Alternative entry'],
  campus: ['City campus', 'Riverside', 'Northgate', 'Harbourside', 'Online', 'Hillcrest'],
  majors: ['Bachelor of Engineering', 'Bachelor of Science', 'Bachelor of Computer Science', 'Bachelor of Commerce', 'Bachelor of Nursing'],
  intakes: ['Semester 1, 2027', 'Semester 2, 2027', 'Trimester 1, 2027', 'Summer term, 2027', 'Semester 1, 2028'],
  pauseReasons: ['Awaiting documents', 'Health clearance', 'Applicant overseas', 'Appeal in progress'],
}
