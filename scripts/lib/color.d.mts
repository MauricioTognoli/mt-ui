export function parseOklch(value: string): { L: number; C: number; h: number; alpha: number };
export function toSrgb(value: string): { linear: number[]; alpha: number; inGamut: boolean };
export function contrast(foreground: string, background: string, under?: string): number;
export function withAlpha(value: string, percent: number): string;
export function toHex(value: string): string;
