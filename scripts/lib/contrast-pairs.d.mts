export type ContrastKind = "text" | "large-text" | "control" | "focus" | "decorative" | "unsupported";

export type ContrastPair = {
  id: string;
  kind: ContrastKind;
  label: string;
  fg: string;
  bg: string;
  bgAlpha: number | null;
  under: string;
  sample: "text" | "box";
};

export type ContrastMeasure = { ratio: number; min: number | null; status: "pass" | "fail" | "info" };

export const contrastKinds: Record<ContrastKind, { label: string; min: number | null }>;
export function contrastPairs(): ContrastPair[];
export function measurePair(pair: ContrastPair, tokens: Record<string, string>): ContrastMeasure;
