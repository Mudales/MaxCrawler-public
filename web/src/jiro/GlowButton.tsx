// Jiro Build: "Glow Button" (jiro.build/components/button/glow-button). Unmodified.
"use client";

import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface GlowButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}

export function GlowButton({ children, onClick, className = "", disabled = false }: GlowButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 20, stiffness: 150 };
  const springX = useSpring(mouseX, springConfig);
  const springY = useSpring(mouseY, springConfig);

  const buttonTranslateX = useTransform(springX, [-150, 150], [-10, 10]);
  const buttonTranslateY = useTransform(springY, [-80, 80], [-8, 8]);
  const rotateX = useTransform(springY, [-100, 100], [8, -8]);
  const rotateY = useTransform(springX, [-100, 100], [-8, 8]);

  const auraScale = useTransform(
    [springX, springY],
    ([x, y]) => {
      const distance = Math.sqrt(Math.pow(Number(x), 2) + Math.pow(Number(y), 2));
      return Math.max(0.8, 1.4 - distance / 400);
    }
  );

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!buttonRef.current || disabled) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const x = e.clientX - (rect.left + rect.width / 2);
    const y = e.clientY - (rect.top + rect.height / 2);
    mouseX.set(x);
    setIsHovered(true);
    
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    buttonRef.current.style.setProperty('--x', `${localX}px`);
    buttonRef.current.style.setProperty('--y', `${localY}px`);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    setIsHovered(false);
  };

  return (
    <div className={`relative inline-block ${className}`} style={{ perspective: '1000px' }}>
      <motion.button
        ref={buttonRef}
        onClick={onClick}
        disabled={disabled}
        className={`relative px-8 py-4 rounded-full cursor-pointer overflow-hidden ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        style={{ 
          x: buttonTranslateX, 
          y: buttonTranslateY,
          rotateX, 
          rotateY,
          background: 'rgba(15, 15, 15, 0.85)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.9), inset 0 1px 1px rgba(255, 255, 255, 0.15)',
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileTap={{ scale: disabled ? 1 : 0.97 }}
      >
        <span 
          className="absolute inset-0 pointer-events-none rounded-full"
          style={{ background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.08) 0%, transparent 100%)' }}
        />
        
        <span 
          className="absolute inset-0 rounded-full pointer-events-none transition-opacity duration-300"
          style={{ 
            padding: '1.5px',
            background: 'radial-gradient(circle at var(--x, 50%) var(--y, 50%), rgba(236, 72, 153, 0.8) 0%, transparent 50%)',
            mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            maskComposite: 'exclude',
            WebkitMaskComposite: 'xor',
            opacity: isHovered ? 1 : 0,
          }}
        />
        
        <span className="relative z-10 text-white font-medium text-lg tracking-tight select-none">
          {children}
        </span>
      </motion.button>

      <motion.div 
        className="absolute pointer-events-none"
        style={{ 
          width: '240px',
          height: '240px',
          background: 'radial-gradient(circle, rgba(236, 72, 153, 0.4) 0%, transparent 70%)',
          filter: 'blur(35px)',
          mixBlendMode: 'screen',
          x: useTransform(springX, (v) => v - 120),
          y: useTransform(springY, (v) => v - 120),
          scale: auraScale,
          left: '50%',
          top: '50%',
          zIndex: -1,
        }}
        animate={{ opacity: isHovered ? 0.7 : 0.4 }}
        transition={{ duration: 0.3 }}
      />
    </div>
  );
}

export default GlowButton;
