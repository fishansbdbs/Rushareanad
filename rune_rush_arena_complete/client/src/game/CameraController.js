import * as THREE from "three";

export class CameraController {
  constructor(camera, saveManager) {
    this.camera = camera;
    this.saveManager = saveManager;
    this.target = new THREE.Vector3();
    this.current = new THREE.Vector3(0, 12, 14);
    this.layout = null;
  }

  setLayout(layout) {
    this.layout = layout;
  }

  update(player, input, dt) {
    if (!player) return;
    const distance = this.saveManager.data.settings.cameraDistance;
    const yaw = input?.yaw ?? player.yaw ?? 0;
    const pitch = input?.pitch ?? -0.35;
    const height = 5 + Math.abs(pitch) * 9;
    this.target.set(player.x, 1.6, player.z);
    const desired = new THREE.Vector3(
      player.x + Math.sin(yaw) * distance,
      height,
      player.z + Math.cos(yaw) * distance
    );
    const obstruction = this.findObstruction(this.target, desired);
    if (obstruction) {
      desired.y += Math.min(7, obstruction.height * 0.75);
      desired.x += Math.cos(yaw) * 3.2;
      desired.z -= Math.sin(yaw) * 3.2;
    }
    this.current.lerp(desired, 1 - Math.pow(0.001, dt));
    this.camera.position.copy(this.current);
    this.camera.lookAt(this.target);
  }

  findObstruction(target, desired) {
    if (!this.layout?.pillars) return null;
    const ax = target.x;
    const az = target.z;
    const bx = desired.x;
    const bz = desired.z;
    const abx = bx - ax;
    const abz = bz - az;
    const lengthSq = abx * abx + abz * abz;
    if (lengthSq < 0.001) return null;
    return this.layout.pillars.find((pillar) => {
      const t = Math.max(0, Math.min(1, ((pillar.x - ax) * abx + (pillar.z - az) * abz) / lengthSq));
      const cx = ax + abx * t;
      const cz = az + abz * t;
      return Math.hypot(pillar.x - cx, pillar.z - cz) < pillar.radius + 1.25 && pillar.height > 2;
    });
  }
}
