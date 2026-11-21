import type { ClassificationKey, RatingKey, TaskStatusKey } from '@/api/types'

export const STATUS_COLORS: Record<TaskStatusKey, string> = {
  treatment: '#12b8a6',
  nearBreach: '#f2b05c',
  breach: '#e04a5d',
  paused: '#3d6deb',
}

export const RATING_COLORS: Record<RatingKey, string> = {
  high: '#12b8a6',
  medium: '#f2b05c',
  low: '#e04a5d',
}

export const CLASSIFICATION_COLORS: Record<ClassificationKey, string> = {
  processes: '#3d6deb',
  routine: '#e04a5d',
}

/** Line colours by position: 1st, 2nd, 3rd series (the 3rd is the Average line in Scores mode). */
export const SERIES_COLORS = ['#3d6deb', '#002a99', '#12b8a6']

/** Card-title ⓘ texts. Static for now — move to the API if they need to be editable. */
export const CARD_INFO = {
  score: 'Weighted score across all KPIs for the current filters. The trend shows the change from the previous period.',
  taskStatus: 'Number of admissions tasks, split by whether they are within their service timeframe. The trend shows the change from the previous day.',
  indicatorRating: 'Number of KPIs, split by how well they score.',
  taskClassification: 'Number of tasks, split by KPI type: processes or routine.',
  frameworks: 'Tasks by faculty. Click a bar to see the units under it.',
  history: 'How the KPIs have changed over time for the current filters.',
}
