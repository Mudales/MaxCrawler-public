// Jiro Build: "Glow Color" button (jiro.build/components/button/glow-color). Unmodified.
"use client";

import { useState } from "react";
import { motion } from "framer-motion";

interface GlowColorProps {
  children: React.ReactNode;
  onClick?: () => void;
  glowColor?: string;
  className?: string;
  disabled?: boolean;
}

export function GlowColor({
  children,
  onClick,
  glowColor = "#8A5DF6",
  className = "",
  disabled = false,
}: GlowColorProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.button
      className={`${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      style={{
        position: "relative",
        padding: "14px 32px",
        fontSize: "16px",
        fontWeight: 500,
        color: "white",
        backgroundColor: "#1b1a1a",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        borderRadius: "12px",
        cursor: disabled ? "not-allowed" : "pointer",
        overflow: "hidden",
        outline: "none",
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}
      onMouseEnter={() => !disabled && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      whileTap={disabled ? {} : { scale: 0.98 }}
    >
      {/* Glow effect */}
      <motion.div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `radial-gradient(circle at center, ${glowColor}40 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
        animate={{
          opacity: isHovered ? 1 : 0,
        }}
        transition={{
          duration: 0.3,
          ease: "easeOut",
        }}
      />

      {/* Border glow */}
      <motion.div
        style={{
          position: "absolute",
          top: -1,
          left: -1,
          right: -1,
          bottom: -1,
          borderRadius: "12px",
          background: `linear-gradient(135deg, ${glowColor}, transparent, ${glowColor})`,
          zIndex: -1,
          pointerEvents: "none",
        }}
        animate={{
          opacity: isHovered ? 0.8 : 0,
        }}
        transition={{
          duration: 0.3,
          ease: "easeOut",
        }}
      />

      {/* Box shadow glow */}
      <motion.div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          borderRadius: "12px",
          pointerEvents: "none",
        }}
        animate={{
          boxShadow: isHovered
            ? `0 0 30px ${glowColor}60, 0 0 60px ${glowColor}30`
            : "0 0 0px transparent",
        }}
        transition={{
          duration: 0.3,
          ease: "easeOut",
        }}
      />

      {/* Text */}
      <span style={{ position: "relative", zIndex: 1 }}>{children}</span>
    </motion.button>
  );
}

export default GlowColor;
