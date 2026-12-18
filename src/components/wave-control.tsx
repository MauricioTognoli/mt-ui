"use client";

import { Pause, Play } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "./language";

export function WaveControl() {
  const [paused, setPaused] = useState(false);
  const { language } = useLanguage();
  const label = language === "es"
    ? paused ? "Animar fondo" : "Pausar fondo"
    : paused ? "Play background" : "Pause background";
  const Icon = paused ? Play : Pause;
  return <button type="button" className="wave-control" data-paused={paused}
    aria-label={label} title={label} onClick={() => setPaused(!paused)}>
    <Icon size={15} aria-hidden />
  </button>;
}
