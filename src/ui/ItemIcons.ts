import { type ItemId } from "../core/GameState";

export const ITEM_SVGS: Record<ItemId, string> = {
  // --- MEJA PC ---
  desk_t1: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="8" y="16" width="48" height="5" fill="#b45309" stroke="#78350f" stroke-width="1.5"/>
    <rect x="11" y="21" width="4" height="21" fill="#71717a"/>
    <rect x="49" y="21" width="4" height="21" fill="#71717a"/>
  </svg>`,
  desk_t2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="6" y="14" width="52" height="6" fill="#574131" stroke="#291d15" stroke-width="2"/>
    <rect x="6" y="8" width="4" height="12" fill="#d97706"/>
    <rect x="10" y="20" width="5" height="22" fill="#1e293b"/>
    <rect x="49" y="20" width="5" height="22" fill="#1e293b"/>
  </svg>`,
  desk_t3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="4" y="14" width="56" height="6" fill="#18181b" stroke="#38bdf8" stroke-width="1.5"/>
    <rect x="6" y="19" width="52" height="2" fill="#22d3ee"/>
    <polygon points="10,21 15,21 18,42 13,42" fill="#27272a"/>
    <polygon points="49,21 54,21 51,42 46,42" fill="#27272a"/>
  </svg>`,

  // --- KURSI PC ---
  chair_t1: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="21" y="14" width="22" height="12" rx="2" fill="#2563eb" stroke="#1d4ed8" stroke-width="1.5"/>
    <rect x="20" y="26" width="24" height="5" fill="#3b82f6"/>
    <rect x="22" y="31" width="3" height="11" fill="#71717a"/>
    <rect x="39" y="31" width="3" height="11" fill="#71717a"/>
  </svg>`,
  chair_t2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="20" y="8" width="24" height="18" rx="2" fill="#334155" stroke="#1e293b" stroke-width="2"/>
    <rect x="18" y="26" width="28" height="5" fill="#1e293b"/>
    <rect x="30" y="31" width="4" height="10" fill="#52525b"/>
    <rect x="20" y="40" width="24" height="3" fill="#3f3f46"/>
  </svg>`,
  chair_t3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <polygon points="22,5 42,5 45,26 19,26" fill="#18181b" stroke="#dc2626" stroke-width="2"/>
    <rect x="28" y="8" width="8" height="4" fill="#f59e0b"/>
    <rect x="18" y="26" width="28" height="6" fill="#dc2626"/>
    <rect x="30" y="32" width="4" height="10" fill="#52525b"/>
    <rect x="19" y="40" width="26" height="3" fill="#27272a"/>
  </svg>`,

  // --- PC UNIT ---
  pc_t1: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="21" y="7" width="22" height="35" fill="#d6d3d1" stroke="#78716c" stroke-width="2"/>
    <rect x="24" y="11" width="16" height="4" fill="#a8a29e"/>
    <rect x="24" y="18" width="16" height="4" fill="#a8a29e"/>
    <circle cx="32" cy="34" r="2" fill="#22c55e"/>
  </svg>`,
  pc_t2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="20" y="6" width="24" height="36" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    <rect x="24" y="10" width="16" height="20" fill="#0f172a"/>
    <circle cx="32" cy="18" r="4" stroke="#f59e0b" stroke-width="2" fill="none"/>
    <circle cx="32" cy="36" r="2.5" fill="#38bdf8"/>
  </svg>`,
  pc_t3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="18" y="5" width="28" height="38" fill="#09090b" stroke="#22d3ee" stroke-width="2"/>
    <rect x="22" y="9" width="20" height="24" fill="#18181b"/>
    <rect x="24" y="12" width="16" height="4" fill="#c084fc"/>
    <rect x="24" y="20" width="16" height="4" fill="#38bdf8"/>
    <rect x="24" y="28" width="16" height="3" fill="#4ade80"/>
  </svg>`,

  // --- MONITOR ---
  monitor_t1: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="15" y="7" width="34" height="27" fill="#57534e" stroke="#292524" stroke-width="2"/>
    <rect x="19" y="11" width="26" height="19" fill="#0284c7"/>
    <rect x="28" y="34" width="8" height="6" fill="#44403c"/>
    <rect x="22" y="40" width="20" height="3" fill="#57534e"/>
  </svg>`,
  monitor_t2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="10" y="7" width="44" height="26" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    <rect x="13" y="10" width="38" height="20" fill="#38bdf8"/>
    <rect x="29" y="33" width="6" height="7" fill="#3f3f46"/>
    <rect x="22" y="40" width="20" height="3" fill="#52525b"/>
  </svg>`,
  monitor_t3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="4" y="9" width="56" height="23" rx="2" fill="#09090b" stroke="#22d3ee" stroke-width="2"/>
    <rect x="7" y="12" width="50" height="17" fill="#0ea5e9"/>
    <rect x="28" y="32" width="8" height="8" fill="#27272a"/>
    <polygon points="20,40 44,40 48,43 16,43" fill="#38bdf8"/>
  </svg>`,

  // --- KEYBOARD ---
  keyboard_t1: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="8" y="18" width="48" height="14" rx="1" fill="#d6d3d1" stroke="#78716c" stroke-width="2"/>
    <rect x="12" y="21" width="40" height="3" fill="#78716c"/>
    <rect x="12" y="26" width="40" height="3" fill="#78716c"/>
  </svg>`,
  keyboard_t2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="8" y="18" width="48" height="14" rx="1" fill="#18181b" stroke="#52525b" stroke-width="2"/>
    <rect x="12" y="21" width="40" height="3" fill="#d4d4d8"/>
    <rect x="40" y="26" width="12" height="3" fill="#f59e0b"/>
  </svg>`,
  keyboard_t3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="10" y="18" width="44" height="14" rx="2" fill="#09090b" stroke="#22d3ee" stroke-width="2"/>
    <rect x="14" y="21" width="36" height="3" fill="#c084fc"/>
    <rect x="14" y="26" width="36" height="3" fill="#38bdf8"/>
  </svg>`,

  // --- MOUSE ---
  mouse_t1: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="23" y="11" width="18" height="26" rx="7" fill="#d6d3d1" stroke="#78716c" stroke-width="2"/>
    <line x1="32" y1="11" x2="32" y2="22" stroke="#78716c" stroke-width="2"/>
  </svg>`,
  mouse_t2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="23" y="10" width="18" height="28" rx="7" fill="#18181b" stroke="#f59e0b" stroke-width="2"/>
    <rect x="30.5" y="14" width="3" height="6" fill="#f59e0b"/>
  </svg>`,
  mouse_t3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="23" y="10" width="18" height="28" rx="8" fill="#f8fafc" stroke="#22d3ee" stroke-width="2"/>
    <rect x="30.5" y="14" width="3" height="6" fill="#22d3ee"/>
  </svg>`,

  // --- AKSESORIS ---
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

  // --- CONSOLE SETUP ---
  tv_stand: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="6" y="20" width="52" height="16" fill="#4b382a" stroke="#1c1917" stroke-width="2"/>
    <rect x="10" y="24" width="20" height="8" fill="#18181b"/>
    <rect x="34" y="24" width="20" height="8" fill="#18181b"/>
    <rect x="10" y="36" width="4" height="6" fill="#27272a"/>
    <rect x="50" y="36" width="4" height="6" fill="#27272a"/>
  </svg>`,
  tv_small: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="14" y="10" width="36" height="22" fill="#18181b" stroke="#52525b" stroke-width="2"/>
    <rect x="17" y="13" width="30" height="16" fill="#38bdf8"/>
    <rect x="22" y="34" width="20" height="3" fill="#3f3f46"/>
  </svg>`,
  tv_large: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="5" y="7" width="54" height="27" fill="#09090b" stroke="#f59e0b" stroke-width="2"/>
    <rect x="8" y="10" width="48" height="21" fill="#2563eb"/>
    <rect x="18" y="36" width="28" height="3" fill="#52525b"/>
  </svg>`,
  ps2: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="14" y="16" width="36" height="16" fill="#18181b" stroke="#3f3f46" stroke-width="2"/>
    <line x1="16" y1="24" x2="48" y2="24" stroke="#2563eb" stroke-width="2.5"/>
  </svg>`,
  ps3: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="14" y="14" width="36" height="18" rx="4" fill="#27272a" stroke="#a1a1aa" stroke-width="2"/>
    <line x1="18" y1="20" x2="46" y2="20" stroke="#e4e4e7" stroke-width="1.5"/>
  </svg>`,
  ps4: `<svg viewBox="0 0 64 48" width="56" height="42">
    <polygon points="16,15 50,15 46,31 12,31" fill="#09090b" stroke="#3f3f46" stroke-width="2"/>
    <line x1="15" y1="23" x2="47" y2="23" stroke="#38bdf8" stroke-width="2.5"/>
  </svg>`,
  ps5: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="23" y="6" width="18" height="36" rx="3" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
    <rect x="28" y="8" width="8" height="32" fill="#09090b"/>
    <line x1="27" y1="10" x2="27" y2="34" stroke="#38bdf8" stroke-width="2"/>
    <line x1="37" y1="10" x2="37" y2="34" stroke="#38bdf8" stroke-width="2"/>
  </svg>`,
  sofa_single: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="16" y="12" width="32" height="16" rx="3" fill="#b45309" stroke="#78350f" stroke-width="2"/>
    <rect x="14" y="24" width="36" height="12" rx="2" fill="#d97706"/>
  </svg>`,
  sofa_double: `<svg viewBox="0 0 64 48" width="56" height="42">
    <rect x="6" y="12" width="52" height="16" rx="3" fill="#991b1b" stroke="#450a0a" stroke-width="2"/>
    <rect x="4" y="24" width="56" height="12" rx="2" fill="#dc2626"/>
    <line x1="32" y1="14" x2="32" y2="35" stroke="#7f1d1d" stroke-width="2"/>
  </svg>`,

  // --- ARCADE MACHINES ---
  arcade_classic: `<svg viewBox="0 0 64 48" width="56" height="42">
    <polygon points="20,4 44,4 46,44 18,44" fill="#1d4ed8" stroke="#1e3a8a" stroke-width="2"/>
    <rect x="22" y="6" width="20" height="5" fill="#facc15"/>
    <rect x="22" y="13" width="20" height="12" fill="#09090b"/>
    <rect x="18" y="26" width="28" height="4" fill="#ef4444"/>
  </svg>`,
  arcade_fighter: `<svg viewBox="0 0 64 48" width="56" height="42">
    <polygon points="19,4 45,4 47,44 17,44" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
    <rect x="21" y="6" width="22" height="5" fill="#f97316"/>
    <rect x="21" y="13" width="22" height="12" fill="#18181b"/>
    <rect x="17" y="26" width="30" height="4" fill="#facc15"/>
  </svg>`,
  arcade_rhythm: `<svg viewBox="0 0 64 48" width="56" height="42">
    <polygon points="19,4 45,4 47,44 17,44" fill="#4c1d95" stroke="#22d3ee" stroke-width="2"/>
    <rect x="21" y="6" width="22" height="5" fill="#22d3ee"/>
    <rect x="21" y="13" width="22" height="12" fill="#ec4899"/>
    <rect x="17" y="26" width="30" height="4" fill="#38bdf8"/>
  </svg>`,
};
