"use client";

import { useState, useEffect, useCallback } from "react";
import { playSound, isSoundEnabled, setSoundEnabled, SoundEffect } from "@/lib/sound";

export function useSound() {
  const [enabled, setEnabledState] = useState<boolean>(true);

  useEffect(() => {
    setEnabledState(isSoundEnabled());

    const handlePreferenceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ enabled: boolean }>;
      if (customEvent.detail && typeof customEvent.detail.enabled === "boolean") {
        setEnabledState(customEvent.detail.enabled);
      } else {
        setEnabledState(isSoundEnabled());
      }
    };

    window.addEventListener("soundPreferenceChanged", handlePreferenceChange);
    return () => {
      window.removeEventListener("soundPreferenceChanged", handlePreferenceChange);
    };
  }, []);

  const toggleSound = useCallback((val?: boolean) => {
    const nextVal = typeof val === "boolean" ? val : !isSoundEnabled();
    setSoundEnabled(nextVal);
    setEnabledState(nextVal);
    if (nextVal) {
      playSound("toggle");
    }
  }, []);

  const triggerSound = useCallback((effect: SoundEffect) => {
    playSound(effect);
  }, []);

  return {
    soundEnabled: enabled,
    toggleSound,
    playSound: triggerSound,
  };
}
