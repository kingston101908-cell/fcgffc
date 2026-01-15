import React, { useRef, useEffect } from 'react';
import { EntityType, GameState, LivingEntity, Entity, Particle, Door, Room, Vector2, Furniture, Building, HairStyle, Expression } from '../types';
import { GAME_CONFIG, COLORS, PHYSICS, ZOOM_LEVEL } from '../constants';
import { generateId, checkPointInBox, createBloodExplosion, clamp, getDistance, traceRoundRect } from '../utils/gameUtils';

interface GameCanvasProps {
  onGameOver: (score: number) => void;
  isPaused: boolean;
  setScore: (score: number) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ onGameOver, isPaused, setScore }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameId = useRef<number>(0);
  
  const stateRef = useRef<GameState>({
    player: {
      id: 'player',
      type: EntityType.Player,
      pos: { x: 500, y: PHYSICS.GROUND_Y },
      velocity: { x: 0, y: 0 },
      radius: GAME_CONFIG.PLAYER_WIDTH,
      rotation: 0,
      color: COLORS.PLAYER_CLOTH,
      markedForDeletion: false,
      health: GAME_CONFIG.PLAYER_MAX_HEALTH,
      maxHealth: GAME_CONFIG.PLAYER_MAX_HEALTH,
      speed: 0,
      lastShotTime: 0,
      skinColor: '#fecaca',
      clothingColor: COLORS.PLAYER_CLOTH,
      pantsColor: COLORS.PLAYER_PANTS,
      hairColor: '#3f2e23',
      hairStyle: 'SHORT',
      height: GAME_CONFIG.PLAYER_HEIGHT,
      walkAnimPhase: 0,
      isGrounded: true,
      facingRight: true,
      recoil: 0,
      roomId: null,
      facingDir: 'RIGHT',
      hitFlash: 0,
      aimAngle: 0,
      blinkTimer: 0,
      talkTimer: 0,
      talkDuration: 0,
      isGunEquipped: true,
      isBleeding: false,
      lastBleedTime: 0,
      expression: 'NEUTRAL',
      bulletHoles: []
    },
    bots: [],
    bullets: [],
    particles: [],
    corpses: [],
    doors: [],
    rooms: {},
    buildings: [],
    score: 0,
    isGameOver: false,
    isPaused: false,
    mousePos: { x: 0, y: 0 },
    keysPressed: new Set(),
    cameraShake: 0,
    cameraX: 0,
    cameraY: 0
  });

  // --- Init ---
  useEffect(() => {
    generateCity();
  }, []);

  const generateCity = () => {
    const doors: Door[] = [];
    const rooms: Record<string, Room> = {};
    const buildings: Building[] = [];
    
    // Ensure one of each special room
    let libraryPlaced = false;
    let arenaPlaced = false;

    // Generate Buildings
    let currentX = 200;
    while (currentX < PHYSICS.WORLD_WIDTH - 200) {
      const isGap = Math.random() < 0.1;
      if (isGap) {
        currentX += 100 + Math.random() * 100;
        continue;
      }

      const width = 200 + Math.random() * 200;
      const height = 300 + Math.random() * 250;
      const type = Math.random() > 0.6 ? 'TALL' : Math.random() > 0.3 ? 'WIDE' : 'SHOP';
      
      const bColors = [COLORS.BUILDING_BRICK_RED, COLORS.BUILDING_BLUE, COLORS.BUILDING_PURPLE, COLORS.BUILDING_CONCRETE];
      const bColor = bColors[Math.floor(Math.random() * bColors.length)];
      
      const roomId = generateId();
      const doorId = generateId();
      
      const roomW = 800 + Math.random() * 400;
      const roomH = 600 + Math.random() * 200;
      
      let roomType: 'SHOP' | 'OFFICE' | 'APARTMENT' | 'LIBRARY' | 'ARENA' = 'APARTMENT';
      
      // Determine Room Type
      if (!arenaPlaced && currentX > 1000) {
          roomType = 'ARENA';
          arenaPlaced = true;
      } else if (!libraryPlaced && currentX > 2000) {
          roomType = 'LIBRARY';
          libraryPlaced = true;
      } else {
          if (type === 'SHOP') roomType = 'SHOP';
          else if (type === 'WIDE') roomType = 'OFFICE';
      }

      const furniture: Furniture[] = [];
      const furnitureCount = roomType === 'ARENA' ? 0 : 5 + Math.floor(Math.random() * 6); // Arena is empty
      
      // Decoration (Rugs, Posters)
      if (roomType !== 'ARENA') {
        for(let k=0; k<2; k++) {
           furniture.push({ id: generateId(), type: 'POSTER', x: 100 + Math.random()*(roomW-200), y: -20, width: 40, height: 60, color: COLORS.FURNITURE_POSTER, rotation: 0 });
        }
        furniture.push({ id: generateId(), type: 'RUG', x: roomW/2 - 100, y: roomH - 100, width: 200, height: 80, color: '#9f1239', rotation: 0 });
      }

      for(let j=0; j<furnitureCount; j++) {
         const itemX = 50 + Math.random() * (roomW - 100);
         const itemY = 150 + Math.random() * (roomH - 200); 
         if (roomType === 'APARTMENT') {
            if (j === 0) furniture.push({ id: generateId(), type: 'BED', x: itemX, y: itemY, width: 80, height: 120, color: COLORS.FURNITURE_BED, rotation: 0 });
            else if (Math.random() > 0.5) furniture.push({ id: generateId(), type: 'TV', x: itemX, y: itemY, width: 60, height: 20, color: COLORS.FURNITURE_TV, rotation: 0 });
            else furniture.push({ id: generateId(), type: 'PLANT', x: itemX, y: itemY, width: 30, height: 30, color: COLORS.FURNITURE_PLANT, rotation: 0 });
         } else if (roomType === 'OFFICE') {
            furniture.push({ id: generateId(), type: 'DESK', x: itemX, y: itemY, width: 100, height: 50, color: COLORS.FURNITURE_WOOD, rotation: 0 });
         } else if (roomType === 'LIBRARY') {
            furniture.push({ id: generateId(), type: 'BOOKSHELF', x: itemX, y: itemY, width: 120, height: 140, color: COLORS.FURNITURE_BOOKSHELF, rotation: 0 });
         } else {
            furniture.push({ id: generateId(), type: 'SHELF', x: itemX, y: itemY, width: 120, height: 40, color: '#57534e', rotation: 0 });
         }
      }

      // Special Furniture for Arena
      if (roomType === 'ARENA') {
          // Just some blood stains or empty crate?
          furniture.push({ id: generateId(), type: 'RUG', x: roomW/2 - 200, y: roomH/2 - 100, width: 400, height: 200, color: '#3f1a1a', rotation: 0 });
      }

      // Room Colors
      let wallC = COLORS.ROOM_WALL_APT;
      let floorC = COLORS.ROOM_FLOOR_APT;
      
      if (roomType === 'OFFICE') { wallC = COLORS.ROOM_WALL_OFFICE; floorC = COLORS.ROOM_FLOOR_OFFICE; }
      if (roomType === 'SHOP') { wallC = COLORS.ROOM_WALL_SHOP; floorC = COLORS.ROOM_FLOOR_SHOP; }
      if (roomType === 'LIBRARY') { wallC = COLORS.ROOM_WALL_LIB; floorC = COLORS.ROOM_FLOOR_LIB; }
      if (roomType === 'ARENA') { wallC = COLORS.ROOM_WALL_ARENA; floorC = COLORS.ROOM_FLOOR_ARENA; }

      rooms[roomId] = {
        id: roomId,
        width: roomW,
        height: roomH,
        type: roomType,
        wallColor: wallC,
        floorColor: floorC,
        furniture
      };

      doors.push({
        id: doorId,
        x: currentX + width / 2, 
        y: PHYSICS.GROUND_Y,
        roomId: roomId,
        color: COLORS.DOOR_FILL
      });

      buildings.push({
        id: generateId(),
        x: currentX,
        width,
        height,
        color: bColor,
        windowColor: Math.random() > 0.5 ? COLORS.BUILDING_WINDOW_OFF : COLORS.BUILDING_WINDOW_LIT,
        type,
        doorId,
        seed: Math.random()
      });

      // Spawn residents
      if (roomType === 'ARENA') {
          // BOSS SPAWN
          const boss = createBot({ x: roomW/2, y: roomH/2 });
          boss.roomId = roomId;
          boss.skinColor = '#3f2e23'; // Dark brown/Black skin
          boss.hairStyle = 'CAP';
          boss.hairColor = '#ef4444'; // Red Cap
          boss.health = 100;
          boss.maxHealth = 100;
          boss.clothingColor = '#171717'; // Black Shirt
          boss.pantsColor = '#171717'; // Black Pants
          boss.isGunEquipped = true;
          boss.isHostile = true;
          stateRef.current.bots.push(boss);
      } else {
          const numResidents = 1 + Math.floor(Math.random() * 2);
          for (let i = 0; i < numResidents; i++) {
              const resident = createBot({ x: roomW/2, y: roomH/2 });
              resident.roomId = roomId;
              resident.targetPos = { x: roomW/2 + (Math.random()-0.5)*300, y: roomH/2 };
              if (roomType === 'LIBRARY') {
                  resident.isGunEquipped = false;
              }
              stateRef.current.bots.push(resident);
          }
      }

      currentX += width + 10;
    }

    stateRef.current.doors = doors;
    stateRef.current.rooms = rooms;
    stateRef.current.buildings = buildings;
  };

  const createBot = (pos: Vector2): LivingEntity => {
    const hairstyles: HairStyle[] = ['SHORT', 'LONG', 'SPIKY', 'BOB', 'MOHAWK', 'AFRO', 'PONYTAIL', 'MESSY', 'BALD'];
    return {
      id: generateId(),
      type: EntityType.Bot,
      pos: pos,
      velocity: { x: 0, y: 0 },
      radius: GAME_CONFIG.BOT_WIDTH,
      rotation: 0,
      color: '#fff', 
      markedForDeletion: false,
      health: GAME_CONFIG.BOT_MAX_HEALTH,
      maxHealth: GAME_CONFIG.BOT_MAX_HEALTH,
      speed: GAME_CONFIG.BOT_SPEED + Math.random() * 0.5,
      lastShotTime: 0,
      skinColor: COLORS.SKIN_TONES[Math.floor(Math.random() * COLORS.SKIN_TONES.length)],
      clothingColor: COLORS.CLOTHING[Math.floor(Math.random() * COLORS.CLOTHING.length)],
      pantsColor: COLORS.PANTS[Math.floor(Math.random() * COLORS.PANTS.length)],
      hairColor: COLORS.HAIR[Math.floor(Math.random() * COLORS.HAIR.length)],
      hairStyle: hairstyles[Math.floor(Math.random() * hairstyles.length)],
      height: GAME_CONFIG.BOT_HEIGHT,
      walkAnimPhase: Math.random() * Math.PI * 2,
      isGrounded: true,
      facingRight: Math.random() > 0.5,
      facingDir: 'DOWN',
      targetX: undefined,
      targetPos: undefined,
      waitTime: 0,
      recoil: 0,
      roomId: null,
      hitFlash: 0,
      aimAngle: 0,
      blinkTimer: Math.random() * 200,
      talkTimer: 0,
      talkDuration: 0,
      isGunEquipped: Math.random() > 0.9,
      isBleeding: false,
      lastBleedTime: 0,
      expression: 'NEUTRAL',
      isHostile: false,
      bulletHoles: []
    };
  };

  const spawnCivilian = () => {
    const state = stateRef.current;
    if (state.bots.length > 50) return; 

    const side = Math.random() > 0.5 ? 1 : -1;
    const pos = { x: state.cameraX + (window.innerWidth/ZOOM_LEVEL)/2 + side * ((window.innerWidth/ZOOM_LEVEL)/2 + 100), y: PHYSICS.GROUND_Y };
    if (pos.x < 0 || pos.x > PHYSICS.WORLD_WIDTH) return;

    state.bots.push(createBot(pos));
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      stateRef.current.keysPressed.add(e.code);
      if (e.code === 'KeyE') handleInteraction();
      if (e.code === 'KeyQ') {
        const player = stateRef.current.player;
        player.isGunEquipped = !player.isGunEquipped;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => stateRef.current.keysPressed.delete(e.code);
    const handleMouseMove = (e: MouseEvent) => {
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        stateRef.current.mousePos = {
          x: (e.clientX - rect.left) / ZOOM_LEVEL,
          y: (e.clientY - rect.top) / ZOOM_LEVEL
        };
      }
    };
    
    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0 && !stateRef.current.isPaused && !stateRef.current.isGameOver) {
        shootBullet(true, null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  useEffect(() => {
    stateRef.current.isPaused = isPaused;
  }, [isPaused]);

  const handleInteraction = () => {
    const state = stateRef.current;
    const player = state.player;

    if (player.roomId) {
      const room = state.rooms[player.roomId];
      const doorX = room.width / 2;
      const doorY = room.height - 10;
      
      const dist = getDistance(player.pos, { x: doorX, y: doorY });
      if (dist < 100) {
         const door = state.doors.find(d => d.roomId === player.roomId);
         if (door) {
           player.roomId = null;
           player.pos.x = door.x;
           player.pos.y = PHYSICS.GROUND_Y;
           player.velocity = { x: 0, y: 0 };
           player.facingDir = 'DOWN';
         }
      }
    } else {
      let nearestDoor: Door | null = null;
      let minDist = 60;
      state.doors.forEach(d => {
        const dist = Math.abs(player.pos.x - d.x);
        if (dist < minDist) {
          minDist = dist;
          nearestDoor = d;
        }
      });

      if (nearestDoor) {
        const d = nearestDoor as Door;
        player.roomId = d.roomId;
        const room = state.rooms[d.roomId];
        player.pos.x = room.width / 2;
        player.pos.y = room.height - 80;
        player.velocity = { x: 0, y: 0 };
        player.facingDir = 'UP';
      }
    }
  };

  const shootBullet = (isPlayer: boolean, shooter: LivingEntity | null) => {
    const state = stateRef.current;
    const now = Date.now();
    const entity = isPlayer ? state.player : shooter;
    if (!entity || !entity.isGunEquipped) return;

    if (now - entity.lastShotTime > GAME_CONFIG.PLAYER_FIRE_RATE) {
      let origin = { ...entity.pos };
      let angle = entity.aimAngle;
      
      if (!isPlayer && shooter) {
          // Determine angle to player if bot
          const dx = state.player.pos.x - shooter.pos.x;
          const dy = state.player.pos.y - shooter.pos.y;
          angle = Math.atan2(dy, dx);
          entity.facingDir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
          entity.aimAngle = angle;
      } else if (isPlayer) {
          // Recalculate based on mouse for player
          const playerScreenX = state.player.pos.x - state.cameraX;
          const playerScreenY = state.player.pos.y - state.cameraY;
          angle = Math.atan2(state.mousePos.y - (playerScreenY - 30), state.mousePos.x - playerScreenX); 
      }

      const muzzleDist = 25;
      const muzzlePos = {
        x: origin.x + Math.cos(angle) * muzzleDist,
        y: (origin.y - 35) + Math.sin(angle) * muzzleDist
      };

      const bullet: Entity = {
        id: generateId(),
        type: EntityType.Bullet,
        pos: muzzlePos,
        velocity: {
          x: Math.cos(angle) * GAME_CONFIG.BULLET_SPEED,
          y: Math.sin(angle) * GAME_CONFIG.BULLET_SPEED
        },
        radius: GAME_CONFIG.BULLET_RADIUS,
        rotation: angle,
        color: COLORS.BULLET,
        markedForDeletion: false,
        roomId: entity.roomId
      };

      const shell: Particle = {
        id: generateId(),
        type: EntityType.Shell,
        pos: { x: origin.x, y: origin.y - 30 },
        velocity: {
           x: -Math.cos(angle) * 3 + (Math.random() - 0.5),
           y: -4 - Math.random()
        },
        radius: 2, size: 2, rotation: Math.random(), color: COLORS.SHELL,
        markedForDeletion: false, life: 2.0, maxLife: 2.0, decay: 0.01, onGround: false,
        roomId: entity.roomId,
        rotVelocity: (Math.random()-0.5) * 0.5
      };

      state.bullets.push(bullet);
      state.particles.push(shell);
      entity.lastShotTime = Date.now();
      entity.rotation = angle;
      entity.recoil = 2.0; 
      entity.expression = 'ANGRY';
      setTimeout(() => { if (entity) entity.expression = 'NEUTRAL'; }, 500);
      if (isPlayer) state.cameraShake = 4;
    }
  };

  const update = () => {
    const state = stateRef.current;
    if (state.isPaused || state.isGameOver) return;

    const keys = state.keysPressed;
    const player = state.player;

    if (player.roomId) {
      const room = state.rooms[player.roomId];
      let dx = 0; let dy = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy = -1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy = 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx = -1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx = 1;

      if (dx !== 0 || dy !== 0) {
        const mag = Math.sqrt(dx*dx + dy*dy);
        dx /= mag; dy /= mag;
        player.walkAnimPhase += 0.3;
      } else {
        player.walkAnimPhase = 0;
      }
      
      const screenX = player.pos.x - state.cameraX;
      const screenY = player.pos.y - state.cameraY;
      player.aimAngle = Math.atan2(state.mousePos.y - screenY, state.mousePos.x - screenX);

      const aimDx = state.mousePos.x - screenX;
      const aimDy = state.mousePos.y - screenY;
      const isMovingInRoom = dx !== 0 || dy !== 0;
      if (isMovingInRoom) {
        player.facingDir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
        if (Math.abs(dx) > Math.abs(dy)) player.facingRight = dx > 0;
      } else if (Math.abs(aimDx) > Math.abs(aimDy)) {
        player.facingDir = aimDx > 0 ? 'RIGHT' : 'LEFT';
        player.facingRight = aimDx > 0;
      } else {
        player.facingDir = aimDy > 0 ? 'DOWN' : 'UP';
      }

      const moveSpeed = GAME_CONFIG.PLAYER_MAX_SPEED * 0.7;
      player.velocity.x += dx * GAME_CONFIG.PLAYER_SPEED;
      player.velocity.y += dy * GAME_CONFIG.PLAYER_SPEED;
      player.velocity.x = clamp(player.velocity.x, -moveSpeed, moveSpeed);
      player.velocity.y = clamp(player.velocity.y, -moveSpeed, moveSpeed);

      if (dx === 0) player.velocity.x *= PHYSICS.ROOM_FRICTION;
      if (dy === 0) player.velocity.y *= PHYSICS.ROOM_FRICTION;

      player.pos.x += player.velocity.x;
      player.pos.y += player.velocity.y;
      player.pos.x = clamp(player.pos.x, 20, room.width - 20);
      player.pos.y = clamp(player.pos.y, 50, room.height - 20);

    } else {
      if (keys.has('KeyA') || keys.has('ArrowLeft')) player.velocity.x -= GAME_CONFIG.PLAYER_SPEED;
      if (keys.has('KeyD') || keys.has('ArrowRight')) player.velocity.x += GAME_CONFIG.PLAYER_SPEED;
      if ((keys.has('KeyW') || keys.has('Space') || keys.has('ArrowUp')) && player.isGrounded) {
        player.velocity.y = -PHYSICS.JUMP_FORCE;
        player.isGrounded = false;
        spawnDust(player.pos);
      }
      
      applySideScrollerPhysics(player);
      
      const screenX = player.pos.x - state.cameraX;
      const isMoving = Math.abs(player.velocity.x) > 0.1;
      
      if (!isMoving && player.isGrounded && Math.abs(state.mousePos.x - screenX) < 40) {
         player.facingDir = 'DOWN';
      } else {
         player.facingDir = state.mousePos.x > screenX ? 'RIGHT' : 'LEFT';
      }
      
      player.aimAngle = Math.atan2(state.mousePos.y - (player.pos.y - state.cameraY - 45), state.mousePos.x - screenX);

      if (isMoving && player.isGrounded) player.walkAnimPhase += Math.abs(player.velocity.x) * 0.05;
      else if (!player.isGrounded) player.walkAnimPhase = 0;
      else player.walkAnimPhase = 0;
    }

    player.recoil *= 0.8;
    if (player.hitFlash > 0) player.hitFlash--;

    if (player.blinkTimer > 0) player.blinkTimer--;
    else player.blinkTimer = 100 + Math.random() * 300; 

    const viewportW = window.innerWidth / ZOOM_LEVEL;
    const viewportH = window.innerHeight / ZOOM_LEVEL;
    const verticalOffset = viewportH * 0.25; 

    if (player.roomId) {
       const room = state.rooms[player.roomId];
       const targetCamX = -(viewportW - room.width) / 2;
       const targetCamY = -(viewportH - room.height) / 2;
       if (room.width > viewportW) state.cameraX += (player.pos.x - viewportW / 2 - state.cameraX) * 0.1;
       else state.cameraX = targetCamX;
       
       if (room.height > viewportH) state.cameraY += (player.pos.y - viewportH / 2 - state.cameraY) * 0.1;
       else state.cameraY = targetCamY;
    } else {
       const targetCamX = player.pos.x - viewportW / 2;
       const targetCamY = (player.pos.y - viewportH / 2) - verticalOffset; 
       
       state.cameraX += (targetCamX - state.cameraX) * 0.1;
       state.cameraY += (targetCamY - state.cameraY) * 0.1;
       state.cameraX = clamp(state.cameraX, 0, PHYSICS.WORLD_WIDTH - viewportW);
    }

    updateEntities();
  };

  const updateEntities = () => {
    const state = stateRef.current;
    const torsoW = 12;
    const torsoH = 24;
    const legsH = 22;
    const maxHoles = 6;

    const addBulletHole = (entity: LivingEntity, hitPos: Vector2) => {
      const localX = clamp(hitPos.x - entity.pos.x, -torsoW / 2 + 1, torsoW / 2 - 1);
      const torsoTop = -legsH - torsoH;
      const localY = clamp(hitPos.y - entity.pos.y, torsoTop + 2, -legsH - 2);
      const u = (localX + torsoW / 2) / torsoW;
      const v = (localY - torsoTop) / torsoH;
      const hole = { u, v, size: 1 + Math.random() * 1.2 };
      entity.bulletHoles.push(hole);
      if (entity.bulletHoles.length > maxHoles) entity.bulletHoles.shift();
    };

    const getBloodCount = (baseCount: number) => {
      const available = GAME_CONFIG.MAX_PARTICLES - state.particles.length;
      if (available <= 6) return 4;
      return Math.max(4, Math.min(baseCount, Math.floor(available * 0.4)));
    };
    
    // Performance Limits: Strictly trim arrays if they get too big
    if (state.corpses.length > GAME_CONFIG.MAX_CORPSES) {
        // Remove from beginning (oldest)
        state.corpses.splice(0, state.corpses.length - GAME_CONFIG.MAX_CORPSES);
    }
    if (state.particles.length > GAME_CONFIG.MAX_PARTICLES) {
        state.particles.splice(0, state.particles.length - GAME_CONFIG.MAX_PARTICLES);
    }

    state.bullets.forEach(b => {
      b.pos.x += b.velocity.x;
      b.pos.y += b.velocity.y;
      if (b.roomId) {
         const room = state.rooms[b.roomId];
         if (b.pos.x < 0 || b.pos.x > room.width || b.pos.y < 0 || b.pos.y > room.height) b.markedForDeletion = true;
      } else {
         if (b.pos.y > PHYSICS.GROUND_Y) {
            b.markedForDeletion = true;
            spawnDust(b.pos);
         }
      }
    });

    if (state.bots.length < 50 && Math.random() < 0.05) spawnCivilian(); 
    
    state.bots.forEach(bot => {
      if (Math.abs(bot.pos.x - state.player.pos.x) > 4000 && !bot.roomId) {
          bot.markedForDeletion = true; 
          return;
      }

      if (bot.hitFlash > 0) bot.hitFlash--;
      
      // BOSS AI logic
      if (bot.isHostile && bot.roomId === state.player.roomId) {
          // Hunt player
          bot.targetPos = state.player.pos;
          shootBullet(false, bot);
      }
      
      if (bot.isBleeding) {
          if (Date.now() - bot.lastBleedTime > 400) { 
              bot.health -= 3;
              bot.lastBleedTime = Date.now();
              state.particles.push({
                  id: generateId(),
                  type: EntityType.Particle,
                  pos: { x: bot.pos.x + (Math.random()-0.5)*10, y: bot.pos.y - 20 },
                  velocity: { x: 0, y: 1 },
                  radius: 2, size: 2, rotation: 0,
                  color: COLORS.BLOOD[0],
                  life: 0.5, maxLife: 0.5, decay: 0.05,
                  onGround: false, markedForDeletion: false, roomId: bot.roomId
              });
              if (bot.health <= 0) killBot(bot);
          }
      }

      if (bot.blinkTimer > 0) bot.blinkTimer--;
      else {
          bot.blinkTimer = 100 + Math.random() * 300; 
          bot.expression = 'BLINK';
          setTimeout(() => { if(!bot.markedForDeletion) bot.expression = 'NEUTRAL'; }, 150);
      }

      if (bot.roomId) {
        const room = state.rooms[bot.roomId];
        
        // If hostile, target is already set to player above
        if (!bot.isHostile) {
            if (!bot.targetPos && !bot.interactingWith && Math.random() < 0.03) {
               if (Math.random() < 0.5 && room.furniture.length > 0) {
                   const furn = room.furniture[Math.floor(Math.random() * room.furniture.length)];
                   bot.targetPos = { x: furn.x + furn.width/2, y: furn.y + furn.height + 20 };
                   bot.interactingWith = furn.id;
               } else {
                   bot.targetPos = { x: 50 + Math.random() * (room.width - 100), y: 150 + Math.random() * (room.height - 200) };
                   bot.interactingWith = undefined;
               }
            }
        }

        if (bot.targetPos) {
           const dx = bot.targetPos.x - bot.pos.x;
           const dy = bot.targetPos.y - bot.pos.y;
           const dist = Math.sqrt(dx*dx + dy*dy);
           if (dist < 10 && !bot.isHostile) { 
             bot.targetPos = undefined;
             bot.walkAnimPhase = 0;
             if (bot.interactingWith) {
                 bot.waitTime = 100 + Math.random() * 200; 
                 bot.facingDir = 'UP';
             }
           } else {
             bot.velocity.x += (dx/dist) * bot.speed * 0.5;
             bot.velocity.y += (dy/dist) * bot.speed * 0.5;
             bot.walkAnimPhase += 0.2;
             bot.facingDir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : (dy > 0 ? 'DOWN' : 'UP');
           }
        } else if (bot.waitTime && bot.waitTime > 0) {
             bot.waitTime--;
        }
        bot.velocity.x *= PHYSICS.ROOM_FRICTION;
        bot.velocity.y *= PHYSICS.ROOM_FRICTION;
        bot.pos.x += bot.velocity.x;
        bot.pos.y += bot.velocity.y;
      } else {
        if (bot.waitTime && bot.waitTime > 0) {
            bot.waitTime--;
            bot.velocity.x = 0;
            bot.facingDir = 'DOWN';
            bot.walkAnimPhase = 0;
        } else {
            if (bot.targetX === undefined) {
                if (Math.random() < 0.3) {
                    bot.waitTime = 100 + Math.random() * 200;
                    bot.targetX = undefined;
                } else {
                    bot.targetX = bot.pos.x + (Math.random() - 0.5) * 800;
                }
            } else {
                const dist = bot.targetX - bot.pos.x;
                if (Math.abs(dist) < 20) {
                    bot.targetX = undefined;
                    bot.waitTime = 60; 
                } else {
                    const dir = Math.sign(dist);
                    bot.velocity.x += dir * bot.speed * 0.5; 
                    bot.facingDir = dir > 0 ? 'RIGHT' : 'LEFT';
                    bot.walkAnimPhase += 0.2;
                }
            }
        }
        applySideScrollerPhysics(bot);
      }

      state.bullets.forEach(bullet => {
         // Shoot BOTS
         if (!bullet.markedForDeletion && bullet.roomId === bot.roomId) {
            if (checkPointInBox(bullet.pos, {x: bot.pos.x, y: bot.pos.y}, {w: 30, h: 60})) {
               bullet.markedForDeletion = true;
               const hitHeight = (bot.pos.y) - bullet.pos.y;
               let damage = 0;
               let instantKill = false;
               let isBleedHit = false;

               if (hitHeight > 45) { 
                   damage = 80; 
                   if (damage >= bot.health) instantKill = true;
               } else if (hitHeight > 25) { 
                   damage = GAME_CONFIG.BULLET_DAMAGE;
                   isBleedHit = true; 
               } else { 
                   damage = 5;
                   isBleedHit = true;
               }

               bot.health -= damage;
               bot.hitFlash = 5;
               bot.expression = 'SCARED';
               bot.velocity.x += Math.cos(bullet.rotation) * 4;
               bot.velocity.y += Math.sin(bullet.rotation) * 4;
               bot.waitTime = 0;
               bot.targetX = bot.pos.x + (Math.sign(bullet.velocity.x) * 200);

               if (isBleedHit && bot.health > 0) bot.isBleeding = true;
               addBulletHole(bot, bullet.pos);

               const blood = createBloodExplosion(
                 bullet.pos,
                 bullet.rotation,
                 bot.roomId === null,
                 PHYSICS.GROUND_Y,
                 getBloodCount(instantKill ? 30 : 8)
               );
               blood.forEach(p => p.roomId = bot.roomId);
               state.particles.push(...blood);
               
               if (bot.health <= 0) killBot(bot);
            }
         }
      });
    });
    
    // Shoot CORPSES logic
    state.corpses.forEach(corpse => {
       corpse.velocity.x *= 0.9;
       corpse.velocity.y *= 0.9; 
       
       if (corpse.roomId) {
           // Inside room physics (No gravity, stick to bounds)
           const room = state.rooms[corpse.roomId];
           corpse.pos.x += corpse.velocity.x;
           corpse.pos.y += corpse.velocity.y;
           // Keep inside room
           corpse.pos.x = clamp(corpse.pos.x, 20, room.width - 20);
           corpse.pos.y = clamp(corpse.pos.y, 50, room.height - 20);
       } else {
           // Outside physics (Gravity)
           corpse.velocity.y += PHYSICS.GRAVITY;
           corpse.pos.x += corpse.velocity.x;
           corpse.pos.y += corpse.velocity.y;
           
           if (corpse.pos.y > PHYSICS.GROUND_Y) {
               corpse.pos.y = PHYSICS.GROUND_Y;
               corpse.velocity.y = 0;
           }
       }

       // Bullet Collision
       state.bullets.forEach(bullet => {
           if (!bullet.markedForDeletion && bullet.roomId === corpse.roomId) {
               if (checkPointInBox(bullet.pos, {x: corpse.pos.x, y: corpse.pos.y}, {w: 40, h: 20})) {
                   bullet.markedForDeletion = true;
                   corpse.velocity.x += Math.cos(bullet.rotation) * 2;
                   corpse.velocity.y += Math.sin(bullet.rotation) * 2;
                   
                   addBulletHole(corpse, bullet.pos);
                   const blood = createBloodExplosion(
                     bullet.pos,
                     bullet.rotation,
                     corpse.roomId === null,
                     PHYSICS.GROUND_Y,
                     getBloodCount(6)
                   );
                   blood.forEach(p => p.roomId = corpse.roomId);
                   state.particles.push(...blood);
               }
           }
       });

       if (Math.random() < 0.015 && corpse.roomId === state.player.roomId && state.particles.length < GAME_CONFIG.MAX_PARTICLES * 0.7) {
             state.particles.push({
                  id: generateId(),
                  type: EntityType.Particle,
                  pos: { x: corpse.pos.x + (Math.random()-0.5)*20, y: corpse.pos.y - 5 },
                  velocity: { x: 0, y: 0 },
                  radius: 2, size: 2, rotation: 0,
                  color: COLORS.BLOOD[0],
                  life: 1.0, maxLife: 1.0, decay: 0.02,
                  onGround: true, markedForDeletion: false, roomId: corpse.roomId,
                  isBloodPool: true 
              });
        }
    });

    state.particles.forEach(p => {
       if (p.roomId !== state.player.roomId) {
         p.life -= p.decay * 6;
         if (p.life <= 0) p.markedForDeletion = true;
         return;
       }
       if (p.isBloodPool) {
         if (p.radius < 30) p.radius += 0.05; 
       } else {
         if (p.roomId) {
            p.pos.x += p.velocity.x;
            p.pos.y += p.velocity.y;
            p.velocity.x *= 0.8;
            p.velocity.y *= 0.8;
         } else {
            if (!p.onGround) {
               p.velocity.y += PHYSICS.GRAVITY;
               p.pos.x += p.velocity.x;
               p.pos.y += p.velocity.y;
               if (p.pos.y >= PHYSICS.GROUND_Y) {
                 p.onGround = true;
                 p.pos.y = PHYSICS.GROUND_Y;
                 p.velocity = {x:0, y:0};
               }
            }
         }
       }
       p.life -= p.decay;
       if (p.life <= 0) p.markedForDeletion = true;
       if (p.type === EntityType.Shell) p.rotation += (p.rotVelocity||0);
    });

    state.bullets = state.bullets.filter(b => !b.markedForDeletion);
    state.bots = state.bots.filter(b => !b.markedForDeletion);
    state.particles = state.particles.filter(p => !p.markedForDeletion);
    if (state.cameraShake > 0) state.cameraShake *= 0.9;
  };

  const killBot = (bot: LivingEntity) => {
     if (bot.markedForDeletion) return;
     bot.markedForDeletion = true;
     stateRef.current.score += 100;
     setScore(stateRef.current.score);
     // Apply rotation for dead bodies to lie flat
     const rotation = bot.roomId ? (Math.random() * Math.PI * 2) : 0; 
     stateRef.current.corpses.push({...bot, type: EntityType.Corpse, markedForDeletion: false, expression: 'DEAD', velocity: {x: bot.velocity.x, y: bot.velocity.y}, rotation: rotation });
  };

  const applySideScrollerPhysics = (entity: LivingEntity) => {
    entity.velocity.y += PHYSICS.GRAVITY;
    entity.velocity.x = clamp(entity.velocity.x, -GAME_CONFIG.PLAYER_MAX_SPEED, GAME_CONFIG.PLAYER_MAX_SPEED);
    
    entity.pos.x += entity.velocity.x;
    entity.pos.y += entity.velocity.y;
    
    if (entity.pos.y >= PHYSICS.GROUND_Y) {
      entity.pos.y = PHYSICS.GROUND_Y;
      entity.velocity.y = 0;
      entity.isGrounded = true;
    } else {
      entity.isGrounded = false;
    }
    
    if (entity.isGrounded) entity.velocity.x *= PHYSICS.FRICTION;
    else entity.velocity.x *= PHYSICS.AIR_RESISTANCE;
    
    entity.pos.x = clamp(entity.pos.x, 0, PHYSICS.WORLD_WIDTH);
  };

  const spawnDust = (pos: Vector2) => {
     for(let i=0; i<4; i++) {
        stateRef.current.particles.push({
           id: generateId(), type: EntityType.Particle,
           pos: { ...pos },
           velocity: { x: (Math.random()-0.5)*3, y: -Math.random()*2 },
           radius: 2, size: 2, rotation: 0,
           color: '#78716c', life: 0.4, maxLife: 0.4, decay: 0.05, markedForDeletion: false, onGround: false,
           roomId: null
        });
     }
  };

  const drawMuzzleFlash = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = COLORS.MUZZLE_FLASH;
    ctx.beginPath();
    // Jagged burst shape
    const spikes = 6;
    const outerRadius = size;
    const innerRadius = size / 2.5;
    for (let i = 0; i < spikes * 2; i++) {
        const r = (i % 2 === 0) ? outerRadius : innerRadius;
        const a = (Math.PI * i) / spikes;
        const rand = (Math.random() - 0.5) * 5; // Add jitter
        ctx.lineTo(Math.cos(a) * r + rand, Math.sin(a) * r + rand/2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const drawFurniture = (ctx: CanvasRenderingContext2D, f: Furniture) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      
      if (['BED','TABLE','DESK','PLANT'].includes(f.type)) {
        ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(4, 4, f.width, f.height);
      }
      ctx.fillStyle = f.color;
      if (f.type === 'BED') {
         ctx.fillRect(0, 0, f.width, f.height); ctx.strokeRect(0,0,f.width, f.height);
         ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, f.width, 25); ctx.strokeRect(0,0,f.width, 25);
         ctx.fillStyle = '#93c5fd'; ctx.fillRect(5, 30, f.width-10, f.height - 35); ctx.strokeRect(5,30,f.width-10, f.height-35);
      } else if (f.type === 'PLANT') {
         ctx.fillStyle = '#b45309'; 
         ctx.beginPath(); ctx.arc(f.width/2, f.height/2, f.width/2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
         ctx.fillStyle = f.color; 
         ctx.beginPath(); ctx.arc(f.width/2, f.height/2 - 5, f.width/1.8, 0, Math.PI*2); ctx.fill(); ctx.stroke();
         ctx.beginPath(); ctx.arc(f.width/2 - 5, f.height/2 + 2, f.width/2.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      } else if (f.type === 'TV') {
         ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, f.width, f.height); ctx.strokeRect(0,0,f.width, f.height);
         ctx.fillStyle = '#000'; ctx.fillRect(2, 2, f.width-4, f.height-4);
         ctx.fillStyle = '#38bdf8'; ctx.globalAlpha=0.2; ctx.fillRect(4,4,f.width/2, f.height-8); ctx.globalAlpha=1;
      } else if (f.type === 'POSTER') {
         ctx.fillRect(0, 0, f.width, f.height); ctx.strokeRect(0,0,f.width, f.height);
         ctx.fillStyle = '#000'; ctx.font = '8px monospace'; ctx.fillText('POP', 5, 20);
      } else if (f.type === 'RUG') {
         ctx.fillStyle = f.color; ctx.fillRect(0,0,f.width, f.height);
         ctx.strokeStyle = '#fff'; ctx.lineWidth=2; ctx.strokeRect(4,4,f.width-8, f.height-8);
      } else if (f.type === 'BOOKSHELF') {
         ctx.fillRect(0, 0, f.width, f.height); ctx.strokeRect(0,0,f.width, f.height);
         // Books
         ctx.fillStyle = '#000';
         for(let i=10; i<f.height-10; i+=30) {
             ctx.fillRect(5, i, f.width-10, 4);
             // Random colored books
             for(let k=10; k<f.width-15; k+=8) {
                 ctx.fillStyle = COLORS.CLOTHING[Math.floor(Math.random()*COLORS.CLOTHING.length)];
                 ctx.fillRect(k, i - 15 - Math.random()*5, 6, 15 + Math.random()*5);
             }
         }
      } else {
         ctx.fillRect(0, 0, f.width, f.height); ctx.strokeRect(0,0,f.width, f.height);
         ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(5, 5, f.width-10, f.height-10);
      }
      ctx.restore();
  };

  const drawRoom = (ctx: CanvasRenderingContext2D, room: Room, width: number, height: number) => {
     ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, width, height); // Fill screen background
     
     // Draw the actual room contents centered or positioned
     // Note: cameraX/Y are handled outside of this now
     
     // Outer bounds
     ctx.fillStyle = '#334155'; ctx.fillRect(-20, -20, room.width + 40, room.height + 40);
     // Floor
     ctx.fillStyle = room.floorColor; ctx.fillRect(0, 0, room.width, room.height);
     // Tiles
     ctx.strokeStyle = 'rgba(0,0,0,0.1)'; ctx.lineWidth=2;
     for(let x=0; x<room.width; x+=50) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x, room.height); ctx.stroke(); }
     for(let y=0; y<room.height; y+=50) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(room.width, y); ctx.stroke(); }

     // Arena Label and Grunge
     if (room.type === 'ARENA') {
        // Scratches on floor
        ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
        for(let i=0; i<20; i++) {
           const sx = Math.random() * room.width; const sy = Math.random() * room.height;
           ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (Math.random()-0.5)*100, sy + (Math.random()-0.5)*100); ctx.stroke();
        }
        // Label
        ctx.save();
        ctx.fillStyle = 'rgba(255, 0, 0, 0.15)'; 
        ctx.font = '900 120px impact, sans-serif'; 
        ctx.textAlign = 'center'; 
        ctx.translate(room.width/2, room.height/2);
        ctx.rotate(-0.2);
        ctx.fillText("FIGHT CLUB", 0, 0);
        ctx.restore();
     }

     ctx.lineWidth = 15; ctx.strokeStyle = room.wallColor; ctx.strokeRect(0, 0, room.width, room.height);
     // Inner Stroke
     ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.strokeRect(7, 7, room.width-14, room.height-14);

     room.furniture.forEach(f => drawFurniture(ctx, f));
     
     const doorX = room.width / 2; const doorY = room.height; 
     ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(doorX - 40, doorY - 10, 80, 10);
     
     const player = stateRef.current.player;
     const dist = getDistance(player.pos, {x: doorX, y: doorY});
     if (dist < 100) {
        ctx.fillStyle = '#1e293b'; ctx.font = 'bold 16px sans-serif'; ctx.fillText("EXIT [E]", doorX - 30, doorY - 30);
     }
  };

  const drawCharacter = (ctx: CanvasRenderingContext2D, entity: LivingEntity, isPlayer: boolean, isDead: boolean = false) => {
    ctx.save();
    ctx.translate(entity.pos.x, entity.pos.y);
    if (entity.hitFlash > 0) ctx.filter = 'brightness(500%) sepia(100%) hue-rotate(-50deg) saturate(600%)';

    const STROKE_COLOR = '#000';
    ctx.strokeStyle = STROKE_COLOR;
    ctx.lineWidth = 1.5;

    // Apply rotation for corpses so they lie flat
    if (isDead) {
        if (entity.roomId) {
            // Top down: Dead = Flat on floor (just rotated)
            ctx.rotate(entity.rotation);
            ctx.scale(1.2, 0.8); // Flatten slightly
        } else {
            // Side scroller: Dead = Rotated 90deg on the ground
            ctx.rotate(Math.PI / 2);
            ctx.translate(0, -10); // Adjust so they lie ON the ground, not in it
        }
        ctx.filter = 'grayscale(30%) brightness(80%)';
    }

    const isGunEquipped = entity.isGunEquipped;
    const isMoving = Math.abs(entity.velocity.x) > 0.1 || Math.abs(entity.velocity.y) > 0.1;
    const isJumping = !entity.isGrounded && !entity.roomId && !isDead;
    
    // HAIR RENDERING (Layered)
    const drawBackHair = () => {
        ctx.fillStyle = entity.hairColor;
        const s = entity.hairStyle;
        ctx.beginPath();
        if (s === 'LONG') {
             ctx.moveTo(-8, -2);
             ctx.bezierCurveTo(-10, 4, -9, 10, -8, 12);
             ctx.lineTo(8, 12);
             ctx.bezierCurveTo(9, 10, 10, 4, 8, -2);
             ctx.fill(); ctx.stroke();
        } else if (s === 'PONYTAIL') {
             // Side puff
             ctx.arc(6, -2, 6, 0, Math.PI*2); 
             ctx.fill(); ctx.stroke();
        } else if (s === 'AFRO') {
             ctx.arc(0, -4, 13, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        } else if (s === 'BOB') {
             ctx.moveTo(-9, -4); ctx.lineTo(-9, 5); ctx.lineTo(9, 5); ctx.lineTo(9, -4); ctx.fill(); ctx.stroke();
        }
    };
    
    const drawFrontHair = () => {
        ctx.fillStyle = entity.hairColor;
        const s = entity.hairStyle;
        ctx.beginPath();
        if (s === 'MOHAWK') {
            ctx.moveTo(-1, -9); 
            ctx.lineTo(-2, -18); ctx.lineTo(0, -14); ctx.lineTo(2, -18); ctx.lineTo(1, -9);
            ctx.fill(); ctx.stroke();
        } else if (s === 'SPIKY') {
            ctx.moveTo(-8, -4);
            ctx.lineTo(-9, -12); ctx.lineTo(-5, -9);
            ctx.lineTo(-4, -15); ctx.lineTo(0, -10);
            ctx.lineTo(4, -15); ctx.lineTo(5, -9);
            ctx.lineTo(9, -12); ctx.lineTo(8, -4);
            ctx.quadraticCurveTo(0, -7, -8, -4);
            ctx.fill(); ctx.stroke();
        } else if (s === 'LONG' || s === 'BOB') {
            // Bangs
             ctx.moveTo(-8, -4);
             ctx.quadraticCurveTo(0, -2, 8, -4); // Bottom of bangs
             ctx.bezierCurveTo(9, -8, 8, -12, 0, -12); // Top of head
             ctx.bezierCurveTo(-8, -12, -9, -8, -8, -4);
             ctx.fill(); ctx.stroke();
        } else if (s === 'PONYTAIL') {
             // Pulled back look
             ctx.arc(0, -6, 8, Math.PI, 0); ctx.fill(); ctx.stroke();
        } else if (s === 'MESSY') {
             ctx.moveTo(-8,-4);
             ctx.lineTo(-9,-10); ctx.lineTo(-6,-8);
             ctx.lineTo(-4,-12); ctx.lineTo(4,-12);
             ctx.lineTo(6,-8); ctx.lineTo(9,-10);
             ctx.lineTo(8,-4);
             ctx.quadraticCurveTo(0, -2, -8, -4);
             ctx.fill(); ctx.stroke();
        } else if (s === 'CAP') {
             ctx.fillStyle = entity.hairColor || COLORS.CAP_COLOR;
             ctx.arc(0, -5, 8.5, Math.PI, 0); 
             ctx.rect(-9, -5, 18, 4); 
             ctx.fill(); ctx.stroke();
             // Bill
             ctx.beginPath();
             ctx.moveTo(9, -5); ctx.lineTo(15, -2); ctx.lineTo(9, 1);
             ctx.fill(); ctx.stroke();
        } else if (s === 'SHORT') {
             ctx.arc(0, -5, 8.2, Math.PI, 0); 
             ctx.quadraticCurveTo(0, -7, -8.2, -5);
             ctx.fill(); ctx.stroke();
        }
    };

    const drawHairShine = () => {
        if (entity.hairStyle === 'CAP' || entity.hairStyle === 'BALD') return;
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -10, 6, Math.PI * 1.1, Math.PI * 1.7);
        ctx.stroke();
        ctx.restore();
    };

    const drawTorsoBulletHoles = (x: number, y: number, w: number, h: number) => {
        if (!entity.bulletHoles.length) return;
        ctx.save();
        ctx.fillStyle = '#2b0d0d';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 1;
        entity.bulletHoles.forEach(hole => {
            const hx = x + hole.u * w;
            const hy = y + hole.v * h;
            ctx.beginPath();
            ctx.arc(hx, hy, hole.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
        ctx.restore();
    };

    const drawFace = (xOffset: number, yOffset: number, isSideView: boolean) => {
        const exp = entity.expression;
        // White eyes to fix "weird color circle"
        const eyeY = yOffset;
        const mouthY = yOffset + 4;
        
        ctx.beginPath();
        
        if (isSideView) {
             // Side View Face (Simple Profile)
             // Single Eye
             ctx.fillStyle = '#fff';
             ctx.beginPath(); ctx.arc(xOffset, eyeY, 3, 0, Math.PI*2); ctx.fill(); // Sclera
             ctx.fillStyle = '#000';
             ctx.beginPath(); ctx.arc(xOffset + 1.5, eyeY, 1.2, 0, Math.PI*2); ctx.fill(); // Pupil
             
             // Simple Mouth
             ctx.beginPath();
             ctx.moveTo(xOffset, mouthY); ctx.lineTo(xOffset + 2, mouthY); ctx.stroke();
             return;
        }

        if (exp === 'BLINK') {
            ctx.moveTo(xOffset-2.5, eyeY); ctx.lineTo(xOffset-0.5, eyeY);
            ctx.moveTo(xOffset+0.5, eyeY); ctx.lineTo(xOffset+2.5, eyeY);
            ctx.stroke();
        } else if (exp === 'ANGRY') {
             // Whites
             ctx.fillStyle = '#fff';
             ctx.beginPath(); ctx.arc(xOffset-2, eyeY, 2, 0, Math.PI*2); ctx.fill();
             ctx.beginPath(); ctx.arc(xOffset+2, eyeY, 2, 0, Math.PI*2); ctx.fill();
             // Pupils
             ctx.fillStyle = '#000';
             ctx.fillRect(xOffset-2.5, eyeY-0.5, 1, 1); ctx.fillRect(xOffset+1.5, eyeY-0.5, 1, 1);
             // Brows
             ctx.beginPath();
             ctx.moveTo(xOffset-3, eyeY-2); ctx.lineTo(xOffset, eyeY);
             ctx.moveTo(xOffset+3, eyeY-2); ctx.lineTo(xOffset, eyeY);
             ctx.stroke();
        } else {
             // Whites
             ctx.fillStyle = '#fff';
             ctx.beginPath(); ctx.arc(xOffset-2, eyeY, 2.5, 0, Math.PI*2); ctx.fill();
             ctx.beginPath(); ctx.arc(xOffset+2, eyeY, 2.5, 0, Math.PI*2); ctx.fill();
             // Pupils
             ctx.fillStyle = '#000';
             ctx.beginPath(); ctx.arc(xOffset-2, eyeY, 1, 0, Math.PI*2); ctx.fill();
             ctx.beginPath(); ctx.arc(xOffset+2, eyeY, 1, 0, Math.PI*2); ctx.fill();
        }
        // Mouth
        ctx.beginPath();
        if (exp === 'TALK' || exp === 'SCARED' || exp === 'DEAD') {
            ctx.fillStyle = '#000';
            ctx.arc(xOffset, mouthY, 2, 0, Math.PI*2); ctx.fill();
        } else {
            ctx.moveTo(xOffset-1.5, mouthY); ctx.lineTo(xOffset+1.5, mouthY); ctx.stroke();
        }
    };

    // Shared dimensions for consistency
    const LEG_H = 22;
    const TORSO_H = 24;
    const HEAD_R = 8;
    
    if (entity.facingDir === 'UP' || entity.facingDir === 'DOWN') {
        const bounce = isMoving ? Math.abs(Math.sin(entity.walkAnimPhase*2)) * 2 : 0;
        ctx.translate(0, -LEG_H + bounce);
        
        // Animated Legs
        const legOffsetL = isMoving ? Math.sin(entity.walkAnimPhase) * 3 : 0;
        const legOffsetR = isMoving ? Math.sin(entity.walkAnimPhase + Math.PI) * 3 : 0;

        ctx.fillStyle = entity.pantsColor;
        traceRoundRect(ctx, -5, legOffsetL, 4, LEG_H, 2); ctx.fill(); ctx.stroke();
        traceRoundRect(ctx, 1, legOffsetR, 4, LEG_H, 2); ctx.fill(); ctx.stroke();

        ctx.translate(0, -TORSO_H);
        
        const armSwing = isMoving ? Math.sin(entity.walkAnimPhase) : 0;
        
        if (entity.facingDir === 'DOWN') {
            // Front View
            
            // Torso
            ctx.fillStyle = entity.clothingColor;
            traceRoundRect(ctx, -6, 0, 12, TORSO_H, 4); ctx.fill(); ctx.stroke();
            drawTorsoBulletHoles(-6, 0, 12, TORSO_H);

            // Arms
            ctx.fillStyle = entity.clothingColor;
            // L
            ctx.save(); ctx.translate(-6, 4); ctx.rotate(armSwing*0.5); traceRoundRect(ctx, -3, 0, 4, 18, 2); ctx.fill(); ctx.stroke(); 
            // Hand L
            ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(-1, 19, 2.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
            ctx.restore();
            
            // R (Gun Hand)
            ctx.save(); ctx.translate(6, 4); 
            // If holding gun, arm points out to side slightly
            const armRot = (isGunEquipped) ? -0.3 : -armSwing*0.5;
            ctx.rotate(armRot); 
            ctx.fillStyle = entity.clothingColor; traceRoundRect(ctx, -1, 0, 4, 18, 2); ctx.fill(); ctx.stroke();
            // Hand R
            ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(1, 19, 2.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
            // Gun in hand - Visible!
            if (isGunEquipped) {
                 ctx.save(); ctx.translate(1, 18); ctx.rotate(-Math.PI/4); // Angle gun out
                 // Slide Animation
                 const slideX = -3 + (entity.recoil * 2);
                 ctx.fillStyle = '#475569'; ctx.fillRect(0, slideX, 12, 6); ctx.strokeRect(0, slideX, 12, 6); // Slide moves back
                 ctx.fillStyle = '#0f172a'; ctx.fillRect(2, 2, 4, 5); // Grip
                 ctx.restore();
             } 
            ctx.restore();

            // Head Group
            ctx.translate(0, -2);
            // 1. Back Hair
            ctx.save(); ctx.translate(0, -HEAD_R); drawBackHair(); drawHairShine(); ctx.restore();
            // 2. Head Skin
            ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(0, -HEAD_R, HEAD_R, 0, Math.PI*2); ctx.fill(); ctx.stroke();
            // 3. Face
            drawFace(0, -HEAD_R, false);
            // 4. Front Hair
            ctx.save(); ctx.translate(0, -HEAD_R); drawFrontHair(); drawHairShine(); ctx.restore();

        } else {
            // Back View
             // Arms
             ctx.fillStyle = entity.clothingColor;
             ctx.save(); ctx.translate(-6, 4); ctx.rotate(-armSwing*0.5); traceRoundRect(ctx, -3, 0, 4, 18, 2); ctx.fill(); ctx.stroke(); ctx.restore();
             ctx.save(); ctx.translate(6, 4); ctx.rotate(armSwing*0.5); traceRoundRect(ctx, -1, 0, 4, 18, 2); ctx.fill(); ctx.stroke();
             // Hand + gun in back view
             ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(1, 19, 2.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
             if (isGunEquipped) {
                ctx.save(); ctx.translate(1, 18); ctx.rotate(Math.PI/6);
                const slideX = -2 + (entity.recoil * 2);
                ctx.fillStyle = '#475569'; ctx.fillRect(0, slideX, 10, 5); ctx.strokeRect(0, slideX, 10, 5);
                ctx.fillStyle = '#0f172a'; ctx.fillRect(2, 1, 3, 4);
                ctx.restore();
             }
             ctx.restore();

             // Torso
             ctx.fillStyle = entity.clothingColor;
             traceRoundRect(ctx, -6, 0, 12, TORSO_H, 4); ctx.fill(); ctx.stroke();
             drawTorsoBulletHoles(-6, 0, 12, TORSO_H);
             // Backpack/Detail
             ctx.fillStyle = 'rgba(0,0,0,0.1)'; traceRoundRect(ctx, -4, 4, 8, 14, 2); ctx.fill();
             
             // Head Back
             ctx.translate(0, -2);
             // Back Hair
             ctx.save(); ctx.translate(0, -HEAD_R); drawBackHair(); drawHairShine(); ctx.restore();
             // Skin
             ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(0, -HEAD_R, HEAD_R, 0, Math.PI*2); ctx.fill(); ctx.stroke();
             // Back of Hair (Front hair logic often works for back of head too or just full cover)
             ctx.save(); ctx.translate(0, -HEAD_R); drawFrontHair(); drawHairShine(); ctx.restore();
        }
        ctx.restore();
        return;
    }

    // SIDE VIEW
    const dir = entity.facingDir === 'RIGHT' ? 1 : -1;
    const phase = entity.walkAnimPhase;

    ctx.scale(dir, 1);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 2, 0, 0, Math.PI*2); ctx.fill();

    const hipDrop = isMoving ? Math.abs(Math.sin(phase)) * 2 : 0; 
    const jumpLift = isJumping ? 8 : 0;
    
    ctx.translate(0, -LEG_H + hipDrop - jumpLift);

    // Back Leg
    const lAngle = isJumping ? 0.5 : (isMoving ? Math.sin(phase + Math.PI) * 0.9 : 0);
    ctx.save(); ctx.rotate(lAngle); ctx.fillStyle = '#0f172a'; traceRoundRect(ctx, -2, 0, 5, LEG_H, 2); ctx.fill(); ctx.stroke(); ctx.restore();

    // Front Leg
    const rAngle = isJumping ? -1.0 : (isMoving ? Math.sin(phase) * 0.9 : 0);
    ctx.save(); ctx.rotate(rAngle); if (isJumping) ctx.translate(0, -4); ctx.fillStyle = entity.pantsColor; traceRoundRect(ctx, -2, 0, 5, LEG_H, 2); ctx.fill(); ctx.stroke(); ctx.restore();

    ctx.translate(0, -2);
    const breath = Math.sin(Date.now() / 200) * 0.5;
    ctx.translate(0, breath);
    
    let torsoRot = 0;
    if (isGunEquipped) {
        let relativeAim = entity.aimAngle;
        if (dir === -1) relativeAim = Math.PI - relativeAim; 
        while (relativeAim > Math.PI) relativeAim -= Math.PI * 2;
        while (relativeAim < -Math.PI) relativeAim += Math.PI * 2;
        torsoRot = clamp(relativeAim * 0.2, -0.4, 0.4);
    }
    const recoilShift = entity.recoil * -2;
    ctx.translate(recoilShift, 0);
    ctx.rotate(torsoRot);

    // Torso (Extended down to cover hips)
    ctx.fillStyle = entity.clothingColor; traceRoundRect(ctx, -3.5, -TORSO_H - 2, 7, TORSO_H + 5, 3.5); ctx.fill(); ctx.stroke();
    drawTorsoBulletHoles(-3.5, -TORSO_H - 2, 7, TORSO_H + 5);
    
    // Head Group
    ctx.save();
    ctx.translate(0, -TORSO_H - 4);
    ctx.rotate(torsoRot * 0.5); 
    
    // 1. Back Hair (Side view: usually behind ear/neck)
    ctx.save(); ctx.translate(-2, 0); drawBackHair(); drawHairShine(); ctx.restore();
    
    // 2. Face Skin
    ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(0, 0, HEAD_R, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    
    // 3. Side Face Features
    drawFace(4, 0, true); 
    
    // 4. Front Hair
    ctx.save(); ctx.translate(-1, 0); drawFrontHair(); drawHairShine(); ctx.restore();
    ctx.restore();

    // Arms
    ctx.translate(0, -TORSO_H + 4); 
    if (isGunEquipped) {
         let armRot = entity.aimAngle;
         if (dir === -1) armRot = Math.PI - armRot;
         const armRecoil = entity.recoil * -0.3;
         ctx.rotate(armRot);
         ctx.translate(armRecoil, 0); 
         // Back Arm
         ctx.fillStyle = entity.clothingColor; ctx.filter = "brightness(0.8)"; traceRoundRect(ctx, -2, -2, 14, 4, 2); ctx.fill(); ctx.stroke(); ctx.filter = "none";
         // Gun Body
         ctx.fillStyle = '#334155'; ctx.fillRect(10, -1, 12, 4); // Lower receiver
         ctx.fillStyle = '#0f172a'; ctx.fillRect(10, 0, 4, 6); // Grip
         
         // Gun Slide (Animated)
         const slideX = 10 - (entity.recoil * 3); 
         ctx.fillStyle = '#64748b'; ctx.fillRect(slideX, -4, 12, 4); ctx.strokeRect(slideX, -4, 12, 4); 

         // Front Arm
         ctx.fillStyle = entity.clothingColor; traceRoundRect(ctx, -2, -2, 12, 5, 2); ctx.fill(); ctx.stroke();
         // Hand
         ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(10, 1, 2.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
         if (entity.recoil > 0.5) {
            drawMuzzleFlash(ctx, 22, -1, 0, 8 + Math.random() * 6);
         }
    } else {
         const armPhase = isMoving ? Math.sin(phase) : 0;
         const talkArm = entity.expression === 'TALK' ? Math.sin(Date.now()/80) * 0.5 : 0;
         ctx.rotate(armPhase * 0.9 + talkArm);
         ctx.fillStyle = entity.clothingColor; traceRoundRect(ctx, -2, 0, 4, 16, 2); ctx.fill(); ctx.stroke();
         ctx.fillStyle = entity.skinColor; ctx.beginPath(); ctx.arc(0, 17, 2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    }
    
    ctx.filter = 'none';
    ctx.restore();
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = stateRef.current;
    const { cameraX, cameraY, rooms, player, bots, bullets, particles, corpses, doors, buildings } = state;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Sky (Always needed to clear previous frame)
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, COLORS.SKY_TOP);
    gradient.addColorStop(1, COLORS.SKY_BOTTOM);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(ZOOM_LEVEL, ZOOM_LEVEL);
    const viewW = canvas.width / ZOOM_LEVEL;
    const viewH = canvas.height / ZOOM_LEVEL;

    // SPLIT RENDERING: INSIDE VS OUTSIDE
    if (player.roomId) {
        // --- INSIDE RENDERING ---
        // Apply camera relative to room
        ctx.translate(-cameraX, -cameraY);
        
        const room = rooms[player.roomId];
        if (room) {
            drawRoom(ctx, room, viewW, viewH);
            
            // ENTITIES (Optimized Loop: Iterate once, check condition)
            // Draw Corpses First (Background layer)
            corpses.forEach(c => {
                if (c.roomId === player.roomId) drawCharacter(ctx, c, false, true);
            });
            // Draw Blood Pools
            particles.forEach(p => {
                if (p.roomId === player.roomId && p.isBloodPool) {
                    ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation);
                    ctx.fillStyle = p.color; ctx.globalAlpha = p.life;
                    ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI*2); ctx.fill();
                    ctx.restore();
                }
            });
            // Draw Bots
            bots.forEach(b => {
                if (b.roomId === player.roomId) drawCharacter(ctx, b, false);
            });
            // Draw Player
            drawCharacter(ctx, player, true);
            // Draw Particles & Bullets (Top layer)
            particles.forEach(p => {
                if (p.roomId === player.roomId && !p.isBloodPool) {
                    ctx.fillStyle = p.color;
                    if (p.type === EntityType.Shell) ctx.fillRect(p.pos.x, p.pos.y, 2, 2);
                    else { ctx.beginPath(); ctx.arc(p.pos.x, p.pos.y, p.radius, 0, Math.PI*2); ctx.fill(); }
                }
            });
            bullets.forEach(b => {
                if (b.roomId === player.roomId) {
                    ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.pos.x, b.pos.y, b.radius, 0, Math.PI*2); ctx.fill();
                }
            });
        }
    } else {
        // --- OUTSIDE RENDERING ---
        ctx.translate(-cameraX, -cameraY);

        // Ground
        ctx.fillStyle = COLORS.GROUND_CONCRETE;
        ctx.fillRect(cameraX - 100, PHYSICS.GROUND_Y, viewW + 200, 1000); 
        ctx.fillStyle = COLORS.GROUND_ROAD;
        ctx.fillRect(cameraX - 100, PHYSICS.GROUND_Y + 10, viewW + 200, 20);

        // Buildings (Background)
        buildings.forEach(b => {
            if (b.x + b.width < cameraX || b.x > cameraX + viewW) return; // Frustum culling
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, PHYSICS.GROUND_Y - b.height, b.width, b.height);
            // Windows
            ctx.fillStyle = b.windowColor;
            for(let wy = PHYSICS.GROUND_Y - b.height + 20; wy < PHYSICS.GROUND_Y - 50; wy += 40) {
                for(let wx = b.x + 20; wx < b.x + b.width - 20; wx += 30) {
                     if ((wx + wy) % 7 !== 0) ctx.fillRect(wx, wy, 15, 25);
                }
            }
            // Doors
            if (b.doorId) {
                const door = doors.find(d => d.id === b.doorId);
                if (door) {
                    ctx.fillStyle = COLORS.DOOR_FRAME; ctx.fillRect(door.x - 25, door.y - 70, 50, 70);
                    ctx.fillStyle = door.color; ctx.fillRect(door.x - 20, door.y - 65, 40, 65);
                    if (getDistance(player.pos, {x: door.x, y: door.y}) < 60) {
                        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif'; ctx.fillText("ENTER [E]", door.x - 25, door.y - 80);
                    }
                }
            }
        });

        // ENTITIES (Outside)
        corpses.forEach(c => {
            if (!c.roomId) drawCharacter(ctx, c, false, true);
        });
        particles.forEach(p => {
            if (!p.roomId && p.isBloodPool) {
                ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation);
                ctx.fillStyle = p.color; ctx.globalAlpha = p.life;
                ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI*2); ctx.fill();
                ctx.restore();
            }
        });
        bots.forEach(b => {
            if (!b.roomId) drawCharacter(ctx, b, false);
        });
        drawCharacter(ctx, player, true);
        particles.forEach(p => {
            if (!p.roomId && !p.isBloodPool) {
                ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation);
                ctx.fillStyle = p.color;
                if (p.type === EntityType.Shell) ctx.fillRect(-1, -0.5, 2, 1);
                else { ctx.globalAlpha = p.life; ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI*2); ctx.fill(); }
                ctx.restore();
            }
        });
        bullets.forEach(b => {
            if (!b.roomId) {
                ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.pos.x, b.pos.y, b.radius, 0, Math.PI*2); ctx.fill();
            }
        });
    }

    ctx.restore();
  };

  useEffect(() => {
    const loop = () => {
        update();
        draw();
        animationFrameId.current = requestAnimationFrame(loop);
    };
    animationFrameId.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId.current);
  }, [isPaused]);

  return (
    <canvas 
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
        className="block cursor-crosshair"
    />
  );
};

export default GameCanvas;
