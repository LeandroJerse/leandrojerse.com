/** Copy text; "fallback" means the caller must show the text for manual copying. */
export async function copyText(text: string): Promise<"copied" | "fallback"> {
  const clip = (globalThis.navigator as Navigator | undefined)?.clipboard;
  if (!clip?.writeText) return "fallback";
  try {
    await clip.writeText(text);
    return "copied";
  } catch {
    return "fallback";
  }
}
