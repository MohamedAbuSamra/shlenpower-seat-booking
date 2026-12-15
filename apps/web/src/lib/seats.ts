import type { Seat } from '@shlenpower/contracts';

/** section → row → seats (unsorted rows/numbers). */
export type SeatSectionMap = Map<string, Map<number, Seat[]>>;

export function groupSeatsBySection(seats: Seat[]): SeatSectionMap {
  const map: SeatSectionMap = new Map();
  for (const seat of seats) {
    let rows = map.get(seat.section);
    if (!rows) {
      rows = new Map();
      map.set(seat.section, rows);
    }
    let rowSeats = rows.get(seat.row);
    if (!rowSeats) {
      rowSeats = [];
      rows.set(seat.row, rowSeats);
    }
    rowSeats.push(seat);
  }
  return map;
}
