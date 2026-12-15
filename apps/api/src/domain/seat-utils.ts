const SECTIONS = new Set(['A', 'B', 'C', 'D', 'E']);

export function parseSeatId(
  seatId: string,
): { section: string; row: number; number: number } | null {
  const m = /^([A-E])-(\d+)-(\d+)$/.exec(seatId);
  if (!m) {
    return null;
  }
  const section = m[1];
  const row = Number(m[2]);
  const number = Number(m[3]);
  if (!SECTIONS.has(section) || row < 1 || row > 10 || number < 1 || number > 10) {
    return null;
  }
  return { section, row, number };
}

export function validateSeatIds(seatIds: string[]): string | null {
  if (seatIds.length === 0) {
    return 'At least one seat required';
  }
  if (seatIds.length > 6) {
    return 'At most 6 seats per hold';
  }
  const seen = new Set<string>();
  for (const id of seatIds) {
    if (seen.has(id)) {
      return 'Duplicate seat ids';
    }
    seen.add(id);
    if (!parseSeatId(id)) {
      return `Unknown seat id ${id}`;
    }
  }
  return null;
}
