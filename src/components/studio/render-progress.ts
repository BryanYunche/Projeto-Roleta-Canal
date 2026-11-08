"use client";

import { useEffect, useState } from "react";

export type RenderProgress = {
  progress: number;
  label: string;
  detail: string | null;
};

let current: RenderProgress | null = null;
const listeners = new Set<(job: RenderProgress | null) => void>();

export function setRenderProgress(job: RenderProgress | null) {
  current = job;
  listeners.forEach((listener) => listener(job));
}

export function useRenderProgress() {
  const [job, setJob] = useState(current);
  useEffect(() => {
    listeners.add(setJob);
    return () => {
      listeners.delete(setJob);
    };
  }, []);
  return job;
}
