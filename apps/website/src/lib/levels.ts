const LEVEL_LABELS: Record<string, string> = {
  max5x: 'Max 5x',
  max20x: 'Max 20x',
  pro: 'Pro',
  free: 'Free',
}

export function levelLabel(level: string): string {
  return LEVEL_LABELS[level] ?? level
}
