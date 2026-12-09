"use client";

const listeners = new Set<() => void>();

export function emitSidebarRefresh(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeSidebarRefresh(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
