export interface LevelConfig {
  rows: number;
  cols: number;
  ballSpeed: number;
  paddleWidth: number;
  brickPattern: number[][];
}

// 0 = empty, 1 = 1hit, 2 = 2hits, 3 = 3hits
const levels: LevelConfig[] = [
  {
    rows: 4,
    cols: 10,
    ballSpeed: 5,
    paddleWidth: 100,
    brickPattern: [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 2, 1, 1, 1, 1, 1, 1, 2, 1],
      [1, 1, 2, 1, 1, 1, 1, 2, 1, 1],
      [1, 1, 1, 2, 2, 2, 2, 1, 1, 1],
    ],
  },
  {
    rows: 5,
    cols: 10,
    ballSpeed: 6,
    paddleWidth: 90,
    brickPattern: [
      [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
      [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [2, 1, 3, 3, 3, 3, 3, 3, 1, 2],
      [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    ],
  },
  {
    rows: 6,
    cols: 10,
    ballSpeed: 7,
    paddleWidth: 80,
    brickPattern: [
      [3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
      [3, 2, 2, 2, 2, 2, 2, 2, 2, 3],
      [3, 2, 1, 1, 0, 0, 1, 1, 2, 3],
      [3, 2, 1, 0, 1, 1, 0, 1, 2, 3],
      [3, 2, 2, 2, 2, 2, 2, 2, 2, 3],
      [3, 3, 3, 3, 3, 3, 3, 3, 3, 3],
    ],
  },
];

export function getLevel(level: number): LevelConfig {
  return levels[Math.min(level - 1, levels.length - 1)];
}

export const TOTAL_LEVELS = levels.length;
