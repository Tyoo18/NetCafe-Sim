import * as THREE from "three";
import { type CustomerNPC } from "../core/NPCManager";
import { getGroundHeight } from "./RoomBuilder";

export class NPCRenderer {
  private readonly max = 35;
  private headMesh: THREE.InstancedMesh;
  private torsoMesh: THREE.InstancedMesh;
  private legLMesh: THREE.InstancedMesh;
  private legRMesh: THREE.InstancedMesh;
  private armLMesh: THREE.InstancedMesh;
  private armRMesh: THREE.InstancedMesh;

  private dummy = new THREE.Object3D();
  private colorHelper = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.dummy.rotation.order = "YXZ";

    const mat = new THREE.MeshLambertMaterial();

    this.headMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.28, 0.28, 0.28),
      mat,
      this.max,
    );
    this.torsoMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.38, 0.48, 0.22),
      mat,
      this.max,
    );
    this.legLMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.48, 0.15),
      mat,
      this.max,
    );
    this.legRMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.14, 0.48, 0.15),
      mat,
      this.max,
    );
    this.armLMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 0.44, 0.14),
      mat,
      this.max,
    );
    this.armRMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.12, 0.44, 0.14),
      mat,
      this.max,
    );

    const all = [
      this.headMesh,
      this.torsoMesh,
      this.legLMesh,
      this.legRMesh,
      this.armLMesh,
      this.armRMesh,
    ];
    all.forEach((m) => {
      m.count = 0;
      scene.add(m);
    });
  }

  public sync(customers: CustomerNPC[]) {
    const count = Math.min(customers.length, this.max);

    for (let i = 0; i < count; i++) {
      const npc = customers[i];
      const isSitting = npc.state === "PLAYING";
      const isPaying = npc.state === "PAYING";
      const cos = Math.cos(npc.rotY);
      const sin = Math.sin(npc.rotY);

      const placePart = (
        mesh: THREE.InstancedMesh,
        lx: number,
        ly: number,
        lz: number,
        rx: number,
      ) => {
        const wx = npc.x + lx * cos + lz * sin;
        const wz = npc.z - lx * sin + lz * cos;
        this.dummy.position.set(wx, ly, wz);
        this.dummy.rotation.set(rx, npc.rotY, 0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      };

      const groundY = getGroundHeight(npc.z);
      const hipY = groundY + (isSitting ? 0.58 : 0.48);
      const stride = isSitting || isPaying ? 0 : Math.sin(npc.walkPhase) * 0.55;

      placePart(this.headMesh, 0, hipY + 0.64, 0, isSitting ? -0.12 : 0);
      placePart(this.torsoMesh, 0, hipY + 0.24, 0, 0);

      if (isSitting) {
        placePart(this.legLMesh, -0.1, hipY + 0.02, 0.2, -Math.PI / 2);
        placePart(this.legRMesh, 0.1, hipY + 0.02, 0.2, -Math.PI / 2);
      } else {
        const halfLeg = 0.24;
        placePart(
          this.legLMesh,
          -0.1,
          hipY - halfLeg * Math.cos(stride),
          halfLeg * Math.sin(stride),
          -stride,
        );
        placePart(
          this.legRMesh,
          0.1,
          hipY - halfLeg * Math.cos(-stride),
          halfLeg * Math.sin(-stride),
          stride,
        );
      }

      const shoulderY = hipY + 0.44;
      if (isSitting) {
        if (npc.screenActivity === "browsing") {
          // Tangan kiri diam, tangan kanan geser mouse santai
          const mouseMove = Math.sin(npc.walkPhase * 0.5) * 0.06;
          placePart(this.armLMesh, -0.25, shoulderY - 0.14, 0.16, -0.95);
          placePart(
            this.armRMesh,
            0.25,
            shoulderY - 0.12,
            0.22 + mouseMove,
            -1.15,
          );
        } else {
          // Tangan kanan-kiri mengetik cepat
          const typeAnim = Math.sin(npc.walkPhase) * 0.14;
          placePart(
            this.armLMesh,
            -0.25,
            shoulderY - 0.12,
            0.2,
            -1.15 + typeAnim,
          );
          placePart(
            this.armRMesh,
            0.25,
            shoulderY - 0.12,
            0.2,
            -1.15 - typeAnim,
          );
        }
      } else if (isPaying) {
        // Berdiri tegak, tangan kanan mengulurkan uang ke meja kasir
        const halfArm = 0.22;
        const payAngle = -0.85;
        placePart(this.armLMesh, -0.25, shoulderY - halfArm, 0, 0);
        placePart(
          this.armRMesh,
          0.25,
          shoulderY - halfArm * Math.cos(payAngle),
          halfArm * Math.sin(-payAngle),
          payAngle,
        );
      } else {
        const armSwing = -stride * 0.85;
        const halfArm = 0.22;
        placePart(
          this.armLMesh,
          -0.25,
          shoulderY - halfArm * Math.cos(armSwing),
          halfArm * Math.sin(armSwing),
          -armSwing,
        );
        placePart(
          this.armRMesh,
          0.25,
          shoulderY - halfArm * Math.cos(-armSwing),
          halfArm * Math.sin(-armSwing),
          armSwing,
        );
      }

      this.colorHelper.setHex(npc.skinColor);
      this.headMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(npc.shirtColor);
      this.torsoMesh.setColorAt(i, this.colorHelper);
      this.armLMesh.setColorAt(i, this.colorHelper);
      this.armRMesh.setColorAt(i, this.colorHelper);

      this.colorHelper.setHex(npc.pantsColor);
      this.legLMesh.setColorAt(i, this.colorHelper);
      this.legRMesh.setColorAt(i, this.colorHelper);
    }

    const all = [
      this.headMesh,
      this.torsoMesh,
      this.legLMesh,
      this.legRMesh,
      this.armLMesh,
      this.armRMesh,
    ];
    all.forEach((m) => {
      m.count = count;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }
}
