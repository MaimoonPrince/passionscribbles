// Effects take their colours from the CSS tokens (globals.css), never from numbers in their own code.

/** '#FFC928' → [1, 0.788…, 0.157…]; anything unreadable → null. */
export function hexToUnit(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim())
  return m ? [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255] : null
}

/** A palette token's value from the page, as 0–1 channels, e.g. token('sun'). */
export function token(name: string, fallback: [number, number, number] = [1, 1, 1]): [number, number, number] {
  return hexToUnit(getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`)) ?? fallback
}
