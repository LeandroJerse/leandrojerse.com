/** Delayed actions that belong to the current room: leaving it, restarting or unmounting cancels them all. */
export interface Schedule { after(ms: number, fn: () => void): void; clear(): void }

export function createSchedule(): Schedule {
  const ids = new Set<ReturnType<typeof setTimeout>>();
  return {
    after(ms, fn) {
      const id = setTimeout(() => { ids.delete(id); fn(); }, ms);
      ids.add(id);
    },
    clear() { ids.forEach(clearTimeout); ids.clear(); },
  };
}
