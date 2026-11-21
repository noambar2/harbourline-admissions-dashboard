import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useFiltersStore } from '@/stores/filters'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SCOPES = { all: 'All admissions', faculties: 'Faculties', central: 'Central office' } as const

/** e.g. "Data for: all of November 2026 · All admissions · Overdue tasks" — printed on reports. */
export function useFiltersLabel() {
  const { filters, activeChips } = storeToRefs(useFiltersStore())
  return computed(() => {
    const { date, dateGranularity, scope } = filters.value
    const [y, m, d] = date.split('-')
    const when =
      dateGranularity === 'year' ? `all of ${y}` : dateGranularity === 'month' ? `all of ${MONTHS[+m - 1]} ${y}` : `${d}/${m}/${y}`
    return [`Data for: ${when}`, SCOPES[scope], ...activeChips.value.map((c) => c.label)].join(' · ')
  })
}
