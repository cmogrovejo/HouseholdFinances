export function computeMonthlyAmount(annualTotal: number): number {
  return Math.round((annualTotal / 12) * 100) / 100;
}
