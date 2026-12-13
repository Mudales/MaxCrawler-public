// @ts-nocheck
"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";

// Single rolling digit for slot-machine effect
interface RollingDigitProps {
  char: string;
  direction?: "top-to-bottom" | "bottom-to-top";
  isHovered: boolean;
  isStatic?: boolean;
}

function RollingDigit({ char, direction = "top-to-bottom", isHovered, isStatic }: RollingDigitProps) {
  if (isStatic) {
    return <span className="inline-block whitespace-nowrap leading-none">{char}</span>;
  }

  return (
    <span className="relative inline-block overflow-hidden h-[0.92em] align-baseline leading-none whitespace-nowrap">
      <motion.span
        className="flex flex-col items-center justify-start leading-none"
        animate={
          isHovered
            ? direction === "top-to-bottom"
              ? { y: ["-50%", "0%"] }
              : { y: ["0%", "-50%"] }
            : { y: "0%" }
        }
        transition={{
          duration: 0.45,
          ease: [0.25, 1, 0.5, 1] as const,
        }}
      >
        <span className="h-[0.92em] flex items-center justify-center leading-none select-none">{char}</span>
        <span className="h-[0.92em] flex items-center justify-center leading-none select-none">{char}</span>
      </motion.span>
    </span>
  );
}

// Progress item component with animated counter & liquid fill
interface ProgressItemProps {
  title: string;
  targetValue: number;
  fillColor: string;
  index: number;
  isSectionInView: boolean;
}

function ProgressItem({ title, targetValue, fillColor, index, isSectionInView }: ProgressItemProps) {
  const [currentVal, setCurrentVal] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    let animationFrameId: number;
    let timeoutId: NodeJS.Timeout;

    if (!isSectionInView) {
      animationFrameId = requestAnimationFrame(() => {
        setCurrentVal(0);
      });
      return () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
      };
    }

    // Delay start based on item index for staggering effect
    timeoutId = setTimeout(() => {
      const duration = 1200; // ms
      const startTime = performance.now();

      const animateCount = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out quad formula
        const easeProgress = 1 - (1 - progress) * (1 - progress);
        const val = Math.floor(easeProgress * targetValue);
        setCurrentVal(val);

        if (progress < 1) {
          animationFrameId = requestAnimationFrame(animateCount);
        } else {
          setCurrentVal(targetValue);
        }
      };

      animationFrameId = requestAnimationFrame(animateCount);
    }, index * 180);

    return () => {
      clearTimeout(timeoutId);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isSectionInView, targetValue, index]);

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ amount: 0.2, once: false }}
      variants={{
        hidden: {
          opacity: 0,
          x: 60,
          transition: {
            duration: 0.5,
            ease: [0.25, 1, 0.5, 1] as const,
          },
        },
        visible: {
          opacity: 1,
          x: 0,
          transition: {
            duration: 0.7,
            delay: index * 0.12,
            ease: [0.25, 1, 0.5, 1] as const,
          },
        },
      }}
      className="w-full flex flex-col items-start gap-[20px] self-stretch group cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Text Row */}
      <div className="w-full flex items-center justify-between gap-[24px] sm:gap-[64px] self-stretch">
        <span
          className="text-[#0A0B0A] font-medium uppercase leading-[140%]"
          style={{
            fontFamily: '"Geist Mono", monospace, sans-serif',
            fontSize: "18px",
          }}
        >
          {title}
        </span>
        <span
          className="text-[#0A0B0A] font-medium uppercase leading-[140%] text-right font-mono"
          style={{
            fontFamily: '"Geist Mono", monospace, sans-serif',
            fontSize: "18px",
          }}
        >
          {currentVal}/100%
        </span>
      </div>

      {/* Progress Bar Container */}
      <div className="w-full max-w-full h-[64px] bg-[#0A0B0A]/[0.04] relative overflow-hidden rounded-[2px]">
        {/* Animated Fill Bar */}
        <motion.div
          className="h-full absolute left-0 top-0 bottom-0 overflow-hidden"
          style={{ backgroundColor: fillColor }}
          initial={{ width: "0%" }}
          animate={{ width: isSectionInView ? targetValue + "%" : "0%" }}
          transition={{
            duration: isSectionInView ? 1.2 : 0.6,
            delay: isSectionInView ? index * 0.18 : 0,
            ease: [0.25, 1, 0.5, 1] as const,
          }}
        >
          {/* Liquid Water Ripple Effect on Hover */}
          <div
            className={"w-full h-full relative transition-transform duration-500 " + (isHovered ? "scale-y-105" : "scale-y-100")}
          >
            {/* Liquid SVG Wave at the right edge */}
            <motion.div
              className="absolute right-0 top-0 bottom-0 w-[40px] h-full pointer-events-none opacity-80"
              animate={
                isHovered
                  ? {
                      y: [-2, 3, -2],
                      scaleX: [1, 1.2, 1],
                    }
                  : { y: 0, scaleX: 1 }
              }
              transition={{
                repeat: Infinity as number,
                duration: 1.6,
                ease: "easeInOut" as const,
              }}
            >
              <svg
                viewBox="0 0 40 64"
                preserveAspectRatio="none"
                className="w-full h-full fill-current"
                style={{ color: fillColor }}
              >
                <path d="M0,0 C15,10 25,20 20,32 C15,44 25,54 0,64 Z" />
              </svg>
            </motion.div>

            {/* Subtle Liquid Shimmer Overlay when Hovered */}
            {isHovered && (
              <motion.div
                key="shimmer"
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent"
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{
                  repeat: Infinity as number,
                  duration: 1.8,
                  ease: "linear" as const,
                }}
              />
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

export default function Capabilities({ className }: { className?: string }) {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.2, once: false });
  const [isMetricsHovered, setIsMetricsHovered] = useState(false);

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@100..900&family=Big+Shoulders:ital,opsz,wght@0,10..72,100..900;1,10..72,100..900&family=Geist+Mono:wght@100..900&display=swap"
      />

      <section
        id="capabilities"
        ref={sectionRef}
        className={"w-full bg-[#E5DACC] py-[64px] lg:py-[120px] box-border relative overflow-hidden " + (className || "")}
        style={{
          paddingLeft: "clamp(24px, 4.4vw, 64px)",
          paddingRight: "clamp(24px, 4.4vw, 64px)",
        }}
      >
        <div className="w-full max-w-[1600px] mx-auto flex flex-col lg:flex-row justify-between items-stretch gap-[48px] xl:gap-[64px]">
          {/* Left Container */}
          <div className="w-full lg:w-[374px] max-w-full flex flex-col justify-between items-start flex-shrink-0 self-stretch gap-[48px] lg:gap-0">
            {/* Top Row: Metrics Number with Title Text */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ amount: 0.2, once: false }}
              variants={{
                hidden: {
                  opacity: 0,
                  y: 35,
                  transition: { duration: 0.5, ease: [0.25, 1, 0.5, 1] as const },
                },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.7, ease: [0.25, 1, 0.5, 1] as const },
                },
              }}
              className="flex flex-col items-start gap-[8px] self-stretch cursor-pointer group"
              onMouseEnter={() => setIsMetricsHovered(true)}
              onMouseLeave={() => setIsMetricsHovered(false)}
            >
              {/* Metrics Text: 94% with Slot Machine Rolling Digits */}
              <div
                className="text-[#0A0B0A] font-extrabold leading-[110%] flex items-baseline select-none"
                style={{
                  fontFamily: '"Big Shoulders Display"',
                  fontSize: "clamp(64px, 6.5vw, 102px)",
                  letterSpacing: "-2.04px",
                }}
              >
                <RollingDigit char="9" direction="top-to-bottom" isHovered={isMetricsHovered} />
                <RollingDigit char="4" direction="bottom-to-top" isHovered={isMetricsHovered} />
                <RollingDigit char="%" isHovered={isMetricsHovered} isStatic />
              </div>

              {/* Title Text */}
              <p
                className="text-[#0A0B0A]/80 font-medium uppercase leading-[140%]"
                style={{
                  fontFamily: '"Geist Mono", monospace, sans-serif',
                  fontSize: "18px",
                }}
              >
                AI CAPABILITY SCORE
              </p>
            </motion.div>

            {/* Bottom Row: Section Heading with Button */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ amount: 0.2, once: false }}
              variants={{
                hidden: {
                  opacity: 0,
                  y: 35,
                  transition: { duration: 0.5, ease: [0.25, 1, 0.5, 1] as const },
                },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.7, delay: 0.15, ease: [0.25, 1, 0.5, 1] as const },
                },
              }}
              className="flex flex-col items-start gap-[40px] self-stretch"
            >
              {/* Section Heading */}
              <h2
                className="text-[#0A0B0A] font-extrabold leading-[110%] tracking-[-1.24px]"
                style={{
                  fontFamily: '"Big Shoulders Display"',
                  fontSize: "clamp(36px, 4vw, 62px)",
                }}
              >
                AI Platform
                <br />
                Capabilities
              </h2>

              {/* Button */}
              <a
                href="#collaborate"
                className="inline-flex items-center gap-[10px] bg-[#0A0B0A] px-[20px] py-[16px] hover:bg-[#222] transition-colors duration-200 group cursor-pointer"
              >
                <span
                  className="text-[#E5DACC] font-extrabold leading-[120%] tracking-[-0.24px]"
                  style={{
                    fontFamily: '"Big Shoulders Display"',
                    fontSize: "24px",
                  }}
                >
                  Let&apos;s Collaborate
                </span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="26"
                  height="26"
                  viewBox="0 0 26 26"
                  fill="none"
                  className="transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1"
                >
                  <path
                    d="M20.4678 5.66455L4.21782 21.9146M20.4678 19.2062C20.4678 19.2062 19.565 16.9493 19.565 12.4354C19.565 7.9215 20.4678 5.66455 20.4678 5.66455C20.4678 5.66455 18.2109 6.56733 13.697 6.56733C9.1831 6.56733 6.92615 5.66455 6.92615 5.66455"
                    stroke="#E5DACC"
                    strokeWidth={2.8}
                  />
                </svg>
              </a>
            </motion.div>
          </div>

          {/* Right Container: 4 Progress Rows */}
          <div className="w-full lg:w-[850px] max-w-full flex flex-col items-start gap-[40px] flex-shrink-0">
            <ProgressItem
              title="TASK AUTOMATION"
              targetValue={94}
              fillColor="#0A0B0A"
              index={0}
              isSectionInView={isInView}
            />
            <ProgressItem
              title="AI ASSISTANCE"
              targetValue={91}
              fillColor="#B3B3B3"
              index={1}
              isSectionInView={isInView}
            />
            <ProgressItem
              title="WORKFLOW OPTIMIZATION"
              targetValue={96}
              fillColor="#989293"
              index={2}
              isSectionInView={isInView}
            />
            <ProgressItem
              title="BRAND COMPLIANCE"
              targetValue={93}
              fillColor="#978584"
              index={3}
              isSectionInView={isInView}
            />
          </div>
        </div>
      </section>
    </>
  );
}
