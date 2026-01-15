export interface Vector2 {
  x: number;
  y: number;
}

export enum EntityType {
  Player = 'PLAYER',
  Bot = 'BOT',
  Bullet = 'BULLET',
  Particle = 'PARTICLE',
  Shell = 'SHELL', 
  Corpse = 'CORPSE'
}

export type FacingDirection = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';
export type HairStyle = 'SHORT' | 'LONG' | 'SPIKY' | 'BOB' | 'MOHAWK' | 'AFRO' | 'PONYTAIL' | 'MESSY' | 'BALD' | 'CAP';
export type Expression = 'NEUTRAL' | 'ANGRY' | 'SCARED' | 'BLINK' | 'TALK' | 'DEAD';

export interface BulletHole {
  u: number;
  v: number;
  size: number;
}

export interface Entity {
  id: string;
  type: EntityType;
  pos: Vector2;
  velocity: Vector2;
  radius: number; 
  rotation: number;
  color: string;
  markedForDeletion: boolean;
  roomId: string | null; // null = outside world
}

export interface LivingEntity extends Entity {
  health: number;
  maxHealth: number;
  speed: number;
  lastShotTime: number;
  // Physics
  isGrounded: boolean;
  facingRight: boolean;
  // Visuals
  skinColor: string;
  clothingColor: string;
  pantsColor: string;
  hairColor: string;
  hairStyle: HairStyle;
  height: number;
  walkAnimPhase: number; 
  targetX?: number; // For outside wandering
  targetPos?: Vector2; // For inside wandering
  waitTime?: number;     
  recoil: number;
  // New Visual States
  facingDir: FacingDirection; // For top-down orientation
  hitFlash: number; // Flash white when hit
  aimAngle: number; // Actual arm rotation
  
  // Animation Detail
  blinkTimer: number;
  talkTimer: number; // If > 0, is talking
  talkDuration: number;
  isGunEquipped: boolean; // Can holster weapon
  expression: Expression;
  bulletHoles: BulletHole[];
  
  // Gameplay State
  isBleeding: boolean;
  lastBleedTime: number;
  interactingWith?: string; // ID of furniture/entity they are looking at
  
  // AI
  isHostile?: boolean; // For the boss
}

export interface Particle extends Entity {
  life: number;
  maxLife: number;
  decay: number;
  size: number;
  onGround: boolean;
  rotVelocity?: number; 
  isBloodPool?: boolean; // Special flag for growing pools
}

export interface Building {
  id: string;
  x: number;
  width: number;
  height: number;
  color: string;
  windowColor: string;
  type: 'TALL' | 'WIDE' | 'SHOP';
  doorId: string | null; // The ID of the door belonging to this building
  seed: number; // For procedural decoration
}

export interface Door {
  id: string;
  x: number; // World X
  y: number; // World Y
  roomId: string;
  color: string;
}

export interface Furniture {
  id: string; // Added ID for interaction
  type: 'BED' | 'DESK' | 'SHELF' | 'PLANT' | 'TV' | 'TABLE' | 'RUG' | 'POSTER' | 'BOOKSHELF';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  rotation: number;
}

export interface Room {
  id: string;
  width: number;
  height: number;
  wallColor: string;
  floorColor: string;
  type: 'SHOP' | 'APARTMENT' | 'OFFICE' | 'LIBRARY' | 'ARENA';
  furniture: Furniture[];
}

export interface GameState {
  player: LivingEntity;
  bots: LivingEntity[];
  bullets: Entity[];
  particles: Particle[];
  corpses: LivingEntity[];
  doors: Door[];
  buildings: Building[];
  rooms: Record<string, Room>;
  score: number;
  isGameOver: boolean;
  isPaused: boolean;
  mousePos: Vector2;
  keysPressed: Set<string>;
  cameraShake: number;
  cameraX: number; // Viewport X position (Outside)
  cameraY: number; // Viewport Y position (Inside/Outside generic)
}
