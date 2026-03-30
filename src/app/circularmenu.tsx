"use client";
import React, { useMemo, useRef, useEffect } from "react";
import { motion, useMotionValue, useAnimationFrame } from "framer-motion";
import { Sun, Mail, Facebook, Linkedin, Github } from "lucide-react";

// Viber icon component (custom SVG)
const ViberIcon = ({ className, size = 24 }: { className?: string; size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width={size}
    height={size}
    className={className}
    fill="currentColor"
  >
    <path d="M11.4 0C9.473.028 5.333.344 3.02 2.467 1.302 4.187.696 6.7.633 9.817.57 12.933.488 18.617 6.55 20.23h.01l-.006 2.194s-.037.938.583 1.154c.75.261 1.196-.488 1.92-1.268.4-.43.954-1.055 1.375-1.539 3.787.318 6.698-.408 7.04-.518.787-.256 5.243-.826 5.972-6.74.75-6.09-.36-9.94-2.196-11.62-.6-.55-3.87-2.935-8.854-2.915zm.11 1.864c4.398-.02 7.375 2.07 7.9 2.555 1.57 1.51 2.58 4.988 1.902 10.35-.635 5.04-4.41 5.37-5.07 5.59-.31.1-2.97.75-6.35.48 0 0-2.54 3.05-3.33 3.84-.12.13-.26.17-.35.15-.13-.03-.17-.19-.16-.41l.02-3.99c0 0-.01 0-.01-.01-5.1-1.34-4.86-6.03-4.81-8.72.05-2.68.57-4.82 1.99-6.32 2.01-1.94 5.77-2.26 7.44-2.28zm.51 2.6c-.14.01-.31.03-.33.18-.03.21.1.21.44.24 1.43.1 2.64.46 3.5 1.04 1.01.64 1.85 1.62 2.36 2.74.18.4.3.8.36 1.22.02.12.03.24.04.36.02.21.06.4.28.4.21 0 .24-.17.24-.35-.01-.22-.03-.44-.07-.66-.1-.56-.27-1.1-.52-1.6-.64-1.29-1.64-2.39-2.83-3.08-.84-.49-1.81-.84-2.82-.98-.21-.03-.42-.05-.63-.06zm-3.91.7c-.37.02-.7.04-1.01.1-.87.17-1.64.71-2.1 1.45-.51.8-.76 1.76-.76 2.74 0 .03.01.06.01.09.02.2.15.32.33.32.19 0 .3-.15.3-.33v-.09c0-.8.19-1.59.57-2.27.38-.68.94-1.21 1.63-1.44.18-.06.38-.1.58-.12.21-.02.41.13.41.33 0 .19-.14.33-.33.35zm3.14.5c-.13 0-.26.09-.29.23-.04.21.1.23.37.28.5.08.95.28 1.3.57.42.35.72.85.82 1.39.03.15.04.3.04.45 0 .18.15.29.32.29.18 0 .3-.13.3-.3 0-.19-.02-.38-.06-.57-.13-.62-.5-1.18-1.03-1.57-.45-.33-1-.54-1.58-.65-.06-.01-.13-.02-.19-.02zm-2.4.5c-.15.01-.28.13-.29.28-.01.17.12.29.28.3.73.05 1.4.34 1.88.81.46.44.73 1.06.73 1.71 0 .18.14.3.3.3.18 0 .3-.15.3-.33 0-.86-.35-1.66-.93-2.23-.58-.58-1.38-.92-2.23-.92-.01 0-.03 0-.04.01zm.63 2.2c-.21.01-.35.2-.34.4.01.2.17.34.37.33.29-.01.56.1.76.29.2.2.31.47.3.76-.01.2.13.36.33.37.2.01.36-.13.37-.33.02-.49-.16-.96-.48-1.29-.32-.33-.79-.52-1.28-.53zm-2.01 1.49c-.37 0-.73.07-1.07.21-.95.39-1.64 1.28-1.8 2.29-.04.26-.05.53-.05.79 0 .72.17 1.43.48 2.07.32.66.77 1.23 1.31 1.7 1.16 1.01 2.64 1.59 4.18 1.61.83.01 1.66-.11 2.44-.36.1-.03.19-.07.28-.12.18-.1.3-.29.28-.49-.01-.2-.17-.35-.37-.35-.07 0-.14.02-.2.05-.07.03-.14.06-.22.08-.7.21-1.44.32-2.18.31-1.39-.02-2.71-.55-3.74-1.46-.48-.43-.88-.95-1.16-1.54-.29-.59-.44-1.24-.44-1.89 0-.22.01-.45.04-.67.13-.87.7-1.62 1.5-1.95.25-.1.52-.15.79-.15.37 0 .73.09 1.05.27.15.08.29.18.42.29.12.11.22.24.3.38.08.14.14.29.17.45.03.15.03.31 0 .47-.05.22-.15.42-.3.58-.12.13-.27.23-.44.29-.15.05-.31.07-.47.06-.14-.01-.27-.05-.39-.12-.11-.06-.2-.15-.27-.25-.06-.09-.1-.2-.11-.31-.01-.1.01-.21.05-.31.04-.09.1-.17.18-.23.07-.06.16-.1.25-.12.09-.02.18-.02.27 0 .17.03.32.12.43.25.1.12.16.27.17.43 0 .18.14.32.32.32.18 0 .32-.14.32-.32 0-.32-.12-.63-.34-.87-.22-.24-.52-.39-.85-.43-.17-.02-.34-.01-.51.03-.16.04-.31.11-.44.21-.13.1-.24.22-.32.36-.08.14-.13.29-.15.45-.02.16-.01.32.03.48.04.15.11.3.21.43.1.13.22.24.36.33.14.09.29.15.45.19.16.04.33.05.49.04.33-.02.65-.12.93-.29.28-.17.51-.41.67-.69.16-.28.24-.6.24-.92 0-.31-.08-.62-.23-.89-.15-.27-.36-.5-.62-.67-.26-.17-.56-.28-.87-.31-.31-.03-.63 0-.93.09-.6.18-1.12.57-1.47 1.09-.35.52-.53 1.14-.53 1.77 0 .35.06.7.17 1.03.11.33.28.64.49.91.21.27.47.5.76.68.29.18.61.31.95.38.17.04.34.06.52.06.17 0 .35-.02.52-.05.34-.07.67-.2.97-.38.3-.18.56-.41.78-.68.22-.27.39-.58.51-.91.12-.33.18-.68.18-1.03 0-.69-.18-1.37-.53-1.95-.35-.58-.85-1.06-1.45-1.39-.6-.33-1.28-.5-1.97-.5z" />
  </svg>
);

// --- Types ---
type OrbitConfig = {
  id: number;
  radiusFactor: number;
  speed: number;
  icon: React.ReactNode;
  iconSize: number;
  orbitColor?: string;
  orbitThickness?: number;
  link?: string;
};

type BeamCircleProps = {
  size?: number;
  orbits?: OrbitConfig[];
  centerIcon?: React.ReactNode;
};

// --- Default Orbits ---
const defaultOrbits: OrbitConfig[] = [
  {
    id: 1,
    radiusFactor: 0.3,
    speed: 8,
    icon: <ViberIcon className="text-[#7360f2]" />,
    iconSize: 28,
    orbitColor: "rgba(255, 255, 255, 0.4)",
    orbitThickness: 1.5,
    link: "",
  },
  {
    id: 2,
    radiusFactor: 0.5,
    speed: 12,
    icon: <Facebook className="text-[#1877f2]" />,
    iconSize: 28,
    orbitColor: "rgba(255, 255, 255, 0.4)",
    orbitThickness: 1.5,
    link: "https://www.facebook.com/clarence.cerco",
  },
  {
    id: 3,
    radiusFactor: 0.7,
    speed: 10,
    icon: <Linkedin className="text-[#0a66c2]" />,
    iconSize: 28,
    orbitColor: "rgba(255, 255, 255, 0.4)",
    orbitThickness: 1.5,
    link: "https://www.linkedin.com/in/cerco-clarence-b-undefined-ab06ba3b1",
  },
  {
    id: 4,
    radiusFactor: 0.9,
    speed: 15,
    icon: <Github className="text-[#ffffff]" />,
    iconSize: 28,
    orbitColor: "rgba(255, 255, 255, 0.4)",
    orbitThickness: 1.5,
    link: "https://github.com/Cerco166",
  },
];

// --- Component ---
const BeamCircle: React.FC<BeamCircleProps> = ({
  size = 300,
  orbits: customOrbits,
  centerIcon,
}) => {
  const orbitsData = useMemo(() => customOrbits || defaultOrbits, [customOrbits]);
  const halfSize = size / 2;
  const [isPaused, setIsPaused] = React.useState(false);

  // --- Center Icon ---
  const CenterIcon = useMemo(
    () => (
      <motion.div
        className="rounded-full shadow-2xl bg-zinc-800 grid place-content-center border-2 border-zinc-700 hover:border-white/40 cursor-pointer transition-all duration-300"
        style={{ width: halfSize * 0.25, height: halfSize * 0.25 }}
        animate={isPaused ? undefined : { scale: [1, 1.08, 1] }}
        transition={isPaused ? undefined : { repeat: Infinity, duration: 3, ease: "easeInOut" as any }}
        whileHover={{ scale: 1.15 }}
        onClick={() => {
          console.log('Spawning rocket...');
          window.dispatchEvent(new CustomEvent('spawn-rocket'));
        }}
      >
        <div style={{ width: halfSize * 0.12, height: halfSize * 0.12 }} className="pointer-events-none">
          {centerIcon ? centerIcon : <Sun className="text-white w-full h-full" />}
        </div>
      </motion.div>
    ),
    [halfSize, centerIcon, isPaused]
  );

  return (
    <div className="flex flex-col justify-center items-center gap-6 p-4 bg-transparent">
      <div className="relative" style={{ width: size, height: size, pointerEvents: 'none' }}>
        {orbitsData.map((orbit) => {
          const orbitDiameter = size * orbit.radiusFactor;
          const orbitRadius = orbitDiameter / 2;
          const containerSize = size;

          return (
            <React.Fragment key={orbit.id}>
              {/* Orbit Line */}
              <div
                className="absolute rounded-full border border-dashed"
                style={{
                  width: orbitDiameter,
                  height: orbitDiameter,
                  top: halfSize - orbitRadius,
                  left: halfSize - orbitRadius,
                  borderColor: orbit.orbitColor,
                  borderWidth: orbit.orbitThickness || 1.5,
                  pointerEvents: 'none',
                }}
              />

              {/* Rotating Icon with Custom Hook */}
              <RotatingIcon
                orbit={orbit}
                halfSize={halfSize}
                orbitRadius={orbitRadius}
                containerSize={containerSize}
                isPaused={isPaused}
              />
            </React.Fragment>
          );
        })}

        {/* Central Icon */}
        <div className="absolute inset-0 grid place-content-center" style={{ zIndex: 50, pointerEvents: 'none' }}>
          <div style={{ pointerEvents: 'auto' }}>{CenterIcon}</div>
        </div>
      </div>

      <style jsx global>{`
        body {
          font-family: "Inter", sans-serif;
          margin: 0;
        }
      `}</style>
    </div>
  );
};

// Separate component for each rotating icon
const RotatingIcon: React.FC<{
  orbit: OrbitConfig;
  halfSize: number;
  orbitRadius: number;
  containerSize: number;
  isPaused: boolean;
}> = ({ orbit, halfSize, orbitRadius, containerSize, isPaused }) => {
  const containerRotation = useMotionValue(0);
  const iconRotation = useMotionValue(0);

  useAnimationFrame((time, delta) => {
    if (!isPaused) {
      const rotationSpeed = 360 / (orbit.speed * 1000); // degrees per millisecond
      const deltaRotation = rotationSpeed * delta;

      containerRotation.set(containerRotation.get() + deltaRotation);
      iconRotation.set(iconRotation.get() - deltaRotation);
    }
  });

  return (
    <motion.div
      className="absolute inset-0"
      style={{
        width: containerSize,
        height: containerSize,
        pointerEvents: 'none',
        rotate: containerRotation,
      }}
    >
      <motion.div
        className="absolute"
        style={{
          top: halfSize,
          left: halfSize + orbitRadius,
          transform: `translate(-50%, -50%)`,
          pointerEvents: 'auto',
          rotate: iconRotation,
        }}
      >
        <a
          href={orbit.link || "#"}
          target={orbit.link ? "_blank" : undefined}
          rel={orbit.link ? "noopener noreferrer" : undefined}
          onClick={(e) => {
            console.log('Icon clicked:', orbit.id, orbit.link);
            if (!orbit.link) {
              e.preventDefault();
            }
          }}
          className="block rounded-full shadow-lg bg-zinc-800 hover:bg-zinc-700 hover:scale-125 hover:shadow-2xl hover:shadow-white/20 transition-all duration-300 border border-zinc-700 hover:border-white/40"
          style={{
            width: orbit.iconSize,
            height: orbit.iconSize,
            cursor: 'pointer',
            pointerEvents: 'auto',
          }}
        >
          <div className="w-full h-full flex items-center justify-center pointer-events-none">
            {orbit.icon}
          </div>
        </a>
      </motion.div>
    </motion.div>
  );
};

export default BeamCircle;
