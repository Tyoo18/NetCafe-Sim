import { type ComponentType } from "../core/GameState";

export const ITEM_SVGS: Record<ComponentType, string> = {
  desk: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="6" y="14" width="52" height="6" fill="#52525b" stroke="#27272a" stroke-width="2"/>
    <rect x="10" y="20" width="5" height="22" fill="#3f3f46"/>
    <rect x="49" y="20" width="5" height="22" fill="#3f3f46"/>
  </svg>`,
  chair: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="20" y="6" width="24" height="20" rx="2" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
    <rect x="18" y="26" width="28" height="6" fill="#b91c1c"/>
    <rect x="30" y="32" width="4" height="10" fill="#52525b"/>
    <rect x="20" y="40" width="24" height="3" fill="#3f3f46"/>
  </svg>`,
  pc: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="20" y="6" width="24" height="36" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    <rect x="24" y="10" width="16" height="20" fill="#27272a"/>
    <circle cx="32" cy="36" r="2.5" fill="#f59e0b"/>
  </svg>`,
  monitor: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="10" y="6" width="44" height="28" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    <rect x="13" y="9" width="38" height="22" fill="#38bdf8"/>
    <rect x="29" y="34" width="6" height="6" fill="#3f3f46"/>
    <rect x="22" y="40" width="20" height="3" fill="#52525b"/>
  </svg>`,
  keyboard: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="8" y="18" width="48" height="14" rx="1" fill="#d4d4d8" stroke="#52525b" stroke-width="2"/>
    <rect x="12" y="21" width="40" height="3" fill="#71717a"/>
    <rect x="12" y="26" width="26" height="3" fill="#71717a"/>
    <rect x="40" y="26" width="12" height="3" fill="#d97706"/>
  </svg>`,
  mouse: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="23" y="10" width="18" height="28" rx="7" fill="#e11d48" stroke="#881337" stroke-width="2"/>
    <line x1="32" y1="10" x2="32" y2="22" stroke="#881337" stroke-width="2"/>
    <rect x="30.5" y="14" width="3" height="5" fill="#f4f4f5"/>
  </svg>`,
  headset: `<svg viewBox="0 0 64 48" width="56" height="42">
    <path d="M16 28 A16 16 0 0 1 48 28" fill="none" stroke="#9333ea" stroke-width="4"/>
    <rect x="12" y="24" width="7" height="14" rx="2" fill="#581c87"/>
    <rect x="45" y="24" width="7" height="14" rx="2" fill="#581c87"/>
  </svg>`,
  fan: `<svg viewBox="0 0 64 48" width="56" height="42">
    <circle cx="32" cy="22" r="14" fill="#27272a" stroke="#0891b2" stroke-width="2.5"/>
    <circle cx="32" cy="22" r="4" fill="#22d3ee"/>
    <rect x="24" y="37" width="16" height="4" fill="#52525b"/>
  </svg>`,
};
