import { env } from '../config/env';

function sectionSet(): Set<string> {
  return new Set(env.seatSections);
}

export function parseSeatId(
  seatId: string,
): { section: string; row: number; number: number } | null {
  const m = /^([A-Za-z]+)-(\d+)-(\d+)$/.exec(seatId);
  if (!m) {
    return null;
  }
  const section = m[1];
  const row = Number(m[2]);
  const number = Number(m[3]);
  if (
    !sectionSet().has(section) ||
    row < 1 ||
    row > env.seatRows ||
    number < 1 ||
    number > env.seatNumbers
  ) {
    return null;
  }
  return { section, row, number };
}

export function validateSeatIds(seatIds: string[]): string | null {
  if (seatIds.length === 0) {
    return 'At least one seat required';
  }
  if (seatIds.length > env.maxSeatsPerHold) {
    return `At most ${env.maxSeatsPerHold} seats per hold`;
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

export function isValidSection(section: string): boolean {
  return sectionSet().has(section);
}
