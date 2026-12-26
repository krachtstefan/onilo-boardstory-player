/** Bar heights from the mockups, as shares of the full height. */
const share = (heights: number[], max: number) => heights.map((height) => height / max);

/** A whole recording, for the review and teacher timelines. */
export const voiceLevels = share(
  [
    4, 6, 12, 18, 14, 20, 10, 16, 8, 4, 4, 10, 18, 22, 14, 18, 12, 6, 4, 12, 20, 16, 22, 18, 10, 14,
    8, 4, 4, 4, 8, 16, 12, 20, 16, 22, 12, 18, 8, 4, 10, 14, 20, 12, 16, 6, 4, 4, 12, 18, 14, 20,
    22, 16, 10, 12, 18, 14, 8, 4, 6, 14, 20, 16, 10, 12, 6, 4,
  ],
  22,
);

/** The last seconds of a running recording. */
export const microphoneLevels = share(
  [6, 14, 8, 2, 8, 16, 10, 20, 12, 4, 0, 6, 18, 24, 14, 20, 8, 2, 12, 22, 16],
  24,
);
