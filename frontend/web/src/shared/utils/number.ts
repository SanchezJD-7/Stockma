export function formatCompactNumber(value: number): string {
  const n = Number(value || 0)
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''

  const format = (divisor: number, suffix: string) => {
    const scaled = abs / divisor
    const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 1
    const raw = scaled.toFixed(decimals)
    const trimmed = raw.replace(/.0$/, '').replace(/(.d)0$/, '$1')
    return sign + trimmed.replace('.', ',') + suffix
  }

  if (abs >= 1_000_000_000) return format(1_000_000_000, 'B')
  if (abs >= 1_000_000) return format(1_000_000, 'M')
  if (abs >= 1_000) return format(1_000, 'K')
  return sign + abs.toLocaleString('es-CO')
}
