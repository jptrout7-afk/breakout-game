export interface Ball {
  x: number;
  y: number;
  dx: number;
  dy: number;
  radius: number;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

export interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  alive: boolean;
  color: string;
  points: number;
  hits: number;
  maxHits: number;
}

export interface GameState {
  status: "idle" | "playing" | "paused" | "gameover" | "clear";
  score: number;
  highScore: number;
  lives: number;
  level: number;
}
