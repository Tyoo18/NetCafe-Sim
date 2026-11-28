# NetCafe Sim

A 3D first-person internet café (_warnet_) management and simulation game running directly in the browser. Set up PC stations inside a two-story shophouse (_ruko_), unbox hardware, manage operations, and serve autonomous customers.

## Features

- **3D Shophouse Environment:** Two-story café layout with day/night atmosphere and batched instanced rendering for stations and characters.
- **Station Building & Unboxing:** Carry delivery boxes, unbox components, and arrange PC setups across the café.
- **Autonomous Customer AI:** Grid-based pathfinding, station occupancy, activity animations, and cashier payment loops.
- **Café Management Loop:** Track balance, manage operating status, and expand station capacity.

## Tech Stack

- **3D Rendering:** Three.js (WebGL, `InstancedMesh` batching, procedural canvas textures)
- **Language:** TypeScript
- **Build Tool:** Vite
- **UI & Audio:** Vanilla HTML5, CSS3, and Web Audio API

## Project Structure

```text
src/
├── core/        # Game state, NPC behavior loop, A* pathfinding, and sound manager
├── world/       # Scene setup, shophouse geometry, NPC & PC instanced batch renderers
├── ui/          # HUD icons and interface helpers
├── debug/       # Runtime debug panel
└── main.ts      # Entry point, player controls, and main loop
```
