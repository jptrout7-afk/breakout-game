import { Ball, Brick, Paddle } from "./entities";
import { getLevel } from "./levels";

const BRICK_WIDTH = 70;
const BRICK_HEIGHT = 22;
const BRICK_GAP = 4;
const BRICK_OFFSET_TOP = 60;

const BRICK_COLORS: Record<number, string[]> = {
  1: ["#60a5fa", "#34d399", "#a78bfa"],
  2: ["#f59e0b", "#f97316"],
  3: ["#ef4444", "#ec4899"],
};

export function createBricks(level: number, canvasWidth: number): Brick[] {
  const config = getLevel(level);
  const bricks: Brick[] = [];
  const totalWidth = config.cols * (BRICK_WIDTH + BRICK_GAP) - BRICK_GAP;
  const offsetLeft = (canvasWidth - totalWidth) / 2;

  config.brickPattern.forEach((row, r) => {
    row.forEach((maxHits, c) => {
      if (maxHits === 0) return;
      const colorSet = BRICK_COLORS[maxHits] || BRICK_COLORS[1];
      bricks.push({
        x: offsetLeft + c * (BRICK_WIDTH + BRICK_GAP),
        y: BRICK_OFFSET_TOP + r * (BRICK_HEIGHT + BRICK_GAP),
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        alive: true,
        color: colorSet[r % colorSet.length],
        points: maxHits * 10,
        hits: 0,
        maxHits,
      });
    });
  });
  return bricks;
}

export function createBall(canvasWidth: number, canvasHeight: number, speed: number): Ball {
  const angle = (Math.random() * 50 + 65) * (Math.PI / 180); // 65~115°
  return {
    x: canvasWidth / 2,
    y: canvasHeight - 80,
    dx: speed * Math.cos(angle) * (Math.random() > 0.5 ? 1 : -1),
    dy: -speed * Math.sin(angle),
    radius: 8,
  };
}

export function createPaddle(canvasWidth: number, canvasHeight: number, width: number): Paddle {
  return {
    x: canvasWidth / 2 - width / 2,
    y: canvasHeight - 40,
    width,
    height: 14,
    speed: 8,
  };
}

export function movePaddle(
  paddle: Paddle,
  keys: Set<string>,
  inputX: number | null,
  canvasWidth: number
): Paddle {
  let x = paddle.x;
  if (inputX !== null) {
    x = inputX - paddle.width / 2;
  } else {
    if (keys.has("ArrowLeft") || keys.has("a")) x -= paddle.speed;
    if (keys.has("ArrowRight") || keys.has("d")) x += paddle.speed;
  }
  x = Math.max(0, Math.min(canvasWidth - paddle.width, x));
  return { ...paddle, x };
}

/** Proper circle-rect collision check. Returns true if circle overlaps rect. */
function circleHitsRect(
  cx: number, cy: number, r: number,
  rx: number, ry: number, rw: number, rh: number
): boolean {
  const nearestX = Math.max(rx, Math.min(cx, rx + rw));
  const nearestY = Math.max(ry, Math.min(cy, ry + rh));
  const distX = cx - nearestX;
  const distY = cy - nearestY;
  return distX * distX + distY * distY < r * r;
}

interface UpdateResult {
  ball: Ball;
  bricks: Brick[];
  scoreGained: number;
  lost: boolean;
}

export function updateBall(
  ball: Ball,
  paddle: Paddle,
  bricks: Brick[],
  canvasWidth: number,
  canvasHeight: number
): UpdateResult {
  let { x, y, dx, dy } = ball;
  const r = ball.radius;
  let scoreGained = 0;
  let lost = false;

  // ── Move ──────────────────────────────────────────────────────
  x += dx;
  y += dy;

  // ── Wall collisions ───────────────────────────────────────────
  if (x - r <= 0)           { x = r;               dx = Math.abs(dx); }
  if (x + r >= canvasWidth) { x = canvasWidth - r; dx = -Math.abs(dx); }
  if (y - r <= 0)           { y = r;               dy = Math.abs(dy); }

  // ── Paddle collision (BEFORE bottom check) ────────────────────
  // Uses proper circle-rect AABB — no tunneling at these speeds
  if (dy > 0 && circleHitsRect(x, y, r, paddle.x, paddle.y, paddle.width, paddle.height)) {
    const hitPos = Math.max(0, Math.min(1, (x - paddle.x) / paddle.width));
    const angle = (hitPos * 140 + 20) * (Math.PI / 180); // 20°~160°
    const speed = Math.sqrt(dx * dx + dy * dy);
    dx = speed * Math.cos(angle) * (hitPos < 0.5 ? -1 : 1);
    dy = -Math.abs(speed * Math.sin(angle));
    y = paddle.y - r; // snap ball above paddle surface
  }
  // ── Bottom — life lost (only when paddle was NOT hit) ─────────
  else if (y + r >= canvasHeight) {
    lost = true;
    return { ball: { ...ball, x, y, dx, dy }, bricks, scoreGained, lost };
  }

  // ── Brick collisions ──────────────────────────────────────────
  let hitBrick = false;
  const updatedBricks = bricks.map((brick) => {
    if (!brick.alive || hitBrick) return brick;
    if (!circleHitsRect(x, y, r, brick.x, brick.y, brick.width, brick.height)) return brick;

    hitBrick = true;

    // Use minimum overlap to determine bounce axis
    const overlapLeft   = x + r - brick.x;
    const overlapRight  = brick.x + brick.width - (x - r);
    const overlapTop    = y + r - brick.y;
    const overlapBottom = brick.y + brick.height - (y - r);
    const min = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

    if (min === overlapLeft)        { dx = -Math.abs(dx); x = brick.x - r; }
    else if (min === overlapRight)  { dx =  Math.abs(dx); x = brick.x + brick.width + r; }
    else if (min === overlapTop)    { dy = -Math.abs(dy); y = brick.y - r; }
    else                            { dy =  Math.abs(dy); y = brick.y + brick.height + r; }

    const newHits = brick.hits + 1;
    const alive = newHits < brick.maxHits;
    if (!alive) scoreGained += brick.points;
    return { ...brick, hits: newHits, alive };
  });

  return { ball: { ...ball, x, y, dx, dy }, bricks: updatedBricks, scoreGained, lost };
}
