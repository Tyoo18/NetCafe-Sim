import GUI from "lil-gui";
import Stats from "stats.js";
import { GameState } from "../core/GameState";
import { NPCManager } from "../core/NPCManager";
import { SceneManager } from "../world/SceneManager";

export class DebugPanel {
  public stats: Stats;
  private drawCallsEl = document.getElementById("draw-calls")!;

  constructor(state: GameState, npcMgr: NPCManager) {
    this.stats = new Stats();
    this.stats.showPanel(0);
    document.body.appendChild(this.stats.dom);

    const gui = new GUI({ title: "Benchmark & Save Test" });

    const actions = {
      spawnCustomer: () => {
        if (!state.isShopOpen) state.toggleShopOpen();
        npcMgr.spawnCustomer(state);
      },
      spawn15Customers: () => {
        if (!state.isShopOpen) state.toggleShopOpen();
        for (let i = 0; i < 15; i++) npcMgr.spawnCustomer(state);
      },
      spawnAllComplete: () =>
        state.forceSpawnSetups(state.getMaxStations(), false),
      clearAll: () => {
        npcMgr.clearAll(state);
        state.clearAll();
      },
      addMoney: () => {
        state.money += 10000;
        state.saveToStorage();
        state.notify();
      },
      reloadBrowser: () => {
        state.saveToStorage();
        window.location.reload();
      },
    };

    gui.add(actions, "spawnCustomer").name("Spawn 1 Pelanggan");
    gui.add(actions, "spawn15Customers").name("Spawn 15 Pelanggan");
    gui
      .add(actions, "spawnAllComplete")
      .name(`Spawn ${state.getMaxStations()} Setup Lengkap (2 Lt)`);
    gui.add(actions, "clearAll").name("Kosongkan Ruangan");
    gui.add(actions, "addMoney").name("Tambah Saldo +$10,000");
    gui.add(actions, "reloadBrowser").name("Save & Reload Halaman (F5)");
  }

  public updateMetrics(sceneMgr: SceneManager) {
    this.drawCallsEl.textContent = String(sceneMgr.renderer.info.render.calls);
  }
}
