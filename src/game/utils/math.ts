import type { Rect, Body } from '../types';

export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));
export const overlaps = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const bodyRect = (b: Body): Rect => ({ x: b.x - b.w / 2, y: b.y - b.h, w: b.w, h: b.h });
export const countdown = (v: number, dt: number): number => Math.max(0, v - dt);
