// Lighthouse Loop — handcrafted circuit data.
// Coordinates are in metres on the XZ plane (x right, z "down" on the minimap).
// Travel: main straight (east) -> sweeping T1 -> top-right esses -> top straight
// -> clifftop hairpin -> inner straight -> infield sweeper -> final U-turn onto the straight.

export const TRACK_NAME = 'Lighthouse Loop';

// Control points for the closed centripetal Catmull-Rom centerline.
export const CONTROL_POINTS = [
  [-16, 66.5], // 0  main straight (start/finish)
  [8, 66], // 1
  [30, 66], // 2
  [50, 63.5], // 3  brake zone for T1
  [68, 56], // 4  T1 turn-in
  [86, 42], // 5
  [95, 22], // 6  T1 apex
  [92, 0], // 7
  [80, -18], // 8  T1 exit
  [64, -32], // 9
  [48, -40.5], // 10 esses entry
  [34, -42.5], // 11
  [20, -38.5], // 12 esses flick south
  [5, -43.5], // 13 esses flick north
  [-11, -53], // 14
  [-28, -62], // 15 top straight entry
  [-48, -63], // 16 top straight
  [-69, -63], // 17 hairpin entry (top)
  [-83.85, -56.85], // 18
  [-90, -42], // 19 hairpin apex
  [-83.85, -27.15], // 20
  [-69, -21], // 21 hairpin exit (bottom)
  [-52, -20], // 22 inner straight
  [-34, -19.5], // 23
  [-18, -19.5], // 24
  [-2, -15.5], // 25 infield sweeper
  [9, -7], // 26
  [15, 5], // 27
  [12, 18], // 28
  [1, 25.5], // 29
  [-16, 27.5], // 30
  [-32, 27.3], // 31
  [-46, 27], // 32 final U-turn (entry)
  [-60, 27], // 33 top
  [-74.14, 32.86], // 34
  [-80, 47], // 35 apex
  [-74.14, 61.14], // 36
  [-60, 67], // 37 bottom
  [-40, 66.5], // 38
];

export const ROAD_HALF_WIDTH = 5.5;
export const SHOULDER_WIDTH = 6.5; // sand runoff between asphalt and barrier
export const WALL_THICKNESS = 0.45;
export const WALL_HEIGHT = 0.85;
export const WALL_OFFSET = ROAD_HALF_WIDTH + SHOULDER_WIDTH + 0.15; // inner face of barrier
export const MAX_LATERAL = WALL_OFFSET - 1.1; // car centre limit (accounts for car width + angled hits)

export const TRACK_SAMPLE_SPACING = 1.0; // metres between centerline samples
