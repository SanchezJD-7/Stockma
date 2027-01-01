import { useCallback, useState } from 'react'
import { notify } from '../notify/notify'
import { validateDateRange } from '../utils/date'

export function notifyDateRangeError(from: string, to: string) {
  const error = validateDateRange(from, to)
  if (error) notify.error(error)
  return error
}

export function useDateRangeGuard(from: string, to: string) {
  const [rejectedDateKey, setRejectedDateKey] = useState('')
  const dateKey = `${from}|${to}`
  const incompleteRange = Boolean(from) !== Boolean(to)
  const isRejected = dateKey === rejectedDateKey

  const validate = useCallback(() => {
    const error = validateDateRange(from, to)
    if (error) {
      setRejectedDateKey(dateKey)
      notify.error(error)
      return false
    }
    setRejectedDateKey('')
    return true
  }, [dateKey, from, to])

  const clearRejected = useCallback(() => setRejectedDateKey(''), [])

  return { dateKey, incompleteRange, isRejected, validate, clearRejected }
}
