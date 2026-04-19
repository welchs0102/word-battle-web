let anchorY: number | null = null;

export function setEffectAnchorY(y: number) {
  anchorY = y;
}

export function getEffectAnchorY(): number {
  if (anchorY !== null) return anchorY;
  return window.innerHeight * 0.25;
}
