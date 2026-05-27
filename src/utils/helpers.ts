import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs))

export const generateId = (): string =>
  Math.random().toString(36).substring(2) + Date.now().toString(36)

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

export const percentage = (value: number, total: number): number => {
  if (total === 0) return 0
  return Math.round(clamp((value / total) * 100, 0, 100))
}

export const pluralize = (count: number, word: string): string =>
  `${count} ${word}${count !== 1 ? 's' : ''}`

export const truncate = (str: string, length: number): string =>
  str.length > length ? `${str.substring(0, length)}...` : str

export const capitalizeFirst = (str: string): string =>
  str.charAt(0).toUpperCase() + str.slice(1)

export const debounce = <T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout>
  return (...args: Parameters<T>) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => fn(...args), delay)
  }
}

export const getInitials = (name: string | null | undefined): string => {
  if (!name) return '?'
  return name
    .split(' ')
    .map(n => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null
}
