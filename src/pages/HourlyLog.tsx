import { useState } from 'react'
import './HourlyLog.css'

const HOURS = Array.from({ length: 16 }, (_, index) => index + 8) // 8, 9, ..., 23

function formatHour(hour: number): string {
  const period = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour > 12 ? hour - 12 : hour
  return `${displayHour}:00 ${period}`
}

interface HourlyLogProps {
  date: string
}

export default function HourlyLog({ date }: HourlyLogProps) {
  // Outer key = date string, inner key = hour number
  const [entries, setEntries] = useState<Record<string, Record<number, string>>>({})

  const dayEntries = entries[date] || {}

  function handleChange(hour: number, value: string) {
    setEntries(prev => ({
      ...prev,
      [date]: {
        ...(prev[date] || {}),
        [hour]: value,
      },
    }))
  }

  return (
    <div className="hourly-log">
      {HOURS.map(hour => (
        <div key={hour} className="hourly-log__row">
          <span className="hourly-log__time">{formatHour(hour)}</span>
          <textarea
            className="hourly-log__input"
            placeholder="What did you do?"
            value={dayEntries[hour] || ''}
            onChange={e => handleChange(hour, e.target.value)}
            rows={1}
          />
        </div>
      ))}
    </div>
  )
}
