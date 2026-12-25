/** 1 → '1st', 23 → '23rd' */
export function ordinal(n: number): string {
  const tens = n % 100
  const suffixes: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd' }
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (suffixes[n % 10] ?? 'th')
  return `${n}${suffix}`
}
