import React, { useMemo } from "react";
import { motion } from "framer-motion";

export const AuroraBackground = ({ children, className = "" }) => {
  // 👇 Configs for glow + rays + noise
  const glowConfigs = useMemo(
    () => [
      {
        // Light rays layer
        className:
          "bg-[linear-gradient(120deg,rgba(79,70,229,0.15)_20%,transparent_80%)]",
        type: "ray",
        base: 22,
      },
      {
        // Radial glow - bottom left
        className:
          "bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-blue-500/15 to-transparent blur-2xl",
        type: "radial",
        base: 15,
      },
      {
        // Radial glow - top right
        className:
          "bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/15 to-transparent blur-2xl",
        type: "radial",
        base: 20,
      },
      {
        // Radial glow - center
        className:
          "bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-purple-400/15 via-transparent to-transparent blur-3xl",
        type: "radial",
        base: 18,
      },
      {
        // Subtle noise texture overlay
        className:
          "bg-[url('https://www.transparenttextures.com/patterns/asfalt-light.png')] opacity-5 mix-blend-overlay",
        type: "noise",
        base: 30,
      },
    ],
    []
  );

  return (
    <div
      className={`relative flex flex-col min-h-screen items-center justify-center 
        bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden ${className}`}
    >
      <div className="absolute inset-0 overflow-hidden">
        {glowConfigs.map((glow, i) => {
          const duration = glow.base + Math.random() * 8; // random pulse speed

          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, scale: 1, x: 0, y: 0, rotate: 0 }}
              animate={{
                opacity:
                  glow.type === "noise"
                    ? 0.08
                    : [0, 0.25 + Math.random() * 0.1, 0],
                scale: glow.type === "radial" ? [1, 1.05, 1] : 1,
                x: glow.type === "radial" ? [0, 20, -20, 0] : 0,
                y: glow.type === "radial" ? [0, -15, 15, 0] : 0,
                rotate: glow.type === "ray" ? [0, 10, -10, 0] : 0,
                transition: {
                  duration,
                  repeat: Infinity,
                  ease: "easeInOut",
                },
              }}
              className={`absolute inset-0 ${glow.className}`}
            />
          );
        })}
      </div>

      {/* Page content */}
      {children}
    </div>
  );
};
