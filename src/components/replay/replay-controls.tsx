"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  FastForward,
} from "lucide-react";

interface ReplayControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onStepBackward: () => void;
  onReset: () => void;
  onJumpToEntry: () => void;
  onJumpToExit: () => void;
  currentStep: number;
  totalSteps: number;
  entryIndex: number;
  exitIndex: number;
  onSeek: (step: number) => void;
  playbackSpeed: number;
  onChangeSpeed: (speed: number) => void;
}

export function ReplayControls({
  isPlaying,
  onTogglePlay,
  onStepForward,
  onStepBackward,
  onReset,
  onJumpToEntry,
  onJumpToExit,
  currentStep,
  totalSteps,
  entryIndex,
  exitIndex,
  onSeek,
  playbackSpeed,
  onChangeSpeed,
}: ReplayControlsProps) {
  // Determine current phase (Solid, premium badges)
  let phaseText = "Pre-Trade Setup";
  let phaseBadgeColor = "bg-blue-600 text-white";

  if (currentStep >= entryIndex && currentStep <= exitIndex) {
    phaseText = "In-Trade Execution";
    phaseBadgeColor = "bg-emerald-600 text-white";
  } else if (currentStep > exitIndex) {
    phaseText = "Post-Trade Analysis";
    phaseBadgeColor = "bg-foreground text-background";
  }

  const speeds = [0.5, 1, 2, 4];

  return (
    <div className="w-full bg-card border-t border-border px-4 py-3 flex flex-col gap-3">
      {/* Timeline Scrubbing Bar */}
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${phaseBadgeColor}`}
            >
              {phaseText}
            </span>
            <span>
              Candle {Math.min(currentStep, totalSteps)} of {totalSteps}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onJumpToEntry}
              className="hover:text-foreground hover:underline transition-colors cursor-pointer"
              title="Jump to Entry bar"
            >
              Jump to Entry
            </button>
            <span>•</span>
            <button
              onClick={onJumpToExit}
              className="hover:text-foreground hover:underline transition-colors cursor-pointer"
              title="Jump to Exit bar"
            >
              Jump to Exit
            </button>
          </div>
        </div>

        <div className="relative flex items-center w-full">
          <input
            type="range"
            min={1}
            max={Math.max(1, totalSteps)}
            value={currentStep}
            onChange={(e) => onSeek(parseInt(e.target.value, 10))}
            className="w-full h-1.5 bg-secondary rounded-lg appearance-none cursor-pointer accent-orange-500"
          />
        </div>
      </div>

      {/* Buttons Controller Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        {/* Left: Navigation Actions */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onReset}
            className="p-2 rounded-lg bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground transition-all cursor-pointer border border-border/40"
            title="Reset to Beginning (Pre-Trade Context)"
          >
            <RotateCcw size={15} />
          </button>

          <button
            onClick={onStepBackward}
            disabled={currentStep <= 1}
            className="p-2 rounded-lg bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer border border-border/40"
            title="Step Back 1 Candle"
          >
            <SkipBack size={15} />
          </button>

          {/* Primary Play / Pause Button */}
          <button
            onClick={onTogglePlay}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-medium text-xs shadow-xs transition-all cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause size={14} className="fill-white" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play size={14} className="fill-white" />
                <span>Play Replay</span>
              </>
            )}
          </button>

          <button
            onClick={onStepForward}
            disabled={currentStep >= totalSteps}
            className="p-2 rounded-lg bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer border border-border/40"
            title="Step Forward 1 Candle"
          >
            <SkipForward size={15} />
          </button>
        </div>

        {/* Right: Playback Speed Toggle */}
        <div className="flex items-center gap-1 bg-secondary/60 p-1 rounded-lg border border-border/40 relative">
          <span className="text-[11px] text-muted-foreground px-1.5 font-medium flex items-center gap-1 relative z-10">
            <FastForward size={12} />
            Speed:
          </span>
          {speeds.map((spd) => {
            const isActive = playbackSpeed === spd;
            return (
              <button
                key={spd}
                onClick={() => onChangeSpeed(spd)}
                className={`relative px-2 py-0.5 rounded text-xs font-mono transition-colors cursor-pointer ${
                  isActive
                    ? "text-foreground font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="replay-speed-pill"
                    className="absolute inset-0 bg-background rounded shadow-xs border border-border/50"
                    transition={{ type: "spring", stiffness: 450, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{spd}x</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
