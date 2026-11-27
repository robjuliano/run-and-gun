import type { Body, Rect } from '../types';
import { PHYSICS } from '../config/balance';
import { bodyRect, overlaps } from '../utils/math';

export interface MoveResult { blocked: boolean }

/** Integra gravidade e resolve colisões contra sólidos e plataformas de mão única. */
export function moveBody(body: Body, dt: number, solids: Rect[], platforms: Rect[], dropThrough = false): MoveResult {
  let blocked = false;
  body.x += body.vx * dt;
  for (const s of solids) {
    if (!overlaps(bodyRect(body), s)) continue;
    if (body.vx > 0) body.x = s.x - body.w / 2;
    else if (body.vx < 0) body.x = s.x + s.w + body.w / 2;
    else continue;
    blocked = true;
  }
  const previousY = body.y;
  body.vy = Math.min(PHYSICS.maxFall, body.vy + PHYSICS.gravity * dt);
  body.y += body.vy * dt;
  body.onGround = false;
  for (const s of solids) {
    if (!overlaps(bodyRect(body), s)) continue;
    if (body.vy >= 0) { body.y = s.y; body.onGround = true; }
    else body.y = s.y + s.h + body.h;
    body.vy = 0;
  }
  if (!dropThrough && body.vy >= 0) {
    for (const p of platforms) {
      const within = body.x + body.w / 2 > p.x && body.x - body.w / 2 < p.x + p.w;
      if (within && previousY <= p.y + 0.01 && body.y >= p.y) { body.y = p.y; body.vy = 0; body.onGround = true; }
    }
  }
  return { blocked };
}
