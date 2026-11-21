/**
 * Business settings that are easy to change in one place.
 */

/**
 * "Days until overdue" threshold for the applicant list:
 * - daysToBreach < 0                    → Overdue tasks
 * - 0 ≤ daysToBreach ≤ NEAR_BREACH_DAYS → Due soon
 * - daysToBreach > NEAR_BREACH_DAYS     → Tasks to action
 * (A task whose hold hasn't ended yet is On hold regardless of days.)
 *
 * The backend should use the same number for the dashboard counts.
 */
export const NEAR_BREACH_DAYS = 5
