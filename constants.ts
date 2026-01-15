export const CANVAS_WIDTH = window.innerWidth;
export const CANVAS_HEIGHT = window.innerHeight;

export const ZOOM_LEVEL = 1.5; // Zoom in more for "cute" look

export const PHYSICS = {
  GRAVITY: 1.5, 
  JUMP_FORCE: 16, // Reduced for realism
  GROUND_Y: window.innerHeight - 150, 
  FRICTION: 0.82,
  AIR_RESISTANCE: 0.98,
  WORLD_WIDTH: 6000, 
  ROOM_FRICTION: 0.80, 
};

export const GAME_CONFIG = {
  PLAYER_SPEED: 1.2, 
  PLAYER_MAX_SPEED: 7.0, 
  PLAYER_WIDTH: 20,
  PLAYER_HEIGHT: 55, 
  PLAYER_MAX_HEALTH: 100,
  PLAYER_FIRE_RATE: 120, 
  
  BOT_SPEED: 0.5, 
  BOT_RUN_SPEED: 3.5, 
  BOT_WIDTH: 20,
  BOT_HEIGHT: 55,
  BOT_MAX_HEALTH: 60,
  
  BULLET_SPEED: 45,
  BULLET_RADIUS: 3,
  BULLET_DAMAGE: 15,
  
  MAX_PARTICLES: 300, // Reduced to prevent lag
  MAX_CORPSES: 15, // Limit pile up
};

export const COLORS = {
  // Bright/Vibrant City Palette
  PLAYER_CLOTH: '#38bdf8', // Light Blue
  PLAYER_PANTS: '#1e293b', 
  BULLET: '#facc15', // Yellow
  MUZZLE_FLASH: '#fff7ed',
  SHELL: '#fbbf24', 
  
  // Environment (Bright Sunset/Day)
  SKY_TOP: '#3b82f6', // Blue
  SKY_BOTTOM: '#f472b6', // Pink
  
  // Colorful Buildings
  BUILDING_BRICK_RED: '#f87171',
  BUILDING_BRICK_GREY: '#94a3b8',
  BUILDING_CONCRETE: '#64748b',
  BUILDING_BLUE: '#60a5fa',
  BUILDING_PURPLE: '#a78bfa',
  
  BUILDING_WINDOW_OFF: '#334155', 
  BUILDING_WINDOW_LIT: '#fef08a', // Pale Yellow

  GROUND_CONCRETE: '#475569',
  GROUND_ROAD: '#334155',
  
  // Interiors
  DOOR_FRAME: '#334155',
  DOOR_FILL: '#0f172a',
  ROOM_WALL_OFFICE: '#e2e8f0',
  ROOM_FLOOR_OFFICE: '#cbd5e1',
  ROOM_WALL_SHOP: '#fecaca',
  ROOM_FLOOR_SHOP: '#fee2e2',
  ROOM_WALL_APT: '#bae6fd',
  ROOM_FLOOR_APT: '#e0f2fe',
  
  ROOM_WALL_LIB: '#fef3c7',
  ROOM_FLOOR_LIB: '#78350f',
  ROOM_WALL_ARENA: '#451a03',
  ROOM_FLOOR_ARENA: '#171717',

  // Furniture
  FURNITURE_WOOD: '#d97706',
  FURNITURE_BED: '#60a5fa',
  FURNITURE_TV: '#000000',
  FURNITURE_PLANT: '#4ade80',
  FURNITURE_RUG: '#f43f5e',
  FURNITURE_POSTER: '#facc15',
  FURNITURE_BOOKSHELF: '#713f12',
  
  // Gore
  BLOOD: ['#ef4444', '#dc2626', '#b91c1c'], 
  BLOOD_POOL: '#991b1b',
  
  // Character Gen - Bright colors
  SKIN_TONES: ['#fecaca', '#fca5a5', '#fdba74', '#d4a373', '#a16207', '#8d5524', '#451a03'],
  CLOTHING: ['#f87171', '#fb923c', '#a3e635', '#22d3ee', '#a78bfa', '#e879f9', '#fb7185', '#fbbf24'],
  PANTS: ['#334155', '#1e3a8a', '#374151', '#4c1d95', '#78350f', '#57534e'],
  HAIR: ['#09090b', '#78350f', '#fbbf24', '#f87171', '#c084fc', '#9ca3af', '#f472b6'],
  CAP_COLOR: '#dc2626'
};