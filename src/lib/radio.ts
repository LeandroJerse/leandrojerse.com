/** Index a radio group should move to for a key press, or null when the key is not a radio key. */
export function nextRadioIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case "ArrowRight":
    case "ArrowDown": return (current + 1) % count;
    case "ArrowLeft":
    case "ArrowUp": return (current - 1 + count) % count;
    case "Home": return 0;
    case "End": return count - 1;
    default: return null;
  }
}

/** Keydown handler for a role=radiogroup: selects and focuses the next radio. */
export function radioGroupKeyDown(e: React.KeyboardEvent<HTMLElement>, current: number, count: number, select: (i: number) => void) {
  const next = nextRadioIndex(e.key, current, count);
  if (next === null) return;
  e.preventDefault();
  select(next);
  const radios = e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]');
  radios[next]?.focus();
}
