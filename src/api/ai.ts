/**
 * AI Features Architecture — prepared for OpenAI integration
 *
 * To activate: set VITE_OPENAI_API_KEY in your .env file.
 * Each function is a stub — replace the mock return with a real OpenAI call.
 */

import type { Task, Habit, Goal } from '@/types'

const AI_ENABLED = !!import.meta.env.VITE_OPENAI_API_KEY

// Placeholder: call OpenAI to prioritize tasks
export async function prioritizeTasks(tasks: Task[]): Promise<Task[]> {
  if (!AI_ENABLED) return tasks

  // TODO: Call OpenAI with task context and return re-ordered list
  // const response = await openai.chat.completions.create({ ... })
  return tasks
}

// Placeholder: generate weekly planning suggestions
export async function generateWeeklyPlan(
  tasks: Task[],
  habits: Habit[],
  goals: Goal[]
): Promise<string[]> {
  if (!AI_ENABLED) return []

  // TODO: Call OpenAI with context and return plan suggestions
  // const response = await openai.chat.completions.create({ ... })
  return [
    'Focus on 3 high-priority tasks each morning',
    'Maintain your morning routine streak',
    'Review goal progress on Friday',
  ]
}

// Placeholder: detect burnout signals from activity patterns
export async function detectBurnoutRisk(
  _taskCompletionRate: number,
  _habitConsistency: number,
  _daysWithZeroActivity: number
): Promise<{ risk: 'low' | 'medium' | 'high'; message: string }> {
  if (!AI_ENABLED) return { risk: 'low', message: 'AI features not configured' }

  // TODO: Call OpenAI with activity metrics and return risk assessment
  return { risk: 'low', message: 'Your productivity looks healthy!' }
}

// Placeholder: get a productivity tip based on current state
export async function getProductivityTip(context: {
  completedToday: number
  habitsStreak: number
  activeGoals: number
}): Promise<string> {
  if (!AI_ENABLED) return ''

  // TODO: Call OpenAI and return a personalized tip
  return 'Great work! Keep up the momentum by tackling your hardest task first tomorrow.'
}
