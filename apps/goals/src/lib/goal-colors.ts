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

const palette = [
  "#e2461d",
  "#2b57e8",
  "#8b4fd6",
  "#0f9c8c",
  "#d99a00",
  "#c2397a",
  "#3f8f3a",
  "#6b7280",
];

export function goalColor(type: string): string {
  const known = knownTypeColors[type];
  if (known) return known;
  let hash = 0;
  for (const char of type.toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return palette[hash % palette.length];
}
