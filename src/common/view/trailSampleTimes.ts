/** Sidereal-hour spacing between trail samples (smaller = smoother arcs). */
const SAMPLE_STEP_HOURS = 0.2;

/** Hours after a trail's start at which to sample it; always ends exactly on `span`, at the star. */
export const trailSampleTimes = (span: number): number[] => {
  const times: number[] = [];
  for (let i = 0; i * SAMPLE_STEP_HOURS < span - 1e-9; i++) {
    times.push(i * SAMPLE_STEP_HOURS);
  }
  times.push(span);
  return times;
};
