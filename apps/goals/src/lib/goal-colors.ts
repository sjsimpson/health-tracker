const knownTypeColors: Record<string, string> = {
  Calories: "#e2461d",
  Protein: "#2b57e8",
  Gym: "#8b4fd6",
  Water: "#0f9c8c",
  Steps: "#d99a00",
  Reading: "#c2397a",
  Sleep: "#6b7280",
  Meditation: "#3f8f3a",
};

const customPalette = [
  "#1f8fd1",
  "#7a7a12",
  "#8b5a2b",
  "#3b3f9e",
  "#d65c86",
  "#4f8a14",
  "#5b7c99",
  "#9e3b3b",
];

export function goalColor(type: string): string {
  const known = knownTypeColors[type];
  if (known) return known;
  let hash = 0;
  for (const char of type.toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return customPalette[hash % customPalette.length];
}
