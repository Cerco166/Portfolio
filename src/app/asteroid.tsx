'use client';

import { useEffect, useRef } from 'react';

// --- 3D Math / Geometry Helpers ---

type Vector3 = { x: number; y: number; z: number };

function normalize(v: Vector3): Vector3 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot(a: Vector3, b: Vector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross(a: Vector3, b: Vector3): Vector3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function sub(a: Vector3, b: Vector3): Vector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function add(a: Vector3, b: Vector3): Vector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}



// Better pseudo-random noise
function hash(x: number, y: number, z: number) {
  const p = { x: x, y: y, z: z };
  const val = Math.sin(p.x * 12.9898 + p.y * 78.233 + p.z * 45.164) * 43758.5453123;
  return val - Math.floor(val);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function noise3D(x: number, y: number, z: number) {
  const X = Math.floor(x);
  const Y = Math.floor(y);
  const Z = Math.floor(z);
  const fx = x - X;
  const fy = y - Y;
  const fz = z - Z;

  // Smoothing
  const u = fx * fx * (3.0 - 2.0 * fx);
  const v = fy * fy * (3.0 - 2.0 * fy);
  const w = fz * fz * (3.0 - 2.0 * fz);

  return lerp(
    lerp(
      lerp(hash(X, Y, Z), hash(X + 1, Y, Z), u),
      lerp(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u),
      v
    ),
    lerp(
      lerp(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u),
      lerp(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u),
      v
    ),
    w
  );
}

function fbm(x: number, y: number, z: number, octaves = 4) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1.0;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise3D(x * frequency, y * frequency, z * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }
  return value;
}

function ridgedNoise(x: number, y: number, z: number, octaves = 4) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1.0;
  for (let i = 0; i < octaves; i++) {
    let n = noise3D(x * frequency, y * frequency, z * frequency);
    n = 1.0 - Math.abs(n * 2.0 - 1.0);
    n = n * n; // sharpen peaks
    value += n * amplitude;
    frequency *= 2.2;
    amplitude *= 0.5;
  }
  return value;
}

function generateIcosphere(radius: number, subdivisions: number) {
  // Golden ratio
  const t = (1.0 + Math.sqrt(5.0)) / 2.0;

  let vertices: Vector3[] = [
    { x: -1, y: t, z: 0 }, { x: 1, y: t, z: 0 }, { x: -1, y: -t, z: 0 }, { x: 1, y: -t, z: 0 },
    { x: 0, y: -1, z: t }, { x: 0, y: 1, z: t }, { x: 0, y: -1, z: -t }, { x: 0, y: 1, z: -t },
    { x: t, y: 0, z: -1 }, { x: t, y: 0, z: 1 }, { x: -t, y: 0, z: -1 }, { x: -t, y: 0, z: 1 },
  ].map(v => normalize(v));

  let faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  // Subdivide
  for (let s = 0; s < subdivisions; s++) {
    const newFaces: number[][] = [];
    const midPointCache = new Map<string, number>();

    const getMidPoint = (v1Idx: number, v2Idx: number) => {
      const key = v1Idx < v2Idx ? `${v1Idx},${v2Idx}` : `${v2Idx},${v1Idx}`;
      if (midPointCache.has(key)) return midPointCache.get(key)!;

      const v1 = vertices[v1Idx];
      const v2 = vertices[v2Idx];
      const mid = normalize(add(v1, v2)); // midpoint projected to sphere
      const idx = vertices.push(mid) - 1;
      midPointCache.set(key, idx);
      return idx;
    };

    for (const tri of faces) {
      const a = getMidPoint(tri[0], tri[1]);
      const b = getMidPoint(tri[1], tri[2]);
      const c = getMidPoint(tri[2], tri[0]);

      newFaces.push([tri[0], a, c]);
      newFaces.push([tri[1], b, a]);
      newFaces.push([tri[2], c, b]);
      newFaces.push([a, b, c]);
    }
    faces = newFaces;
  }

  // Deform sphere to make it an asteroid
  vertices = vertices.map(v => {
    // 1. Aggressive Large-scale deformation for irregular shape
    const stretchX = 1.6 + fbm(v.x * 0.25, v.y * 0.25, v.z * 0.25, 2) * 0.4;
    const stretchY = 0.9 + fbm(v.x * 0.35 + 50, v.y * 0.35 + 50, v.z * 0.35 + 50, 2) * 0.3;
    const deformedPos = { x: v.x * stretchX, y: v.y * stretchY, z: v.z };

    // 2. Ridged noise for sharp rocky cliffs
    const ridges = ridgedNoise(v.x * 2.5, v.y * 2.5, v.z * 2.5, 4);

    // 3. Finer rocky detail
    const detail = fbm(v.x * 10.0, v.y * 10.0, v.z * 10.0, 3);

    // 4. Procedural Craters
    let craterDeformation = 0;
    const craterSeeds = [
      { x: 1, y: 0.5, z: 0.2, r: 0.4, depth: 0.25 },
      { x: -0.8, y: -0.3, z: 0.5, r: 0.3, depth: 0.2 },
      { x: 0.2, y: 0.9, z: -0.6, r: 0.25, depth: 0.15 },
      { x: -0.3, y: -0.8, z: -0.4, r: 0.35, depth: 0.22 },
      { x: 0.6, y: -0.5, z: 0.8, r: 0.2, depth: 0.12 },
      { x: -0.1, y: 0.3, z: -0.9, r: 0.25, depth: 0.2 },
      { x: 0.8, y: 0.1, z: -0.3, r: 0.18, depth: 0.14 }
    ];

    craterSeeds.forEach(c => {
      const pos = normalize(c);
      const dotProd = dot(v, pos);
      const angle = Math.acos(Math.min(1.0, Math.max(-1.0, dotProd)));

      if (angle < c.r) {
        const t = angle / c.r;
        const x = t * 2.2;
        const profile = Math.exp(-x * x) * (1.0 - x * x * 0.6);
        craterDeformation -= profile * c.depth;
      }
    });

    const finalRadius = radius * (1.1 + (ridges - 0.5) * 0.45 + (detail - 0.5) * 0.1 + craterDeformation);

    return {
      x: deformedPos.x * finalRadius,
      y: deformedPos.y * finalRadius,
      z: deformedPos.z * finalRadius
    };
  });

  return { vertices, faces };
}

export default function Asteroid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle resizing
    const resizeCheck = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCheck();
    window.addEventListener('resize', resizeCheck);

    // --- Scene Setup ---
    // Light coming from top-left-front
    const lightDir = normalize({ x: 0.5, y: -0.8, z: 0.5 });

    // Generate Geometry
    // 1 subdivision = 80 faces (Optimized for better performance)
    const asteroidGeo = generateIcosphere(1.1, 1);
    const originalVertices = [...asteroidGeo.vertices];
    const faces = asteroidGeo.faces;

    // Movement state
    // Start off screen
    type AsteroidData = {
      id: number;
      x: number;
      y: number;
      vx: number;
      vy: number;
      scale: number;
      angleX: number;
      angleY: number;
      rotSpeedX: number;
      rotSpeedY: number;
      time: number;
      curveAmplitude: number;
      curveFreq: number;
      shakeIntensity: number;
      isChaser?: boolean;
      isRocket?: boolean;
      targetId?: number;
      targetX?: number;
      targetY?: number;
      destroyed?: boolean;
      health?: number;
      maxHealth?: number;
      isBoss?: boolean;
    };

    let asteroids: AsteroidData[] = [
      {
        id: 0,
        x: canvas.width + 150,
        y: -150,
        vx: -2.8,
        vy: 1.8,
        scale: 100,
        angleX: 0,
        angleY: 0,
        rotSpeedX: 0.005,
        rotSpeedY: 0.008,
        time: 0,
        curveAmplitude: 60 + Math.random() * 100,
        curveFreq: 0.005 + Math.random() * 0.01,
        shakeIntensity: 0,
        health: 5,
        maxHealth: 5
      },
      {
        id: 1,
        x: canvas.width + 400,
        y: -300,
        vx: -2.2,
        vy: 1.6,
        scale: 85,
        angleX: Math.PI / 4,
        angleY: Math.PI / 4,
        rotSpeedX: 0.003,
        rotSpeedY: 0.004,
        time: 0,
        curveAmplitude: 40 + Math.random() * 80,
        curveFreq: 0.004 + Math.random() * 0.008,
        shakeIntensity: 0,
        health: 5,
        maxHealth: 5
      },
      {
        id: 2, // 3rd asteroid
        x: canvas.width + 600,
        y: -100,
        vx: -3.0,
        vy: 1.2,
        scale: 70,
        angleX: Math.random() * Math.PI,
        angleY: Math.random() * Math.PI,
        rotSpeedX: 0.006,
        rotSpeedY: 0.002,
        time: 0,
        curveAmplitude: 30 + Math.random() * 60,
        curveFreq: 0.006 + Math.random() * 0.012,
        shakeIntensity: 0,
        health: 5,
        maxHealth: 5
      }
    ];

    let nextAsteroidId = 3;
    let globalShake = 0;
    let respawnTimers: { count: number, timer: number } = { count: 0, timer: 0 };
    let bossWarning = { active: false, intensity: 0, duration: 0 };
    let killCount = 0;
    let nextBossKillThreshold = 10;
    let gameOver = { active: false, reason: '' };
    
    // Function to update kill counter in the DOM
    const updateKillCounter = () => {
      const killCounterElement = document.getElementById('kill-counter');
      if (killCounterElement) {
        killCounterElement.textContent = killCount.toString();
      }
      
      // Dispatch custom event for kill count update
      window.dispatchEvent(new CustomEvent('asteroid-killed', { 
        detail: { killCount } 
      }));
    };
    
    // Function to show game over overlay
    const showGameOver = () => {
      const gameOverOverlay = document.getElementById('game-over-overlay');
      const finalScoreElement = document.getElementById('final-score');
      const gameOverReasonElement = document.getElementById('game-over-reason');
      
      if (gameOverOverlay && finalScoreElement && gameOverReasonElement) {
        finalScoreElement.textContent = killCount.toString();
        gameOverReasonElement.textContent = gameOver.reason;
        gameOverOverlay.style.display = 'flex';
      }
    };
    
    // Function to hide game over overlay
    const hideGameOver = () => {
      const gameOverOverlay = document.getElementById('game-over-overlay');
      if (gameOverOverlay) {
        gameOverOverlay.style.display = 'none';
      }
    };
    
    // Function to show boss warning overlay
    const showBossWarning = () => {
      const warningOverlay = document.getElementById('boss-warning-overlay');
      if (warningOverlay) {
        warningOverlay.style.display = 'flex';
      }
    };
    
    // Function to hide boss warning overlay
    const hideBossWarning = () => {
      const warningOverlay = document.getElementById('boss-warning-overlay');
      if (warningOverlay) {
        warningOverlay.style.display = 'none';
      }
    };
    
    // Function to spawn boss asteroid
    const spawnBossAsteroid = () => {
      bossWarning.active = true;
      bossWarning.intensity = 1;
      bossWarning.duration = 120; // 2 seconds warning
      showBossWarning();
      
      setTimeout(() => {
        hideBossWarning();
        asteroids.push({
          id: nextAsteroidId++,
          x: Math.random() * canvas.width,
          y: -400,
          vx: (Math.random() - 0.5) * 2,
          vy: 0.8 + Math.random() * 0.8,
          scale: 150,
          angleX: Math.random() * Math.PI,
          angleY: Math.random() * Math.PI,
          rotSpeedX: 0.002,
          rotSpeedY: 0.003,
          time: 0,
          curveAmplitude: 80 + Math.random() * 100,
          curveFreq: 0.003 + Math.random() * 0.006,
          shakeIntensity: 0,
          health: 20,
          maxHealth: 20,
          isBoss: true
        });
      }, 2000);
    };

    // Trail system
    type Particle = { x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, type: 'fire' | 'smoke' | 'spark' };
    const trail: Particle[] = [];

    // Starfield (reduced for performance)
    const stars = Array.from({ length: 100 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5,
      alpha: Math.random()
    }));



    const mouseRef = { x: 0, y: 0 };
    const lastAutoFireTime = { current: 0 };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.x = e.clientX - rect.left;
      mouseRef.y = e.clientY - rect.top;
    };
    window.addEventListener('mousemove', handleMouseMove);
    
    // Handle click to restart game
    const handleClick = () => {
      if (gameOver.active) {
        // Reset game state
        gameOver.active = false;
        gameOver.reason = '';
        killCount = 0;
        nextBossKillThreshold = 20;
        updateKillCounter();
        hideGameOver();
        
        // Clear all asteroids and respawn initial ones
        asteroids = [
          {
            id: nextAsteroidId++,
            x: canvas.width + 150,
            y: -150,
            vx: -2.8,
            vy: 1.8,
            scale: 100,
            angleX: 0,
            angleY: 0,
            rotSpeedX: 0.005,
            rotSpeedY: 0.008,
            time: 0,
            curveAmplitude: 60 + Math.random() * 100,
            curveFreq: 0.005 + Math.random() * 0.01,
            shakeIntensity: 0,
            health: 5,
            maxHealth: 5
          },
          {
            id: nextAsteroidId++,
            x: canvas.width + 400,
            y: -300,
            vx: -2.2,
            vy: 1.6,
            scale: 85,
            angleX: Math.PI / 4,
            angleY: Math.PI / 4,
            rotSpeedX: 0.003,
            rotSpeedY: 0.004,
            time: 0,
            curveAmplitude: 40 + Math.random() * 80,
            curveFreq: 0.004 + Math.random() * 0.008,
            shakeIntensity: 0,
            health: 5,
            maxHealth: 5
          },
          {
            id: nextAsteroidId++,
            x: canvas.width + 600,
            y: -100,
            vx: -3.0,
            vy: 1.2,
            scale: 70,
            angleX: Math.random() * Math.PI,
            angleY: Math.random() * Math.PI,
            rotSpeedX: 0.006,
            rotSpeedY: 0.002,
            time: 0,
            curveAmplitude: 30 + Math.random() * 60,
            curveFreq: 0.006 + Math.random() * 0.012,
            shakeIntensity: 0,
            health: 5,
            maxHealth: 5
          }
        ];
        
        // Clear trail
        trail.length = 0;
        
        // Restart render loop
        animationFrameId = requestAnimationFrame(render);
      }
    };
    canvas.addEventListener('click', handleClick);

    // Function to spawn a projectile at a specific target
    const spawnLaserAt = (target: AsteroidData) => {
      const targetCurve = Math.sin(target.time * target.curveFreq) * target.curveAmplitude;
      const tx = target.x + targetCurve;
      const ty = target.y + (targetCurve * 0.3);

      // Calculate swivel offset for the gun
      // mouseRef.x ranges from 0 to canvas.width
      // Center is canvas.width / 2
      const mouseRelativeX = (mouseRef.x - canvas.width / 2) / (canvas.width / 2); // -1 to 1
      const gunOffset = mouseRelativeX * 80 * 0.9; // Match the 0.9 scaling in page.tsx

      const centerX = canvas.width / 2 + gunOffset;
      const fireY = canvas.height - 160; // Center of the rail muzzle
      
      // Distance between the two barrels (left and right rails)
      const barrelSpacing = 54; // Half of the distance between rails (108px / 2)
      
      // Left barrel position
      const leftBarrelX = centerX - barrelSpacing;
      // Right barrel position
      const rightBarrelX = centerX + barrelSpacing;

      // Spawn bullet from LEFT barrel
      asteroids.push({
        id: nextAsteroidId++,
        x: leftBarrelX,
        y: fireY,
        vx: 0,
        vy: 0,
        scale: 12,
        angleX: 0,
        angleY: 0,
        rotSpeedX: 0.4,
        rotSpeedY: 0.4,
        time: 0,
        curveAmplitude: 0,
        curveFreq: 0,
        shakeIntensity: 6,
        isRocket: true,
        targetId: target.id,
        targetX: tx,
        targetY: ty
      });
      
      // Spawn bullet from RIGHT barrel
      asteroids.push({
        id: nextAsteroidId++,
        x: rightBarrelX,
        y: fireY,
        vx: 0,
        vy: 0,
        scale: 12,
        angleX: 0,
        angleY: 0,
        rotSpeedX: 0.4,
        rotSpeedY: 0.4,
        time: 0,
        curveAmplitude: 0,
        curveFreq: 0,
        shakeIntensity: 6,
        isRocket: true,
        targetId: target.id,
        targetX: tx,
        targetY: ty
      });

      // Muzzle flash for LEFT barrel (reduced particles)
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
        const speed = Math.random() * 6 + 3;
        trail.push({
          x: leftBarrelX,
          y: fireY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.5,
          size: Math.random() * 5 + 2,
          color: '0, 150, 255',
          type: 'spark'
        });
      }
      
      // Muzzle flash for RIGHT barrel (reduced particles)
      for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.5;
        const speed = Math.random() * 6 + 3;
        trail.push({
          x: rightBarrelX,
          y: fireY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.5,
          size: Math.random() * 5 + 2,
          color: '0, 150, 255',
          type: 'spark'
        });
      }
    };

    // Rocket spawn event handler (Blast All)
    const handleSpawnRocket = () => {
      const targets = asteroids.filter(a => !a.isChaser && !a.isRocket && !a.destroyed);
      if (targets.length === 0) return;

      targets.forEach((target) => {
        spawnLaserAt(target);
      });
    };


    window.addEventListener('spawn-rocket', handleSpawnRocket as EventListener);

    // --- Rendering Loop ---
    let animationFrameId: number;

    const render = () => {
      // 0. Update global shake
      if (globalShake > 0) globalShake *= 0.9;
      if (globalShake < 0.1) globalShake = 0;
      const gsX = (Math.random() - 0.5) * globalShake;
      const gsY = (Math.random() - 0.5) * globalShake;
      
      // Update boss warning
      if (bossWarning.active) {
        bossWarning.duration--;
        if (bossWarning.duration <= 0) {
          bossWarning.active = false;
          bossWarning.intensity = 0;
        } else {
          // Pulsing effect
          bossWarning.intensity = 0.3 + Math.abs(Math.sin(bossWarning.duration * 0.15)) * 0.7;
        }
      }

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(gsX, gsY);

      // Draw Stars
      stars.forEach(s => {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha * 0.8 + Math.random() * 0.2})`;
        ctx.fill();
      });

      asteroids = asteroids.filter(ast => !ast.destroyed);

      // Ensure at least three main asteroids exist with random delay
      const mainAsteroids = asteroids.filter(ast => !ast.isChaser && !ast.isRocket);
      if (mainAsteroids.length < 3) {
        if (respawnTimers.timer <= 0) {
          respawnTimers.timer = 30 + Math.random() * 120; // 0.5s to 2.5s delay
        } else {
          respawnTimers.timer--;
          if (respawnTimers.timer <= 0) {
            // Randomized spawn logic (Left/Right/Top)
            const side = Math.random();
            let startX, startY, vx, vy;

            if (side < 0.45) {
              // Right side spawn (drifting left)
              startX = canvas.width + 100 + Math.random() * 300;
              startY = Math.random() * canvas.height * 0.7 - 100;
              vx = -1.5 - Math.random() * 2.0;
              vy = 0.5 + Math.random() * 1.5;
            } else if (side < 0.9) {
              // Left side spawn (drifting right)
              startX = -200 - Math.random() * 300;
              startY = Math.random() * canvas.height * 0.7 - 100;
              vx = 1.5 + Math.random() * 2.0;
              vy = 0.5 + Math.random() * 1.5;
            } else {
              // Top spawn
              startX = Math.random() * canvas.width;
              startY = -200;
              vx = (Math.random() - 0.5) * 2;
              vy = 1.0 + Math.random() * 2.0;
            }

            asteroids.push({
              id: nextAsteroidId++,
              x: startX,
              y: startY,
              vx: vx,
              vy: vy,
              scale: 60 + Math.random() * 60,
              angleX: Math.random() * Math.PI,
              angleY: Math.random() * Math.PI,
              rotSpeedX: (Math.random() - 0.5) * 0.015,
              rotSpeedY: (Math.random() - 0.5) * 0.015,
              time: 0,
              curveAmplitude: 40 + Math.random() * 120,
              curveFreq: 0.004 + Math.random() * 0.012,
              shakeIntensity: 0,
              health: 5,
              maxHealth: 5
            });
          }
        }
      }
      
      asteroids.forEach(ast => {
        // 1. Advance time and calculate curve
        ast.time += 1;
        const curve = (ast.isChaser || ast.isRocket) ? 0 : Math.sin(ast.time * ast.curveFreq) * ast.curveAmplitude;

        // 2. Atmospheric Turbulence (Shake)
        const progress = 1.0 - (ast.x / canvas.width);
        ast.shakeIntensity = (ast.isChaser || ast.isRocket) ? 5 : Math.min(5, progress * 8);
        const shakeX = (Math.random() - 0.5) * ast.shakeIntensity;
        const shakeY = (Math.random() - 0.5) * ast.shakeIntensity;

        let visualX = ast.x + curve + shakeX;
        let visualY = ast.y + (curve * 0.3) + shakeY;

        // --- Auto-Aim Logic ---
        if (!ast.isChaser && !ast.isRocket && !ast.destroyed) {
          const dxM = mouseRef.x - visualX;
          const dyM = mouseRef.y - visualY;
          const distM = Math.sqrt(dxM * dxM + dyM * dyM);

          // If mouse is over asteroid (within its scale radius)
          if (distM < ast.scale * 1.5) {
            const now = Date.now();
            if (now - lastAutoFireTime.current > 400) { // 400ms cooldown for auto-fire
              lastAutoFireTime.current = now;
              // Spawn laser from bottom-center
              spawnLaserAt(ast);
            }
          }
        }

        // Reset logic for main asteroid (if it somehow escapes)
        if (!ast.isChaser && !ast.isRocket &&
          (ast.x < -600 || ast.x > canvas.width + 600 || ast.y > canvas.height + 400 || ast.y < -600)) {
          
          // Check if it's a boss asteroid hitting the bottom
          if (ast.isBoss && ast.y > canvas.height - 50 && !ast.destroyed) {
            gameOver.active = true;
            gameOver.reason = 'Boss asteroid reached the ground!';
            showGameOver();
            return; // Stop processing
          }
          
          ast.destroyed = true;
        }

        // Chaser/Rocket logic
        if ((ast.isChaser || ast.isRocket) && (ast.targetId !== undefined || (ast.targetX !== undefined && ast.targetY !== undefined))) {
          const target = asteroids.find(a => a.id === ast.targetId);

          let tx = ast.targetX || 0;
          let ty = ast.targetY || 0;

          if (target && !target.destroyed) {
            const targetCurve = Math.sin(target.time * target.curveFreq) * target.curveAmplitude;
            tx = target.x + targetCurve;
            ty = target.y + (targetCurve * 0.3);
            // Update last known position
            ast.targetX = tx;
            ast.targetY = ty;
          }

          const dx = tx - ast.x;
          const dy = ty - ast.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < (target ? target.scale * 0.5 : 20)) {
            // Collision!
            if (target && !target.destroyed) {
              // Check if target has health (boss asteroid)
              if (target.health && target.health > 1) {
                // Reduce health instead of destroying
                target.health -= 1;
                globalShake = 30;
                
                // Visual feedback - smaller explosion for damage
                const damageExplosionCount = 8;
                for (let i = 0; i < damageExplosionCount; i++) {
                  const speed = Math.random() * 8 + 2;
                  const angle = Math.random() * Math.PI * 2;
                  trail.push({
                    x: visualX,
                    y: visualY,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life: 0.5 + Math.random() * 0.2,
                    size: Math.random() * 5 + 2,
                    color: '255, 150, 0',
                    type: 'spark'
                  });
                }
              } else {
                // Destroy the target
                target.destroyed = true;
                globalShake = ast.isRocket ? 60 : 40;
                
                // Increment kill counter (only for projectiles hitting regular asteroids, not other projectiles)
                if (!target.isChaser && !target.isRocket) {
                  killCount++;
                  updateKillCounter();
                  
                  // Check if we should spawn a boss
                  if (killCount >= nextBossKillThreshold) {
                    nextBossKillThreshold += 10; // Next boss at +20 kills
                    spawnBossAsteroid();
                  }
                }
                
                // Primary Explosion
                const pCount = ast.isRocket ? 20 : 12;
                for (let i = 0; i < pCount; i++) {
                  const speed = Math.random() * (ast.isRocket ? 15 : 10) + 2;
                  const angle = Math.random() * Math.PI * 2;
                  trail.push({
                    x: visualX,
                    y: visualY,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life: 0.7 + Math.random() * 0.3,
                    size: Math.random() * (ast.isRocket ? 8 : 6) + 2,
                    color: i % 2 === 0 ? '0, 100, 255' : '255, 255, 255',
                    type: 'spark'
                  });
                }
              }
            }
            ast.destroyed = true;

            // Chain Reaction (Only if target was actively hit)
            if (ast.isRocket && target) {
              const splashRadius = 250;
              let delay = 100;

              asteroids.forEach(other => {
                if (other.id !== target.id && !other.isChaser && !other.isRocket && !other.destroyed) {
                  const dxS = other.x - tx;
                  const dyS = other.y - ty;
                  const distS = Math.sqrt(dxS * dxS + dyS * dyS);

                  if (distS < splashRadius) {
                    setTimeout(() => {
                      if (other.destroyed) return;
                      other.destroyed = true;
                      globalShake = 20;
                      const secondaryPCount = 6;
                      for (let j = 0; j < secondaryPCount; j++) {
                        const speed = Math.random() * 8 + 3;
                        const angle = Math.random() * Math.PI * 2;
                        trail.push({
                          x: other.x,
                          y: other.y,
                          vx: Math.cos(angle) * speed,
                          vy: Math.sin(angle) * speed,
                          life: 0.6 + Math.random() * 0.2,
                          size: Math.random() * 5 + 2,
                          color: j % 2 === 0 ? '0, 150, 255' : '255, 255, 255',
                          type: 'spark'
                        });
                      }
                    }, delay);
                    delay += 120;
                  }
                }
              });
            }
          } else {
            const speed = ast.isRocket ? 22 : 12;
            ast.vx = (dx / dist) * speed;
            ast.vy = (dy / dist) * speed;
          }
        }

        // --- Render this Entity (Aggressively optimized) ---
        const trailEmitX = visualX;
        const trailEmitY = visualY;
        const isPlunging = Math.abs(ast.vy) > 1.5;
        const particleCount = ast.isRocket ? 4 : (ast.isChaser ? 3 : (isPlunging ? 2 : 1));

        for (let i = 0; i < particleCount; i++) {
          const angle = Math.atan2(ast.vy, ast.vx) + (Math.random() - 0.5) * 0.4;
          const speed = Math.random() * (ast.isRocket ? 6 : 3) + 1;

          const rand = Math.random();
          let pType: 'fire' | 'smoke' | 'spark' = 'fire';
          let color = ast.isRocket ? '255, 80, 0' : (ast.isChaser ? '0, 150, 255' : '255, 100, 0');
          let size = Math.random() * (ast.isRocket ? 12 : 8) + 2;
          let life = 0.8;

          if (rand > 0.8) {
            pType = 'smoke';
            color = '80, 80, 80';
            size = Math.random() * 25 + 10;
          } else if (rand > 0.6 && (isPlunging || ast.isChaser || ast.isRocket)) {
            pType = 'spark';
            color = ast.isRocket ? '255, 200, 100' : (ast.isChaser ? '200, 240, 255' : '255, 255, 200');
            size = Math.random() * 3 + 1;
            life = 0.6;
          } else if (rand > 0.4 && !ast.isChaser && !ast.isRocket) {
            color = '255, 200, 50';
          } else if (ast.isRocket) {
            color = '0, 200, 255';
          }

          trail.push({
            x: trailEmitX + (Math.random() - 0.5) * ast.scale * 0.3,
            y: trailEmitY + (Math.random() - 0.5) * ast.scale * 0.3,
            vx: -Math.cos(angle) * speed + (Math.random() - 0.5) * 2,
            vy: -Math.sin(angle) * speed + (Math.random() - 0.5) * 2,
            life,
            size,
            color,
            type: pType
          });
        }

        // 3D Rotation Matrix Calculation
        ast.angleX += ast.rotSpeedX;
        ast.angleY += ast.rotSpeedY;

        const cx = Math.cos(ast.angleX);
        const sx = Math.sin(ast.angleX);
        const cy = Math.cos(ast.angleY);
        const sy = Math.sin(ast.angleY);

        // Transform Vertices
        const transformedVerts = originalVertices.map(v => {
          let x = v.x * cy - v.z * sy;
          let z = v.x * sy + v.z * cy;
          let y = v.y;
          let y2 = y * cx - z * sx;
          let z2 = y * sx + z * cx;
          return { x: x, y: y2, z: z2 };
        });

        // Calculate Faces
        type RenderFace = {
          p1: Vector3, p2: Vector3, p3: Vector3,
          z: number,
          diffuse: number,
          specular: number,
          rim: number
        };
        const renderLayer: RenderFace[] = [];

        for (const f of faces) {
          const v1 = transformedVerts[f[0]];
          const v2 = transformedVerts[f[1]];
          const v3 = transformedVerts[f[2]];
          const e1 = sub(v2, v1);
          const e2 = sub(v3, v1);
          const normal = normalize(cross(e1, e2));
          if (normal.z < 0) continue;

          const diffuse = Math.max(0, dot(normal, lightDir));
          const viewDir: Vector3 = { x: 0, y: 0, z: 1 };
          const halfDir = normalize(add(lightDir, viewDir));
          const specular = Math.pow(Math.max(0, dot(normal, halfDir)), 16);
          const rim = Math.pow(1.0 - Math.max(0, normal.z), 3);
          const zCentroid = (v1.z + v2.z + v3.z) / 3;

          renderLayer.push({
            p1: v1, p2: v2, p3: v3,
            z: zCentroid,
            diffuse,
            specular,
            rim
          });
        }

        renderLayer.sort((a, b) => a.z - b.z);

        const currentScale = ast.scale;
        const currentPosX = visualX;
        const currentPosY = visualY;

        ctx.lineJoin = 'round';

        if (ast.isRocket) {
          // Draw as a laser beam
          const laserLength = 40;
          const laserWidth = 6;
          const angle = Math.atan2(ast.vy, ast.vx);

          ctx.save();
          ctx.translate(visualX, visualY);
          ctx.rotate(angle);

          // Glow effect
          ctx.shadowBlur = 15;
          ctx.shadowColor = 'rgba(0, 150, 255, 0.8)';

          // Outer beam
          ctx.beginPath();
          ctx.moveTo(-laserLength / 2, 0);
          ctx.lineTo(laserLength / 2, 0);
          ctx.strokeStyle = 'rgba(0, 150, 255, 0.6)';
          ctx.lineWidth = laserWidth;
          ctx.lineCap = 'round';
          ctx.stroke();

          // Inner core
          ctx.beginPath();
          ctx.moveTo(-laserLength / 2 + 5, 0);
          ctx.lineTo(laserLength / 2 - 5, 0);
          ctx.strokeStyle = 'white';
          ctx.lineWidth = laserWidth / 3;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.restore();
        } else {
          renderLayer.forEach(f => {
            const p1x = f.p1.x * currentScale + currentPosX;
            const p1y = f.p1.y * currentScale + currentPosY;
            const p2x = f.p2.x * currentScale + currentPosX;
            const p2y = f.p2.y * currentScale + currentPosY;
            const p3x = f.p3.x * currentScale + currentPosX;
            const p3y = f.p3.y * currentScale + currentPosY;

            ctx.beginPath();
            ctx.moveTo(p1x, p1y);
            ctx.lineTo(p2x, p2y);
            ctx.lineTo(p3x, p3y);
            ctx.closePath();

            const ambient = 0.1;
            const totalLight = ambient + f.diffuse * 0.7;
            // Rocket is red-ish, Chaser is blue-ish, Boss is dark red
            let baseR = ast.isRocket ? 255 : (ast.isChaser ? 60 : (ast.isBoss ? 150 : 100));
            let baseG = ast.isRocket ? 50 : (ast.isChaser ? 120 : (ast.isBoss ? 50 : 95));
            let baseB = ast.isRocket ? 30 : (ast.isChaser ? 200 : (ast.isBoss ? 50 : 90));

            let r = Math.floor(baseR * totalLight + f.specular * 80 + f.rim * 50);
            let g = Math.floor(baseG * totalLight + f.specular * 70 + f.rim * 60);
            let b = Math.floor(baseB * totalLight + f.specular * 60 + f.rim * 80);

            r = Math.min(255, r);
            g = Math.min(255, g);
            b = Math.min(255, b);

            const faceColor = `rgb(${r},${g},${b})`;
            ctx.fillStyle = faceColor;
            ctx.strokeStyle = faceColor;
            ctx.lineWidth = 1;
            ctx.fill();
            ctx.stroke();
          });
        }

        // Move entity
        ast.x += ast.vx;
        ast.y += ast.vy;
      });

      // Update and draw trail (Aggressive Capping for performance)
      if (trail.length > 100) trail.splice(0, trail.length - 100);

      ctx.save();
      trail.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= p.type === 'smoke' ? 0.012 : (p.type === 'spark' ? 0.05 : 0.03);

        if (p.type === 'smoke') p.size += 0.25;
        else if (p.type === 'fire') p.size *= 0.96;

        if (p.life <= 0) {
          trail.splice(i, 1);
          return;
        }

        if (p.type !== 'smoke') {
          ctx.globalCompositeOperation = 'lighter';
        } else {
          ctx.globalCompositeOperation = 'source-over';
        }

        // Optimization: Use flat fill for sparks and small particles instead of gradients
        if (p.type === 'spark' || p.size < 4) {
          ctx.fillStyle = `rgba(${p.color}, ${p.life * (p.type === 'smoke' ? 0.2 : 0.6)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          grad.addColorStop(0, `rgba(${p.color}, ${p.life * (p.type === 'smoke' ? 0.2 : 0.6)})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();

      ctx.restore(); // Restore from global shake
      
      // Draw game over screen - just stop rendering
      if (gameOver.active) {
        // Stop rendering loop when game over
        return;
      }
      
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCheck);
      window.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('click', handleClick);

      window.removeEventListener('spawn-rocket', handleSpawnRocket as EventListener);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed top-0 left-0 w-full h-full pointer-events-none"
      style={{ zIndex: 10 }} // Ensure it's above background but maybe below UI? 10 is safe high
    />
  );
}
