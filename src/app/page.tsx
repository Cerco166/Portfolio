'use client';

import { useState, useEffect, useRef } from 'react';
import BeamCircle from './circularmenu';
import Image from 'next/image';
import Asteroid from './asteroid';


// Main Home Component
export default function Home() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);
  const [bullets, setBullets] = useState<Array<{ id: number, x: number, y: number, vx: number, vy: number, startTime: number }>>([]);
  const [explosions, setExplosions] = useState<Array<{ id: number, x: number, y: number }>>([]);
  const asteroidPosRef = useRef({ x: 0, y: 0, size: 110, visible: true });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [mousePos]);

  // Track asteroid position from canvas
  useEffect(() => {
    const trackAsteroid = setInterval(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        // Estimate asteroid position based on time and movement pattern
        // The asteroid moves diagonally from top-right to bottom-left
        const elapsed = Date.now() / 1000;
        const cycleTime = 10; // seconds for full cycle
        const progress = (elapsed % cycleTime) / cycleTime;

        asteroidPosRef.current.x = canvas.width + 200 - (canvas.width + 400) * progress;
        asteroidPosRef.current.y = -100 + (canvas.height + 300) * progress;
      }
    }, 50);

    return () => clearInterval(trackAsteroid);
  }, []);

  // Update bullets and check collisions
  useEffect(() => {
    const interval = setInterval(() => {
      setBullets(prev => {
        const toRemove: number[] = [];

        const updated = prev.map(bullet => {
          const newBullet = {
            ...bullet,
            x: bullet.x + bullet.vx,
            y: bullet.y + bullet.vy
          };

          // Check collision with asteroid
          if (asteroidPosRef.current.visible) {
            const dist = Math.sqrt(
              Math.pow(newBullet.x - asteroidPosRef.current.x, 2) +
              Math.pow(newBullet.y - asteroidPosRef.current.y, 2)
            );

            // If bullet hits asteroid (within size radius)
            if (dist < asteroidPosRef.current.size) {
              toRemove.push(bullet.id);
              asteroidPosRef.current.visible = false;

              // Create explosion
              setExplosions(exp => [...exp, {
                id: Date.now() + Math.random(),
                x: asteroidPosRef.current.x,
                y: asteroidPosRef.current.y
              }]);

              // Remove explosion after animation
              setTimeout(() => {
                setExplosions(exp => exp.filter(e => e.id !== (Date.now() + Math.random())));
              }, 1000);

              // Respawn asteroid after 3 seconds
              setTimeout(() => {
                asteroidPosRef.current.visible = true;
                asteroidPosRef.current.x = window.innerWidth + 200;
                asteroidPosRef.current.y = -100;
              }, 3000);
            }
          }

          return newBullet;
        }).filter(bullet => {
          // Remove bullets that are off screen, too old, or hit something
          const age = Date.now() - bullet.startTime;
          const offScreen = bullet.x < -50 || bullet.x > window.innerWidth + 50 ||
            bullet.y < -50 || bullet.y > window.innerHeight + 50;
          const shouldRemove = toRemove.includes(bullet.id);

          return !offScreen && age < 5000 && !shouldRemove;
        });

        return updated;
      });
    }, 1000 / 60); // 60 FPS

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-black font-sans overflow-hidden">
      <div className="absolute inset-0 bg-black"></div>

      {/* Canvas-based Realistic Asteroid */}
      <Asteroid />
      
      {/* Boss Warning Overlay */}
      <div 
        id="boss-warning-overlay" 
        className="fixed inset-0 z-[90] hidden items-center justify-center pointer-events-none"
      >
        {/* Red screen edges */}
        <div className="absolute inset-0">
          <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-red-600/60 to-transparent animate-pulse"></div>
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-red-600/60 to-transparent animate-pulse"></div>
          <div className="absolute top-0 bottom-0 left-0 w-16 bg-gradient-to-r from-red-600/60 to-transparent animate-pulse"></div>
          <div className="absolute top-0 bottom-0 right-0 w-16 bg-gradient-to-l from-red-600/60 to-transparent animate-pulse"></div>
        </div>
        
        {/* Warning text */}
        <h1 
          className="text-6xl font-bold text-red-600 animate-pulse z-10"
          style={{ 
            textShadow: '0 0 40px rgba(255, 0, 0, 1), 0 0 80px rgba(255, 0, 0, 0.8), 0 4px 8px rgba(0, 0, 0, 0.8)',
            WebkitTextStroke: '2px black'
          }}
        >
          ⚠ DANGER: LARGE ASTEROID INCOMING ⚠
        </h1>
      </div>
      
      {/* Game Over Overlay */}
      <div 
        id="game-over-overlay" 
        className="fixed inset-0 z-[100] hidden items-center justify-center"
        style={{ 
          backdropFilter: 'blur(20px)', 
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          cursor: 'default',
          paddingBottom: '200px'
        }}
      >
        <div className="flex flex-col items-center gap-8 p-12 rounded-3xl bg-zinc-900/95 border-4 border-red-600 shadow-2xl max-w-2xl mx-4" style={{ cursor: 'default' }}>
          {/* Game Over Title */}
          <h1 
            className="text-7xl font-bold text-red-600 animate-pulse"
            style={{ textShadow: '0 0 40px rgba(255, 0, 0, 0.8), 0 0 80px rgba(255, 0, 0, 0.5)' }}
          >
            GAME OVER
          </h1>
          
          {/* Reason */}
          <p 
            id="game-over-reason" 
            className="text-2xl text-white font-semibold"
            style={{ textShadow: '0 0 20px rgba(255, 255, 255, 0.5)' }}
          >
            Boss asteroid reached the ground!
          </p>
          
          {/* Final Score */}
          <div className="flex flex-col items-center gap-2">
            <p className="text-xl text-gray-400">Final Score</p>
            <div className="flex items-center gap-3">
              <span className="text-5xl font-bold text-yellow-400" id="final-score">0</span>
              <span className="text-3xl text-gray-400">Kills</span>
            </div>
          </div>
          
          {/* Retry Button */}
          <button
            onClick={() => {
              const canvas = document.querySelector('canvas');
              if (canvas) {
                canvas.click();
              }
            }}
            className="mt-4 px-12 py-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-2xl font-bold transition-all duration-300 hover:scale-110 shadow-lg hover:shadow-red-600/50"
            style={{ textShadow: '0 2px 4px rgba(0, 0, 0, 0.5)', cursor: 'pointer' }}
          >
            RETRY
          </button>
        </div>
      </div>

      {/* Custom Crosshair Cursor */}
      <div
        className="fixed pointer-events-none z-[100]"
        style={{
          left: `${mousePos.x}px`,
          top: `${mousePos.y}px`,
          transform: 'translate(-50%, -50%)'
        }}
      >
        <svg width="50" height="50" viewBox="0 0 50 50">
          {/* Outer circle */}
          <circle cx="25" cy="25" r="18" fill="none" stroke="#ff0000" strokeWidth="2.5" opacity="0.9" />

          {/* Inner circle */}
          <circle cx="25" cy="25" r="12" fill="none" stroke="#ff0000" strokeWidth="1.5" opacity="0.7" />

          {/* Top line */}
          <line x1="25" y1="2" x2="25" y2="12" stroke="#ff0000" strokeWidth="2.5" />

          {/* Bottom line */}
          <line x1="25" y1="38" x2="25" y2="48" stroke="#ff0000" strokeWidth="2.5" />

          {/* Left line */}
          <line x1="2" y1="25" x2="12" y2="25" stroke="#ff0000" strokeWidth="2.5" />

          {/* Right line */}
          <line x1="38" y1="25" x2="48" y2="25" stroke="#ff0000" strokeWidth="2.5" />

          {/* Center dot */}
          <circle cx="25" cy="25" r="2.5" fill="#ff0000" />

          {/* Glow effect */}
          <circle cx="25" cy="25" r="18" fill="none" stroke="#ff0000" strokeWidth="1" opacity="0.3" filter="blur(2px)" />
        </svg>
      </div>

      {/* Bullets - Orange/Yellow Rockets */}
      {bullets.map(bullet => (
        <div
          key={bullet.id}
          className="fixed pointer-events-none z-40"
          style={{
            left: `${bullet.x}px`,
            top: `${bullet.y}px`,
            width: '10px',
            height: '25px',
            background: 'linear-gradient(to top, #ff4400, #ff8800, #ffff00)',
            boxShadow: '0 0 20px #ff8800, 0 0 40px #ff4400, 0 0 60px #ff2200',
            borderRadius: '50% 50% 40% 40%',
            transform: 'translate(-50%, -50%)',
            filter: 'brightness(1.2)'
          }}
        >
          {/* Rocket flame trail */}
          <div
            className="absolute top-full left-1/2 -translate-x-1/2"
            style={{
              width: '8px',
              height: '15px',
              background: 'linear-gradient(to bottom, rgba(255,200,0,0.8), rgba(255,100,0,0.4), transparent)',
              filter: 'blur(2px)',
              borderRadius: '50%'
            }}
          />
        </div>
      ))}

      {/* Explosions */}
      {explosions.map(explosion => (
        <div
          key={explosion.id}
          className="fixed pointer-events-none z-50"
          style={{
            left: `${explosion.x}px`,
            top: `${explosion.y}px`,
            transform: 'translate(-50%, -50%)'
          }}
        >
          <div className="relative w-40 h-40">
            {/* Explosion rings */}
            <div className="absolute inset-0 rounded-full bg-yellow-400 opacity-90 animate-[explode_0.5s_ease-out_forwards]"></div>
            <div className="absolute inset-0 rounded-full bg-orange-500 opacity-80 animate-[explode_0.6s_ease-out_forwards]" style={{ animationDelay: '0.05s' }}></div>
            <div className="absolute inset-0 rounded-full bg-red-600 opacity-70 animate-[explode_0.7s_ease-out_forwards]" style={{ animationDelay: '0.1s' }}></div>

            {/* Flash */}
            <div className="absolute inset-0 rounded-full bg-white opacity-100 animate-[flash_0.3s_ease-out_forwards]"></div>

            {/* Particles */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i / 12) * Math.PI * 2;
              const distance = 60;
              return (
                <div
                  key={i}
                  className="absolute w-3 h-3 bg-orange-400 rounded-full"
                  style={{
                    left: '50%',
                    top: '50%',
                    animation: `debris 0.8s ease-out forwards`,
                    '--tx': `${Math.cos(angle) * distance}px`,
                    '--ty': `${Math.sin(angle) * distance}px`
                  } as React.CSSProperties}
                />
              );
            })}
          </div>
        </div>
      ))}

      <main className="relative z-10 flex min-h-screen w-full max-w-7xl flex-col items-center justify-between py-16 px-6 sm:px-12 lg:px-16 opacity-0 animate-[fadeIn_0.8s_ease-out_forwards]">

        {/* Header - Fixed */}
        <div className="fixed top-0 left-0 right-0 z-50 w-full px-6 sm:px-12 lg:px-16 py-6 opacity-0 animate-[slideDown_0.6s_ease-out_forwards]">
          <div className="flex items-center justify-between backdrop-blur-md bg-zinc-900/80 border border-zinc-800/50 rounded-full px-6 py-4 max-w-7xl mx-auto shadow-lg">
            {/* Logo/Name - Left */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-gradient-to-r from-gray-400 to-white animate-pulse"></div>
                <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
                  CLARENCE
                </span>
              </div>
            </div>
            
            {/* Kill Counter Display */}
            <div className="flex items-center gap-4">
              <div className="px-6 py-2 rounded-full bg-zinc-800/80 border-2 border-red-500/50 backdrop-blur-sm">
                <div className="flex items-center gap-2">
                  <span className="text-red-400 font-bold text-lg">💀</span>
                  <span className="text-white font-bold text-xl" id="kill-counter">0</span>
                  <span className="text-gray-400 text-sm">KILLS</span>
                </div>
              </div>
            </div>

            {/* Navigation - Center */}
            <div className="hidden md:flex gap-8 text-sm font-medium">
              <a
                href="#about"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('about')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-zinc-400 hover:text-white transition-all duration-300 hover:translate-y-[-2px] relative group"
              >
                About
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-zinc-500 to-white transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#work"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('work')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-zinc-400 hover:text-white transition-all duration-300 hover:translate-y-[-2px] relative group"
              >
                Work
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-zinc-500 to-white transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#skills"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('skills')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-zinc-400 hover:text-white transition-all duration-300 hover:translate-y-[-2px] relative group"
              >
                Skills
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-zinc-500 to-white transition-all duration-300 group-hover:w-full"></span>
              </a>
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="text-zinc-400 hover:text-white transition-all duration-300 hover:translate-y-[-2px] relative group"
              >
                Contact
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-zinc-500 to-white transition-all duration-300 group-hover:w-full"></span>
              </a>
            </div>

            {/* Hire Me Button - Right */}
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="hidden md:block px-5 py-2 rounded-full bg-gradient-to-r from-zinc-700 to-zinc-800 text-white text-sm font-medium hover:from-zinc-600 hover:to-zinc-700 transition-all duration-300 hover:scale-105 border border-zinc-600"
            >
              Hire Me
            </a>
          </div>
        </div>

        {/* Hero Section */}
        <div id="about" className="flex flex-col items-center gap-8 text-center max-w-5xl opacity-0 animate-[slideUp_0.8s_ease-out_0.2s_forwards] mt-16 scroll-mt-32">

          {/* Profile Picture and Name Section */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center gap-8 w-full">

            {/* Profile Picture Section - Left */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative group opacity-0 animate-[fadeIn_0.8s_ease-out_0.4s_forwards] flex-shrink-0">
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-gray-400 via-zinc-500 to-gray-400 opacity-20 group-hover:opacity-40 blur-2xl transition-all duration-700 animate-[spin_8s_linear_infinite]"></div>
                <div className="absolute -inset-2 rounded-full bg-gradient-to-r from-zinc-600 via-gray-400 to-zinc-600 opacity-30 animate-[spin_6s_linear_infinite]"></div>
                <div className="relative w-48 h-48 sm:w-56 sm:h-56 rounded-full overflow-hidden border-[3px] border-zinc-700 group-hover:border-gray-400 transition-all duration-700 group-hover:scale-105 group-hover:shadow-2xl group-hover:shadow-gray-500/30 bg-gradient-to-br from-zinc-800 to-zinc-900">
                  <Image
                    src="/picture.jpg"
                    alt="Clarence Circo"
                    fill
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                </div>
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-gray-500/20 to-zinc-500/20 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] opacity-30"></div>
              </div>

              {/* Software Developer - Below Profile */}
              <p className="text-sm sm:text-base font-medium text-gray-400 tracking-wider opacity-0 animate-[fadeIn_0.6s_ease-out_1s_forwards]">
                Software Developer
              </p>
            </div>

            {/* Name Section - Right */}
            <div className="flex flex-col gap-4 text-center sm:text-left justify-center">
              {/* Hello I Am */}
              <p className="text-sm sm:text-base font-medium text-gray-400 tracking-wider uppercase opacity-0 animate-[fadeIn_0.6s_ease-out_0.6s_forwards]">
                Hello, I am
              </p>

              {/* Name */}
              <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-bold leading-none tracking-tight">
                <span className="inline-block opacity-0 animate-[fadeIn_0.6s_ease-out_0.7s_forwards] bg-gradient-to-r from-white via-gray-300 to-white bg-clip-text text-transparent">
                  Clarence
                </span>
                <br />
                <span className="inline-block opacity-0 animate-[fadeIn_0.6s_ease-out_0.9s_forwards] bg-gradient-to-r from-gray-400 via-zinc-300 to-gray-400 bg-clip-text text-transparent">
                  Circo
                </span>
              </h1>
            </div>
          </div>

          {/* Divider Line */}
          <div className="relative h-1 w-full max-w-md opacity-0 animate-[fadeIn_0.8s_ease-out_1.1s_forwards]">
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gray-500 to-transparent h-px"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent h-px animate-[slideInOut_3s_ease-in-out_infinite]"></div>
          </div>

          {/* Tagline */}
          <div className="space-y-4 max-w-3xl opacity-0 animate-[fadeIn_0.8s_ease-out_1s_forwards]">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold text-gray-300">
              IT Student | Aspiring Full-Stack Developer
            </h2>
            <p className="text-base sm:text-lg leading-relaxed text-gray-400 max-w-2xl mx-auto">
              Currently undergoing On-the-Job Training, eager to learn and develop skills in web development,
              software engineering, and modern technologies. Passionate about creating innovative solutions
              and building meaningful projects.
            </p>
          </div>

          {/* Tech Stack */}
          <div className="flex flex-wrap justify-center gap-3 max-w-3xl opacity-0 animate-[fadeIn_0.8s_ease-out_1.2s_forwards]">
            {[
              { name: 'React' },
              { name: 'Next.js' },
              { name: 'TypeScript' },
              { name: 'Node.js' },
              { name: 'Python' },
            ].map((tech) => (
              <span
                key={tech.name}
                className="px-5 py-2.5 rounded-full bg-zinc-800/50 border border-zinc-700/50 text-gray-300 text-sm font-medium backdrop-blur-sm hover:border-gray-500 hover:bg-zinc-700/50 hover:scale-110 hover:text-white transition-all duration-300 cursor-default shadow-lg"
              >
                {tech.name}
              </span>
            ))}
          </div>

          {/* Stats */}
          <div id="work" className="grid grid-cols-3 gap-6 sm:gap-12 mt-8 w-full max-w-3xl opacity-0 animate-[fadeIn_0.8s_ease-out_1.4s_forwards] scroll-mt-32">
            {[
              { value: 'OJT', label: 'Student Trainee' },
              { value: '10+', label: 'Projects Completed' },
              { value: '5+', label: 'Technologies Learned' },
            ].map((stat) => (
              <div key={stat.label} className="group cursor-default relative">
                <div className="absolute inset-0 bg-gradient-to-r from-gray-500/10 to-zinc-500/10 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative p-6 rounded-2xl bg-zinc-900/30 border border-zinc-800/50 backdrop-blur-sm group-hover:border-gray-600 transition-all duration-300">
                  <div className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent mb-2 group-hover:scale-110 transition-transform duration-300">{stat.value}</div>
                  <div className="text-sm text-gray-500 group-hover:text-gray-300 transition-colors duration-300 font-medium">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Expertise Cards */}
          <div id="skills" className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-12 opacity-0 animate-[fadeIn_0.8s_ease-out_1.6s_forwards] scroll-mt-32">
            {[
              {
                emoji: '🚀',
                title: 'Web Development',
                desc: 'Learning to build modern web applications using React, Next.js, and other JavaScript frameworks. Developing skills in frontend and backend technologies.',
              },
              {
                emoji: '💻',
                title: 'Software Engineering',
                desc: 'Gaining hands-on experience in software development practices, version control with Git, and collaborative coding through real-world projects.',
              },
              {
                emoji: '🎯',
                title: 'Problem Solving',
                desc: 'Developing analytical and critical thinking skills to solve technical challenges. Learning best practices in code optimization and debugging.',
              },
            ].map((card) => (
              <div key={card.title} className="group relative p-8 rounded-3xl bg-gradient-to-br from-zinc-900/50 to-zinc-900/30 border border-zinc-800/50 backdrop-blur-sm hover:border-gray-600 transition-all duration-500 hover:-translate-y-3 hover:shadow-2xl hover:shadow-gray-500/20 cursor-pointer overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-gray-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative">
                  <div className="w-16 h-16 mb-5 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-900 flex items-center justify-center border border-zinc-700 group-hover:border-gray-500 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">
                    <span className="text-3xl">{card.emoji}</span>
                  </div>
                  <h3 className="font-bold text-white mb-3 text-xl">{card.title}</h3>
                  <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors duration-300 leading-relaxed">{card.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* BeamCircle Component with Contact Form */}
          <div id="contact" className="w-full mt-16 opacity-0 animate-[fadeIn_0.8s_ease-out_1.8s_forwards] scroll-mt-20">
            <div className="flex flex-col lg:flex-row items-center justify-center gap-12">

              {/* Contact Form - Left */}
              <div className="w-full max-w-2xl p-8 rounded-3xl bg-zinc-900/50 border border-zinc-800 backdrop-blur-sm">
                <h3 className="text-2xl font-bold text-white mb-6">Get In Touch</h3>
                <form 
                  action="https://formsubmit.co/cercoclarence68@gmail.com" 
                  method="POST"
                  className="space-y-6"
                >
                  {/* FormSubmit Configuration */}
                  <input type="hidden" name="_subject" value="New Contact Form Submission from Portfolio" />
                  <input type="hidden" name="_captcha" value="false" />
                  <input type="hidden" name="_template" value="table" />
                  
                  {/* Name and Email Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Name</label>
                      <input
                        type="text"
                        name="name"
                        placeholder="Your Name"
                        required
                        className="w-full px-4 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700 text-white placeholder-gray-500 focus:outline-none focus:border-zinc-500 transition-colors duration-300"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-400 mb-2">Email</label>
                      <input
                        type="email"
                        name="email"
                        placeholder="your@email.com"
                        required
                        className="w-full px-4 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700 text-white placeholder-gray-500 focus:outline-none focus:border-zinc-500 transition-colors duration-300"
                      />
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Message</label>
                    <textarea
                      rows={5}
                      name="message"
                      placeholder="Feel free to express yourself..."
                      required
                      className="w-full px-4 py-3 rounded-xl bg-zinc-800/50 border border-zinc-700 text-white placeholder-gray-500 focus:outline-none focus:border-zinc-500 transition-colors duration-300 resize-none"
                    ></textarea>
                  </div>

                  {/* Send Button */}
                  <button
                    type="submit"
                    className="w-full py-4 rounded-xl bg-white hover:bg-gray-200 text-black font-semibold transition-all duration-300 hover:scale-105 flex items-center justify-center gap-2 shadow-lg"
                  >
                    Send Message
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                      <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                    </svg>
                  </button>
                </form>
              </div>

              {/* BeamCircle - Right */}
              <div className="flex-shrink-0 flex flex-col items-center gap-4">
                <h3 className="text-2xl font-bold text-white">Contacts</h3>
                <BeamCircle size={400} />
              </div>
            </div>
          </div>
        </div> {/* Close Hero Section */}

        {/* Footer */}
        <footer className="w-full mt-16 py-8 border-t-2 border-zinc-700 opacity-0 animate-[fadeIn_0.8s_ease-out_2s_forwards]">
          <div className="flex flex-col items-center gap-6">
            {/* Email with Gmail Icon */}
            <a
              href="mailto:cercoclarence68@gmail.com"
              className="flex items-center gap-3 px-6 py-3 rounded-full bg-zinc-900/50 border border-zinc-800 hover:border-zinc-600 transition-all duration-300 hover:scale-105 group"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                className="w-5 h-5 fill-[#EA4335] group-hover:fill-[#EA4335] transition-colors duration-300"
              >
                <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
              </svg>
              <span className="text-gray-400 group-hover:text-white transition-colors duration-300 text-sm sm:text-base">
                cercoclarence68@gmail.com
              </span>
            </a>

            {/* Copyright */}
            <p className="text-gray-500 text-sm">
              © 2024 Clarence Circo. All rights reserved.
            </p>
          </div>
        </footer>

        {/* First-Person Cannon View - Fixed at bottom */}
        <div className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none">
          <div className="relative w-full h-48 flex items-end justify-center">
            {/* Cannon in first-person view */}
            {/* Deep Zinc Railgun in first-person view */}
            {(() => {
              // Horizontal movement only - barrel follows cursor left/right
              const swivel = (mounted && typeof window !== 'undefined' && mousePos.x !== 0)
                ? ((mousePos.x - window.innerWidth / 2) / (window.innerWidth / 2)) * 80
                : 0;
              return (
                <div className="relative pointer-events-none">
                  <svg width="500" height="240" viewBox="0 0 500 240" className="mb-[-20px] overflow-visible">
                    <defs>
                      {/* Deep Zinc Metallic Gradients */}
                      <linearGradient id="zincBody" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#27272a" />
                        <stop offset="50%" stopColor="#18181b" />
                        <stop offset="100%" stopColor="#09090b" />
                      </linearGradient>

                      <linearGradient id="railGlint" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3f3f46" />
                        <stop offset="50%" stopColor="#71717a" />
                        <stop offset="100%" stopColor="#3f3f46" />
                      </linearGradient>

                      {/* Laser Emissive Accents */}
                      <linearGradient id="powerIndicator" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#00ccff" />
                        <stop offset="50%" stopColor="#fff" />
                        <stop offset="100%" stopColor="#00ccff" />
                      </linearGradient>

                      <filter id="railGlow">
                        <feGaussianBlur stdDeviation="1.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>

                      <filter id="deepShadow">
                        <feDropShadow dx="0" dy="10" stdDeviation="15" floodOpacity="0.8" />
                      </filter>
                    </defs>

                    {/* Integrated Base Structure (Static) */}
                    <g filter="url(#deepShadow)">
                      <path d="M 50 240 L 120 160 L 380 160 L 450 240 Z" fill="url(#zincBody)" stroke="#000" strokeWidth="1" />
                      <rect x="120" y="160" width="260" height="20" fill="#09090b" opacity="0.5" />
                      {/* Heavy Bolted Panels */}
                      <circle cx="130" cy="220" r="2" fill="#3f3f46" />
                      <circle cx="370" cy="220" r="2" fill="#3f3f46" />
                    </g>

                    {/* Swiveling Dual Rail Assembly */}
                    <g style={{ 
                      transform: `translateX(${swivel * 0.9}px)`, 
                      transition: 'transform 0.1s cubic-bezier(0.1, 0.7, 0.3, 1)' 
                    }}>

                      {/* Left Rail */}
                      <rect x="190" y="40" width="12" height="130" fill="url(#railGlint)" stroke="#09090b" strokeWidth="0.5" rx="2" />
                      <path d="M 190 40 L 192 40 L 192 170 L 190 170 Z" fill="rgba(255,255,255,0.2)" />

                      {/* Right Rail */}
                      <rect x="298" y="40" width="12" height="130" fill="url(#railGlint)" stroke="#09090b" strokeWidth="0.5" rx="2" />
                      <path d="M 298 40 L 300 40 L 300 170 L 298 170 Z" fill="rgba(255,255,255,0.2)" />

                      {/* Rail Connectors (Magnetic Rings) */}
                      <rect x="180" y="120" width="140" height="15" fill="url(#zincBody)" stroke="#000" rx="3" />
                      <rect x="185" y="150" width="130" height="25" fill="url(#zincBody)" stroke="#000" rx="4" />

                      {/* Emissive Power Markers */}
                      <rect x="193" y="60" width="6" height="4" fill="url(#powerIndicator)" filter="url(#railGlow)" rx="1" />
                      <rect x="193" y="80" width="6" height="4" fill="url(#powerIndicator)" filter="url(#railGlow)" rx="1" />
                      <rect x="193" y="100" width="6" height="4" fill="url(#powerIndicator)" filter="url(#railGlow)" rx="1" />

                      <rect x="301" y="60" width="6" height="4" fill="url(#powerIndicator)" filter="url(#railGlow)" rx="1" />
                      <rect x="301" y="80" width="6" height="4" fill="url(#powerIndicator)" filter="url(#railGlow)" rx="1" />
                      <rect x="301" y="100" width="6" height="4" fill="url(#powerIndicator)" filter="url(#railGlow)" rx="1" />

                      {/* Central Capacitors */}
                      <rect x="235" y="130" width="30" height="40" fill="#09090b" rx="2" />
                      <rect x="238" y="135" width="24" height="2" fill="#3f3f46" stroke="#000" />
                      <rect x="238" y="145" width="24" height="2" fill="#3f3f46" stroke="#000" />

                      {/* Muzzle Void (Center of Rails) */}
                      <ellipse cx="250" cy="40" rx="8" ry="4" fill="#000" stroke="#00ccff" strokeWidth="1" filter="url(#railGlow)" />
                    </g>
                  </svg>
                </div>
              );
            })()}

            <p className="absolute bottom-4 text-gray-400 text-sm text-center w-full">
              Click anywhere to fire!
            </p>
          </div>
        </div>

        <div className="h-16"></div>
      </main>
    </div>
  );
}