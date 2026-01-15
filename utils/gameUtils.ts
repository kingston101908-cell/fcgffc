import { Vector2, Entity, Particle, EntityType } from '../types';
import { COLORS } from '../constants';

export const generateId = (): string => Math.random().toString(36).substr(2, 9);

export const getDistance = (v1: Vector2, v2: Vector2): number => {
  const dx = v1.x - v2.x;
  const dy = v1.y - v2.y;
  return Math.sqrt(dx * dx + dy * dy);
};

export const checkAABBCollision = (pos1: Vector2, size1: {w: number, h: number}, pos2: Vector2, size2: {w: number, h: number}): boolean => {
  return (
    pos1.x < pos2.x + size2.w &&
    pos1.x + size1.w > pos2.x &&
    pos1.y < pos2.y + size2.h &&
    pos1.y + size1.h > pos2.y
  );
};

// Bullet vs Person (Point vs Box roughly)
export const checkPointInBox = (point: Vector2, boxPos: Vector2, boxSize: {w: number, h: number}): boolean => {
  return (
    point.x > boxPos.x - boxSize.w / 2 &&
    point.x < boxPos.x + boxSize.w / 2 &&
    point.y > boxPos.y - boxSize.h &&
    point.y < boxPos.y
  );
};

export const createBloodExplosion = (pos: Vector2, impactAngle: number, isOutside: boolean, groundY: number, count: number = 15): Particle[] => {
  const particles: Particle[] = [];
  
  // 1. Directional Spray (Reduced count, varied sizes)
  // Optimization: Lowered default count from 30 to 15 to prevent lag during massacres
  for (let i = 0; i < count; i++) {
    // Cone spray aligned with bullet direction
    const angle = impactAngle + (Math.random() - 0.5) * 0.8;
    const speed = Math.random() * 10 + 2;
    const size = Math.random() * 4 + 2;
    
    particles.push({
      id: generateId(),
      type: EntityType.Particle,
      pos: { x: pos.x, y: pos.y },
      velocity: {
        x: Math.cos(angle) * speed,
        y: Math.sin(angle) * speed
      },
      radius: size,
      size: size,
      rotation: Math.random() * Math.PI * 2,
      color: COLORS.BLOOD[Math.floor(Math.random() * COLORS.BLOOD.length)],
      markedForDeletion: false,
      life: 1.0,
      maxLife: 1.0,
      decay: 0.01 + Math.random() * 0.03, // Faster decay for performance
      onGround: false,
      roomId: null
    });
  }

  // 2. Slow Oozing Pool (starts small, expands)
  // If outside, force Y to be groundY so it doesn't float
  const poolY = isOutside ? groundY : pos.y + 5;
  
  particles.push({
      id: generateId(),
      type: EntityType.Particle,
      pos: { x: pos.x, y: poolY }, 
      velocity: { x: 0, y: 0 },
      radius: 4,
      size: 4,
      rotation: 0,
      color: COLORS.BLOOD_POOL,
      markedForDeletion: false,
      life: 10.0, 
      maxLife: 10.0,
      decay: 0.001,
      onGround: true,
      roomId: null,
      isBloodPool: true
  });

  return particles;
};

export const clamp = (val: number, min: number, max: number) => Math.min(Math.max(val, min), max);

export const traceRoundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  if (w < 2 * r) r = w / 2;
  if (h < 2 * r) r = h / 2;
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};