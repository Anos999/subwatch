import { useRef, useState } from 'react';

/**
 * TiltCard adds subtle mouse-driven 3D perspective tilt and dynamic specular glare
 * to any KPI or glass panel without external dependencies.
 */
export function TiltCard({ children, className = '', maxTilt = 7 }) {
  const cardRef = useRef(null);
  const [style, setStyle] = useState({});
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    setStyle({
      transform: `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(6px)`,
    });
    setGlare({ x: px * 100, y: py * 100, opacity: 0.22 });
  };

  const handleMouseLeave = () => {
    setStyle({
      transform: 'rotateX(0deg) rotateY(0deg) translateZ(0px)',
    });
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div className="sw-tilt-scene">
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={style}
        className={`sw-tilt-inner sw-glass relative overflow-hidden rounded-2xl ${className}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(240px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.85), transparent 65%)`,
          }}
        />
        <div className="relative z-10">{children}</div>
      </div>
    </div>
  );
}
