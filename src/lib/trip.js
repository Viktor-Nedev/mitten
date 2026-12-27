/**
 * Where an outing stands. Everything follows from the start time, so a reload or a sleeping phone changes nothing.
 * @param trip { start: ms, minutes }
 */
export function tripState(trip, now = Date.now()) {
  const total = trip.minutes * 60000, gone = Math.max(0, now - trip.start);
  return {
    phase: gone >= total ? 'over' : gone >= total / 2 ? 'back' : 'out',
    progress: Math.min(1, gone / total),
    left: Math.max(0, Math.ceil((total - gone) / 60000)),
    toTurn: Math.max(0, Math.ceil((total / 2 - gone) / 60000)),
    turnAt: trip.start + total / 2,
    homeAt: trip.start + total,
  };
}
/** A trip left running since yesterday is not worth asking about. */
export const tripIsOld = (trip, now = Date.now()) => now - trip.start > trip.minutes * 60000 + 12 * 3600000;
