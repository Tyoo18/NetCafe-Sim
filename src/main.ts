import "./style.css";
import * as THREE from "three";
import {
  ALL_ITEM_IDS,
  GameState,
  ITEM_CATALOG,
  SMALL_ITEMS,
  type StationKind,
} from "./core/GameState";
import { NPCManager, type PaymentEvent } from "./core/NPCManager";
import { SoundManager } from "./core/SoundManager";
import { ITEM_SVGS } from "./ui/ItemIcons";
import { SceneManager } from "./world/SceneManager";
import { RoomBuilder } from "./world/RoomBuilder";
import { PCBatchRenderer } from "./world/PCBatchRenderer";
import { HandAndBoxRenderer } from "./world/HandAndBoxRenderer";
import { NPCRenderer } from "./world/NPCRenderer";
import { DebugPanel } from "./debug/DebugPanel";

const canvas = document.getElementById("game-canvas") as HTMLCanvasElement;
const pauseOverlay = document.getElementById("pause-overlay")!;
const resumeBtn = document.getElementById("resume-btn")!;
const pauseSaveBtn = document.getElementById("pause-save-btn")!;
const pauseNewBtn = document.getElementById("pause-new-btn")!;
const pauseFeedbackEl = document.getElementById("pause-feedback")!;
const crosshair = document.getElementById("crosshair")!;
const actionPrompt = document.getElementById("action-prompt")!;
const paymentToastsEl = document.getElementById("payment-toasts")!;
const shopBadgeEl = document.getElementById("shop-badge")!;
const moneyEl = document.getElementById("money")!;
const pcCountEl = document.getElementById("pc-count")!;
const npcCountEl = document.getElementById("npc-count")!;
const inspectEl = document.getElementById("inspect-box")!;
const hotbarEl = document.getElementById("hotbar")!;
const handIndicatorEl = document.getElementById("hand-indicator")!;

const opDesktopEl = document.getElementById("op-desktop")!;
const osDesktopAreaEl = document.getElementById("os-desktop-area")!;
const osStartBtn = document.getElementById("os-start-btn")!;
const osStartMenu = document.getElementById("os-start-menu")!;
const smExitPcBtn = document.getElementById("sm-exit-pc")!;
const osTaskTabsEl = document.getElementById("os-task-tabs")!;
const osToastEl = document.getElementById("os-toast")!;
const trayShopStatusEl = document.getElementById("tray-shop-status")!;
const trayMoneyEl = document.getElementById("tray-money")!;
const osClockEl = document.getElementById("os-clock")!;

const osShopMoneyEl = document.getElementById("os-shop-money")!;
const mgrStatusDescEl = document.getElementById("mgr-status-desc")!;
const mgrToggleShopBtn = document.getElementById("mgr-toggle-shop")!;
const mgrWorkCountEl = document.getElementById("mgr-work-count")!;
const mgrActiveCountEl = document.getElementById("mgr-active-count")!;
const mgrServedCountEl = document.getElementById("mgr-served-count")!;
const mgrStationListEl = document.getElementById("mgr-station-list")!;
const catalogGrid = document.getElementById("catalog-grid")!;
const finBalanceEl = document.getElementById("fin-balance")!;
const finTxCountEl = document.getElementById("fin-tx-count")!;
const finTxListEl = document.getElementById("fin-tx-list")!;

const state = new GameState();
const npcMgr = new NPCManager();
const sound = new SoundManager();
const sceneMgr = new SceneManager(canvas, pauseOverlay, resumeBtn, crosshair);
const room = new RoomBuilder(sceneMgr.scene, state);
room.setAtmosphere(sceneMgr.currentAtmosphere);
const pcRenderer = new PCBatchRenderer(sceneMgr.scene);
const handBoxRenderer = new HandAndBoxRenderer(sceneMgr.scene, sceneMgr.camera);
const npcRenderer = new NPCRenderer(sceneMgr.scene);
const debug = new DebugPanel(state, npcMgr);

let confirmResetArmed = false;
let confirmResetTimer: number | undefined;
let shopFilter: "all" | StationKind = "all";

pauseSaveBtn.addEventListener("click", () => {
  state.saveToStorage();
  pauseFeedbackEl.style.color = "#4ade80";
  pauseFeedbackEl.textContent = "Progres game berhasil disimpan!";
});

pauseNewBtn.addEventListener("click", () => {
  if (!confirmResetArmed) {
    confirmResetArmed = true;
    pauseFeedbackEl.style.color = "#fbbf24";
    pauseFeedbackEl.textContent =
      "Klik NEW GAME sekali lagi dalam 4 detik untuk reset dari nol!";
    window.clearTimeout(confirmResetTimer);
    confirmResetTimer = window.setTimeout(() => {
      confirmResetArmed = false;
      pauseFeedbackEl.textContent = "";
    }, 4000);
    return;
  }

  state.resetAllData();
  window.location.reload();
});

const maxStations = state.getMaxStations();
let feedbackTimer = 0;

function showFeedback(text: string) {
  inspectEl.textContent = text;
  feedbackTimer = 2.6;
}

function showOsToast(text: string) {
  osToastEl.textContent = text;
}

// --- WINDOW MANAGER UNTUK WARNET OS ---
const WIN_TITLES: Record<string, string> = {
  "win-manager": "Warnet Manager",
  "win-shop": "Toko Komponen",
  "win-finance": "Catatan Kas",
  "win-help": "Info Sistem",
};

let topZIndex = 10;
const openWindows = new Set<string>(["win-manager"]);
const minimizedWindows = new Set<string>();
let activeWinId: string | null = "win-manager";

function syncTaskbarTabs() {
  osTaskTabsEl.innerHTML = "";
  openWindows.forEach((winId) => {
    const tab = document.createElement("button");
    const isFocused = activeWinId === winId && !minimizedWindows.has(winId);
    tab.className = `task-tab ${isFocused ? "active" : ""}`;
    tab.textContent = WIN_TITLES[winId] ?? winId;
    tab.onclick = () => {
      const el = document.getElementById(winId)!;
      if (minimizedWindows.has(winId)) {
        minimizedWindows.delete(winId);
        el.classList.remove("hidden");
        focusWindow(winId);
      } else if (activeWinId === winId) {
        minimizedWindows.add(winId);
        el.classList.add("hidden");
        activeWinId = null;
        syncTaskbarTabs();
      } else {
        focusWindow(winId);
      }
    };
    osTaskTabsEl.appendChild(tab);
  });
}

function focusWindow(winId: string) {
  const el = document.getElementById(winId);
  if (!el) return;
  openWindows.add(winId);
  minimizedWindows.delete(winId);
  el.classList.remove("hidden");
  topZIndex += 1;
  el.style.zIndex = String(topZIndex);
  activeWinId = winId;
  osStartMenu.classList.add("hidden");
  syncTaskbarTabs();
}

function closeWindow(winId: string) {
  const el = document.getElementById(winId);
  if (!el) return;
  el.classList.add("hidden");
  openWindows.delete(winId);
  minimizedWindows.delete(winId);
  if (activeWinId === winId) activeWinId = null;
  syncTaskbarTabs();
}

document.querySelectorAll<HTMLElement>(".os-win").forEach((winEl) => {
  winEl.addEventListener("mousedown", () => focusWindow(winEl.id));
});

document.querySelectorAll<HTMLElement>("[data-open-win]").forEach((btn) => {
  btn.addEventListener("click", () => focusWindow(btn.dataset.openWin!));
});

document.querySelectorAll<HTMLElement>("[data-close-win]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeWindow(btn.dataset.closeWin!);
  });
});

document.querySelectorAll<HTMLElement>("[data-min-win]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const id = btn.dataset.minWin!;
    document.getElementById(id)?.classList.add("hidden");
    minimizedWindows.add(id);
    if (activeWinId === id) activeWinId = null;
    syncTaskbarTabs();
  });
});

document.querySelectorAll<HTMLElement>("[data-max-win]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const id = btn.dataset.maxWin!;
    const el = document.getElementById(id);
    if (el) {
      el.classList.toggle("maximized");
      focusWindow(id);
    }
  });
});

let dragState: { el: HTMLElement; offsetX: number; offsetY: number } | null =
  null;

document.querySelectorAll<HTMLElement>("[data-drag-win]").forEach((header) => {
  header.addEventListener("mousedown", (e) => {
    const id = header.dataset.dragWin!;
    const el = document.getElementById(id);
    if (!el || el.classList.contains("maximized")) return;
    focusWindow(id);
    dragState = {
      el,
      offsetX: e.clientX - el.offsetLeft,
      offsetY: e.clientY - el.offsetTop,
    };
  });
});

window.addEventListener("mousemove", (e) => {
  if (!dragState) return;
  const maxX = Math.max(
    0,
    osDesktopAreaEl.clientWidth - dragState.el.offsetWidth,
  );
  const maxY = Math.max(
    0,
    osDesktopAreaEl.clientHeight - dragState.el.offsetHeight,
  );
  dragState.el.style.left = `${Math.max(0, Math.min(maxX, e.clientX - dragState.offsetX))}px`;
  dragState.el.style.top = `${Math.max(0, Math.min(maxY, e.clientY - dragState.offsetY))}px`;
});

window.addEventListener("mouseup", () => {
  dragState = null;
});

osStartBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  osStartMenu.classList.toggle("hidden");
});

osDesktopAreaEl.addEventListener("click", (e) => {
  if (e.target === osDesktopAreaEl) osStartMenu.classList.add("hidden");
});

function closeOpComputer() {
  osStartMenu.classList.add("hidden");
  opDesktopEl.classList.add("hidden");
  sceneMgr.exitComputerFocus();
}

smExitPcBtn.addEventListener("click", closeOpComputer);

mgrToggleShopBtn.addEventListener("click", () => {
  const open = state.toggleShopOpen();
  showOsToast(open ? "Warnet dibuka untuk pelanggan!" : "Warnet ditutup.");
});

function triggerPaymentNotification(ev: PaymentEvent) {
  sound.playKaChing();
  showFeedback(
    `+$${ev.amount} — Pelanggan (${ev.activityLabel}) bayar di kasir!`,
  );

  const card = document.createElement("div");
  card.className = "pay-toast";
  card.innerHTML = `
    <div class="pay-toast-top">
      <span>+$${ev.amount} PEMBAYARAN MASUK</span>
      <span>KASIR OP</span>
    </div>
    <div class="pay-toast-sub">${ev.activityLabel} • Durasi ${ev.durationSec} detik</div>
  `;
  paymentToastsEl.appendChild(card);

  while (paymentToastsEl.children.length > 4) {
    paymentToastsEl.firstChild?.remove();
  }

  setTimeout(() => {
    card.classList.add("fade-out");
    setTimeout(() => card.remove(), 320);
  }, 3200);
}

function renderShopCards() {
  let filterBar = document.getElementById("shop-filter-bar");
  if (!filterBar && catalogGrid.parentElement) {
    filterBar = document.createElement("div");
    filterBar.id = "shop-filter-bar";
    filterBar.style.cssText =
      "display:flex; gap:6px; margin-bottom:10px; flex-wrap:wrap;";
    catalogGrid.parentElement.insertBefore(filterBar, catalogGrid);
  }

  if (filterBar) {
    const tabs: Array<{ id: "all" | StationKind; label: string }> = [
      { id: "all", label: "Semua Item" },
      { id: "pc", label: "PC & Meja (T1–T3)" },
      { id: "console", label: "Console & TV (PS2–5)" },
      { id: "arcade", label: "Mesin Arcade" },
    ];
    filterBar.innerHTML = "";
    for (const t of tabs) {
      const btn = document.createElement("button");
      const active = shopFilter === t.id;
      btn.textContent = t.label;
      btn.style.cssText = `padding:5px 10px; font-size:11px; font-weight:700; border-radius:4px; cursor:pointer; border:1px solid ${active ? "#f59e0b" : "#44403c"}; background:${active ? "#f59e0b" : "#1c1917"}; color:${active ? "#09090b" : "#e7e5e4"};`;
      btn.onclick = () => {
        shopFilter = t.id;
        renderShopCards();
      };
      filterBar.appendChild(btn);
    }
  }

  catalogGrid.innerHTML = "";
  ALL_ITEM_IDS.filter(
    (id) => shopFilter === "all" || ITEM_CATALOG[id].stationKind === shopFilter,
  ).forEach((key) => {
    const info = ITEM_CATALOG[key];
    const isSmall = SMALL_ITEMS.has(key);
    const sizeLabel = info.footprint
      ? ` • ${(info.footprint.w * state.cellSize).toFixed(1)}×${(info.footprint.d * state.cellSize).toFixed(1)}m`
      : "";
    const tierBadge =
      info.stationKind === "console" && info.category === "console"
        ? ` • +$${info.rateBonus}/sesi`
        : info.stationKind === "arcade"
          ? ` • Arcade +$${info.rateBonus}${sizeLabel}`
          : info.optional
            ? ` • Bonus +$${info.rateBonus}`
            : ` • Tier ${info.tier}${sizeLabel}`;

    const card = document.createElement("button");
    card.className = "cat-card";
    card.innerHTML = `
      <div class="thumb">${ITEM_SVGS[key]}</div>
      <div class="name">${info.label}</div>
      <div class="tag">${isSmall ? "Tas" : "Angkat"}${tierBadge}</div>
      <div class="buy-price">Beli $${info.price}</div>
    `;
    card.onclick = () => {
      const res = state.buyBox(key);
      if (!res.ok) {
        showOsToast(res.reason!);
      } else {
        showOsToast(
          `Paket [${info.label}] dikirim kurir ke teras depan warnet!`,
        );
      }
    };
    catalogGrid.appendChild(card);
  });
}

function renderWarnetOSData() {
  const moneyStr = `$${state.money.toLocaleString()}`;
  trayMoneyEl.textContent = moneyStr;
  osShopMoneyEl.textContent = moneyStr;
  finBalanceEl.textContent = moneyStr;

  trayShopStatusEl.textContent = state.isShopOpen ? "ONLINE" : "TUTUP";
  trayShopStatusEl.className = `tray-pill ${state.isShopOpen ? "open" : "closed"}`;

  let activeSeatedCount = 0;
  state.occupiedStations.forEach((list) => {
    for (const s of list) {
      if (s.isSeated) activeSeatedCount++;
    }
  });

  mgrWorkCountEl.textContent = `${state.getOperationalCount()} / ${maxStations}`;
  mgrActiveCountEl.textContent = String(activeSeatedCount);
  mgrServedCountEl.textContent = String(state.customersServed);

  if (state.isShopOpen) {
    mgrStatusDescEl.textContent =
      "Warnet BUKA — pelanggan otomatis masuk mencari unit kosong";
    mgrToggleShopBtn.textContent = "TUTUP WARNET";
    mgrToggleShopBtn.classList.add("is-open");
  } else {
    mgrStatusDescEl.textContent =
      "Warnet TUTUP — pelanggan baru tidak akan masuk";
    mgrToggleShopBtn.textContent = "BUKA WARNET";
    mgrToggleShopBtn.classList.remove("is-open");
  }

  mgrStationListEl.innerHTML = "";
  if (state.stations.size === 0) {
    mgrStationListEl.innerHTML =
      '<div class="mgr-row" style="color:#a8a29e">Belum ada unit terpasang. Buka Toko Komponen untuk membeli perangkat.</div>';
  } else {
    let idx = 1;
    state.stations.forEach((st, key) => {
      const row = document.createElement("div");
      row.className = "mgr-row";
      const sessions = state.occupiedStations.get(key) ?? [];
      const activeList = sessions.filter((s) => s.isSeated);
      const isWork = state.isOperational(st);
      const bonus = state.getStationBonus(key);
      const unitTag =
        st.kind === "arcade" ? "ARC" : st.kind === "console" ? "PS" : "PC";
      const summary = state.getStationSummaryLabel(st);

      let statusHtml = "";
      if (activeList.length > 0) {
        const desc = activeList
          .map((s) => `${s.activityLabel} (${s.remaining}d • $${s.bill})`)
          .join(" + ");
        statusHtml = `<span class="st-status busy">${desc}</span>`;
      } else if (isWork) {
        statusHtml = `<span class="st-status work">READY • +$${bonus} Tarif</span>`;
      } else {
        const miss = state.getMissingItems(st).join(", ");
        statusHtml = `<span class="st-status warn">KURANG: ${miss}</span>`;
      }

      row.innerHTML = `
        <span><strong>${unitTag}-${String(idx++).padStart(2, "0")}</strong> [${summary}] <small style="color:#78716c">(Lt.${(st.floor ?? 0) + 1} • ${st.gx},${st.gz})</small></span>
        ${statusHtml}
      `;
      mgrStationListEl.appendChild(row);
    });
  }

  finTxCountEl.textContent = String(state.transactions.length);
  finTxListEl.innerHTML = "";
  if (state.transactions.length === 0) {
    finTxListEl.innerHTML =
      '<div class="mgr-row" style="color:#a8a29e">Belum ada riwayat transaksi.</div>';
  } else {
    for (const tx of state.transactions) {
      const row = document.createElement("div");
      row.className = "mgr-row";
      const isIncome = tx.amount >= 0;
      row.innerHTML = `
        <span><small style="color:#78716c">[${tx.time}]</small> ${tx.label}</span>
        <span style="font-weight:700; color:${isIncome ? "#4ade80" : "#f87171"}">
          ${isIncome ? `+$${tx.amount}` : `-$${Math.abs(tx.amount)}`}
        </span>
      `;
      finTxListEl.appendChild(row);
    }
  }
}

function renderHotbar() {
  const held = state.getActiveHandItem();
  const rotDeg = state.placementRotation * 90;

  if (state.carriedLargeItem) {
    handIndicatorEl.classList.remove("hidden");
    handIndicatorEl.textContent = `MENGANGKAT: ${ITEM_CATALOG[state.carriedLargeItem].label.toUpperCase()} (${rotDeg}°) — [Klik] Pasang | [R] Putar | [G] Drop`;
  } else if (held) {
    handIndicatorEl.classList.remove("hidden");
    handIndicatorEl.textContent = `MEMEGANG: ${ITEM_CATALOG[held].label.toUpperCase()} — [Klik] Pasang | [G] Drop`;
  } else {
    handIndicatorEl.classList.add("hidden");
  }

  hotbarEl.innerHTML = "";
  for (let i = 0; i < state.maxInventory; i++) {
    const item = state.inventory[i];
    const isSelected = !state.carriedLargeItem && state.activeSlot === i;
    const slot = document.createElement("div");
    slot.className = `slot-box ${isSelected ? "active" : ""}`;
    slot.innerHTML = `
      <span class="slot-num">${i + 1}</span>
      ${
        item
          ? `${ITEM_SVGS[item]}<span class="slot-label">${ITEM_CATALOG[item].label}</span>`
          : `<span class="slot-label" style="opacity:0.3">Kosong</span>`
      }
    `;
    hotbarEl.appendChild(slot);
  }
}

function refreshAll() {
  pcRenderer.sync(state);
  handBoxRenderer.sync(state);
  room.syncShopSign(state.isShopOpen);
  renderHotbar();
  renderWarnetOSData();

  shopBadgeEl.textContent = state.isShopOpen ? "WARNET BUKA" : "WARNET TUTUP";
  shopBadgeEl.className = `badge ${state.isShopOpen ? "open" : "closed"}`;
  moneyEl.textContent = `$${state.money.toLocaleString()}`;
  pcCountEl.textContent = `${state.getOperationalCount()} / ${maxStations}`;
  npcCountEl.textContent = String(npcMgr.customers.length);
}

state.subscribe(refreshAll);
renderShopCards();
syncTaskbarTabs();
refreshAll();

function getFrontDropPoint(): { x: number; z: number } {
  const dir = new THREE.Vector3();
  sceneMgr.camera.getWorldDirection(dir);
  dir.y = 0;
  if (dir.lengthSq() < 0.001) dir.set(0, 0, -1);
  dir.normalize();
  return {
    x: sceneMgr.camera.position.x + dir.x * 1.1,
    z: sceneMgr.camera.position.z + dir.z * 1.1,
  };
}

const raycaster = new THREE.Raycaster();
raycaster.far = 4.5;
const centerScreen = new THREE.Vector2(0, 0);

let isTargetingDoorSign = false;
let isTargetingOpDesk = false;
let targetedBoxId: string | null = null;
let targetedGroundId: string | null = null;
let hoveredTarget: {
  floor: number;
  cursorGx: number;
  cursorGz: number;
  anchorGx: number;
  anchorGz: number;
  targetStationKey: string | null;
} | null = null;

function setPrompt(text: string | null) {
  if (!text) {
    actionPrompt.classList.add("hidden");
  } else {
    actionPrompt.textContent = text;
    actionPrompt.classList.remove("hidden");
  }
}

function updateTarget(delta: number) {
  if (feedbackTimer > 0) feedbackTimer -= delta;

  if (!sceneMgr.controls.isLocked) {
    room.hideHover();
    setPrompt(null);
    isTargetingDoorSign = false;
    isTargetingOpDesk = false;
    targetedBoxId = null;
    targetedGroundId = null;
    hoveredTarget = null;
    return;
  }

  raycaster.setFromCamera(centerScreen, sceneMgr.camera);

  const wallHits = raycaster.intersectObjects(room.sightBlockers, true);
  const maxReachDist =
    wallHits.length > 0 ? wallHits[0].distance : raycaster.far;

  const signHits = raycaster.intersectObjects(
    room.doorSignGroup.children,
    true,
  );
  if (signHits.length > 0) {
    isTargetingDoorSign = true;
    isTargetingOpDesk = false;
    targetedBoxId = null;
    targetedGroundId = null;
    hoveredTarget = null;
    room.hideHover();
    setPrompt(
      state.isShopOpen
        ? "[E] / Klik — Balik Papan ke CLOSED (Tutup Warnet)"
        : "[E] / Klik — Balik Papan ke OPEN (Buka Warnet)",
    );
    if (feedbackTimer <= 0) {
      inspectEl.textContent = `Papan Pintu — Status saat ini: ${state.isShopOpen ? "OPEN / BUKA" : "CLOSED / TUTUP"}`;
    }
    return;
  }
  isTargetingDoorSign = false;

  const opHits = raycaster.intersectObjects(
    room.opCounterGroup?.children ?? [],
    false,
  );
  if (opHits.length > 0) {
    isTargetingOpDesk = true;
    targetedBoxId = null;
    targetedGroundId = null;
    hoveredTarget = null;
    room.hideHover();
    setPrompt("[E] / Klik — Gunakan Komputer OP (WarnetOS)");
    if (feedbackTimer <= 0) {
      inspectEl.textContent = `Meja OP — Pelanggan dilayani: ${state.customersServed}`;
    }
    return;
  }
  isTargetingOpDesk = false;

  const hitBox = handBoxRenderer.findTargetedBox(raycaster, state);
  if (
    hitBox &&
    sceneMgr.camera.position.distanceTo(
      new THREE.Vector3(hitBox.x, (hitBox.floor ?? 0) * 3.5 + 0.25, hitBox.z),
    ) <=
      maxReachDist + 0.08
  ) {
    targetedBoxId = hitBox.id;
    targetedGroundId = null;
    hoveredTarget = null;
    room.hideHover();
    const label = ITEM_CATALOG[hitBox.item].label;
    setPrompt(`[E] / Klik — Buka Dus (${label})`);
    if (feedbackTimer <= 0) inspectEl.textContent = `Kardus berisi: ${label}`;
    return;
  }
  targetedBoxId = null;

  let hitGround = handBoxRenderer.findTargetedGroundItem(raycaster);
  const floorHits = raycaster.intersectObjects(room.floorMeshes);
  const floorHit = floorHits.length > 0 ? floorHits[0] : null;
  const floorPt = floorHit ? floorHit.point : null;
  const hitFloor = floorPt && floorPt.y > 2.0 ? 1 : 0;

  if (!hitGround && floorPt) {
    let bestDist = 0.38;
    for (const g of state.groundItems) {
      if ((g.floor ?? 0) !== hitFloor) continue;
      const d = Math.hypot(g.x - floorPt.x, g.z - floorPt.z);
      if (d < bestDist) {
        bestDist = d;
        hitGround = g;
      }
    }
  }

  if (
    hitGround &&
    sceneMgr.camera.position.distanceTo(
      new THREE.Vector3(
        hitGround.x,
        (hitGround.floor ?? 0) * 3.5 + 0.15,
        hitGround.z,
      ),
    ) >
      maxReachDist + 0.08
  ) {
    hitGround = null;
  }

  if (hitGround) {
    targetedGroundId = hitGround.id;
    hoveredTarget = null;
    room.hideHover();
    const label = ITEM_CATALOG[hitGround.item].label;
    setPrompt(`[E] / Klik — Ambil ${label}`);
    if (feedbackTimer <= 0)
      inspectEl.textContent = `Barang di lantai: ${label}`;
    return;
  }
  targetedGroundId = null;

  if (floorPt && floorHit!.distance <= maxReachDist + 0.05) {
    const cursorCell = state.worldToGrid(floorPt.x, floorPt.z);
    const preview = state.getPlacementPreview(hitFloor, floorPt.x, floorPt.z);

    if (preview) {
      hoveredTarget = {
        floor: hitFloor,
        cursorGx: cursorCell.gx,
        cursorGz: cursorCell.gz,
        anchorGx: preview.anchorGx,
        anchorGz: preview.anchorGz,
        targetStationKey: preview.targetStationKey,
      };

      const heldItem = state.getActiveHandItem();
      const st = preview.targetStationKey
        ? state.stations.get(preview.targetStationKey)
        : undefined;

      if (heldItem) {
        const check = state.canPlaceActiveItem(
          hitFloor,
          preview.anchorGx,
          preview.anchorGz,
          preview.targetStationKey,
        );
        room.updateHover(
          hitFloor,
          preview.centerX,
          preview.centerZ,
          check.ok,
          preview.rot,
          preview.footprint.w * state.cellSize,
          preview.footprint.d * state.cellSize,
        );
        const actionVerb = check.isSwap ? "Tukar/Upgrade" : "Pasang";
        setPrompt(
          check.ok
            ? `[Klik] ${actionVerb} ${ITEM_CATALOG[heldItem].label}  |  [R] Putar  |  [G] Drop`
            : `${check.reason}  |  [G] Drop`,
        );
        if (feedbackTimer <= 0) {
          inspectEl.textContent = check.ok
            ? `Siap ${actionVerb.toLowerCase()} ${ITEM_CATALOG[heldItem].label} (${preview.rot * 90}°)`
            : check.reason!;
        }
      } else {
        room.hideHover();
        const sessions = preview.targetStationKey
          ? (state.occupiedStations.get(preview.targetStationKey) ?? [])
          : [];
        const activeList = sessions.filter((s) => s.isSeated);

        if (
          !st &&
          state.isReservedCell(hitFloor, cursorCell.gx, cursorCell.gz)
        ) {
          setPrompt(null);
          if (feedbackTimer <= 0)
            inspectEl.textContent = "Area Tangga, Booth OP & Pintu Masuk";
        } else if (!st) {
          setPrompt(null);
          if (feedbackTimer <= 0) {
            inspectEl.textContent =
              "Lantai Kosong (Sub-Grid 0.5m) — Beli perangkat di Komputer OP";
          }
        } else if (activeList.length > 0) {
          setPrompt(null);
          if (feedbackTimer <= 0) {
            const desc = activeList
              .map((s) => `${s.activityLabel} (${s.remaining}d • $${s.bill})`)
              .join(" + ");
            inspectEl.textContent = `Dipakai: ${desc}`;
          }
        } else if (state.isOperational(st)) {
          setPrompt("[R] Putar Setup  |  [F] Lepas Komponen");
          if (feedbackTimer <= 0) {
            const bonus = state.getStationBonus(preview.targetStationKey!);
            const summary = state.getStationSummaryLabel(st);
            inspectEl.textContent = `${summary} Siap Pakai (${(st.rot ?? 0) * 90}°) — Bonus Tarif: +$${bonus}`;
          }
        } else {
          const missing = state.getMissingItems(st).join(", ");
          setPrompt("[R] Putar Setup  |  [F] Lepas Komponen");
          if (feedbackTimer <= 0)
            inspectEl.textContent = `Kurang wajib: [${missing}]`;
        }
      }
      return;
    }
  }

  hoveredTarget = null;
  room.hideHover();
  setPrompt(state.getActiveHandItem() ? "[R] Putar  |  [G] Drop Barang" : null);
  if (feedbackTimer <= 0) {
    inspectEl.textContent =
      "Arahkan crosshair ke Meja OP, paket, atau lantai...";
  }
}

function handlePrimaryAction() {
  sound.unlock();
  if (!sceneMgr.controls.isLocked) return;

  if (isTargetingDoorSign) {
    sound.playSignFlip();
    const open = state.toggleShopOpen();
    showFeedback(
      open
        ? "Papan dibalik ke OPEN — Warnet BUKA!"
        : "Papan dibalik ke CLOSED — Warnet TUTUP!",
    );
    return;
  }

  if (isTargetingOpDesk) {
    showOsToast("");
    sceneMgr.enterComputerFocus(() => {
      opDesktopEl.classList.remove("hidden");
      renderWarnetOSData();
      syncTaskbarTabs();
    });
    return;
  }

  if (targetedBoxId) {
    const res = state.openBox(targetedBoxId);
    showFeedback(res.msg);
    return;
  }

  if (targetedGroundId) {
    const res = state.pickupGroundItem(targetedGroundId);
    showFeedback(res.msg);
    return;
  }

  if (hoveredTarget) {
    const item = state.getActiveHandItem();
    if (!item) return;
    const drop = getFrontDropPoint();
    const res = state.placeActiveItem(
      hoveredTarget.floor,
      hoveredTarget.anchorGx,
      hoveredTarget.anchorGz,
      hoveredTarget.targetStationKey,
      drop.x,
      drop.z,
    );
    if (res.ok) {
      if (res.swappedItem) {
        showFeedback(
          `Upgrade ke ${ITEM_CATALOG[item].label} (melepas ${ITEM_CATALOG[res.swappedItem].label})`,
        );
      } else {
        showFeedback(`Terpasang: ${ITEM_CATALOG[item].label}`);
      }
    } else {
      const check = state.canPlaceActiveItem(
        hoveredTarget.floor,
        hoveredTarget.anchorGx,
        hoveredTarget.anchorGz,
        hoveredTarget.targetStationKey,
      );
      if (check.reason) showFeedback(check.reason);
    }
  }
}

window.addEventListener("mousedown", (e) => {
  if (e.button === 0) handlePrimaryAction();
});

window.addEventListener("keydown", (e) => {
  sound.unlock();

  if (sceneMgr.isComputerMode) {
    if (e.code === "Escape") closeOpComputer();
    return;
  }

  const slotIdx = Number(e.key) - 1;
  if (slotIdx >= 0 && slotIdx < state.maxInventory) {
    state.setActiveSlot(slotIdx);
    return;
  }

  if (e.code === "KeyC") {
    sceneMgr.setCursorMode(!sceneMgr.isCursorMode);
    return;
  }

  if (!sceneMgr.controls.isLocked) return;

  if (e.code === "KeyE") {
    handlePrimaryAction();
    return;
  }

  if (e.code === "KeyR") {
    if (!state.getActiveHandItem() && hoveredTarget?.targetStationKey) {
      const res = state.rotateExistingStation(
        hoveredTarget.floor,
        hoveredTarget.cursorGx,
        hoveredTarget.cursorGz,
      );
      showFeedback(res.msg);
    } else {
      const deg = state.rotatePlacement();
      showFeedback(`Arah penempatan: ${deg}°`);
    }
    return;
  }

  if (e.code === "KeyG") {
    const drop = getFrontDropPoint();
    const res = state.dropHeldItem(sceneMgr.getPlayerFloor(), drop.x, drop.z);
    showFeedback(res.msg);
    return;
  }

  if (e.code === "KeyF" && hoveredTarget?.targetStationKey) {
    const drop = getFrontDropPoint();
    const res = state.pickupFromStation(
      hoveredTarget.floor,
      hoveredTarget.cursorGx,
      hoveredTarget.cursorGz,
      drop.x,
      drop.z,
    );
    showFeedback(res.msg);
  }
});

setInterval(() => {
  pcRenderer.tickScreenAnimation();
  const now = new Date();
  osClockEl.textContent = now.toTimeString().slice(0, 5);
  if (!opDesktopEl.classList.contains("hidden")) {
    renderWarnetOSData();
  }
}, 350);

const clock = new THREE.Clock();

function animate() {
  debug.stats.begin();

  const delta = Math.min(clock.getDelta(), 0.05);
  room.updateAnimations(delta);
  sceneMgr.updateMovement(delta, state, room.colliders);
  handBoxRenderer.updateBob(clock.elapsedTime, sceneMgr.isMoving);

  npcMgr.update(delta, state, (ev) => {
    triggerPaymentNotification(ev);
  });
  npcRenderer.sync(npcMgr.customers);

  updateTarget(delta);
  sceneMgr.render();
  debug.updateMetrics(sceneMgr);

  debug.stats.end();
  requestAnimationFrame(animate);
}

animate();
