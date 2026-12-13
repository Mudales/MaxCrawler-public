// @ts-nocheck — Jiro source kept as shipped (unused React import).
// Jiro Build: "Fluid Gradient Engine" (jiro.build/components/background/fluid-gradient-engine).
// Unmodified except the video src, self-hosted per the component's own rules so the
// installed web app works offline.
"use client";

import React from "react";

export default function FluidGradientEngine({ className }: { className?: string }) {
  return (
    <div className={"absolute inset-0 w-full h-full pointer-events-none " + (className || "")}>
      <video
        autoPlay
        muted
        loop
        playsInline
        className="w-full h-full object-cover"
      >
        <source
          src={import.meta.env.BASE_URL + "fluid-gradient-engine.mp4"}
          type="video/mp4"
        />
      </video>

      <div className="absolute inset-0 bg-black/15" />
    </div>
  );
}
