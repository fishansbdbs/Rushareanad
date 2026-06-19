import * as THREE from "three";

export class ArenaManager {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.clock = 0;
    this.layout = null;
  }

  clear() {
    this.group.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      }
    });
    this.group.clear();
  }

  build(layout) {
    this.clear();
    this.layout = layout;
    const { arena } = layout;
    this.scene.background = new THREE.Color(arena.palette.sky);
    this.scene.fog = new THREE.FogExp2(arena.palette.fog, layout.fogDensity * (layout.modifier.effects.fogMultiplier ?? 1));

    const floorMaterial = new THREE.MeshStandardMaterial({
      color: arena.palette.floor,
      roughness: 0.8,
      metalness: 0.08,
      emissive: arena.palette.trim,
      emissiveIntensity: 0.07
    });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(layout.radius, layout.radius, 0.45, 96), floorMaterial);
    floor.position.y = -0.24;
    floor.receiveShadow = true;
    this.group.add(floor);

    const ringMaterial = new THREE.MeshStandardMaterial({
      color: arena.palette.trim,
      emissive: arena.palette.trim,
      emissiveIntensity: 0.8,
      roughness: 0.35
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(layout.radius, 0.12, 10, 160), ringMaterial);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.04;
    this.group.add(ring);

    this.addRuneLines(layout, arena);
    this.addPillars(layout, arena);
    this.addHazards(layout, arena);
    this.addParticles(layout, arena);
  }

  addRuneLines(layout, arena) {
    const material = new THREE.LineBasicMaterial({ color: arena.palette.accent, transparent: true, opacity: 0.45 });
    for (let ringIndex = 0; ringIndex < 3; ringIndex += 1) {
      const radius = 5 + ringIndex * 6;
      const points = [];
      for (let i = 0; i <= 96; i += 1) {
        const angle = (i / 96) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * radius, 0.035, Math.sin(angle) * radius));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material.clone());
      this.group.add(line);
    }
  }

  addPillars(layout, arena) {
    const material = new THREE.MeshStandardMaterial({
      color: arena.palette.pillar,
      roughness: 0.95,
      metalness: 0.02,
      emissive: arena.palette.trim,
      emissiveIntensity: arena.id === "emberfall-ruins" ? 0.08 : 0.04
    });
    layout.pillars.forEach((pillar) => {
      const geometry = new THREE.CylinderGeometry(pillar.radius * 0.85, pillar.radius, pillar.height, 8);
      const mesh = new THREE.Mesh(geometry, material.clone());
      mesh.position.set(pillar.x, pillar.height / 2, pillar.z);
      mesh.rotation.y = (pillar.x + pillar.z) * 0.15;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      if (pillar.broken) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(pillar.radius * 0.55, pillar.radius * 0.75, 0.35, 8), material.clone());
        cap.position.set(pillar.x + pillar.radius * 0.25, pillar.height + 0.1, pillar.z - pillar.radius * 0.15);
        cap.rotation.set(0.4, 0.2, 0.3);
        this.group.add(cap);
      }
    });
  }

  addHazards(layout, arena) {
    layout.hazards.forEach((hazard) => {
      const color = hazard.type === "blessing" ? arena.palette.rune : arena.palette.hazard;
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: hazard.type === "blessing" ? 0.22 : 0.28 });
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(hazard.radius, 48), material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(hazard.x, 0.08, hazard.z);
      mesh.userData.hazardId = hazard.id;
      this.group.add(mesh);
    });
  }

  addParticles(layout, arena) {
    const count = Math.round(130 * layout.particleIntensity);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * layout.radius;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 1 + Math.random() * 10;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: arena.palette.accent,
      size: arena.id === "emberfall-ruins" ? 0.08 : 0.06,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this.group.add(new THREE.Points(geometry, material));
  }

  update(dt, hazards = []) {
    this.clock += dt;
    this.group.children.forEach((child) => {
      if (!child.userData.hazardId) return;
      const hazard = hazards.find((item) => item.id === child.userData.hazardId);
      if (!hazard) return;
      const pulse = 0.75 + Math.sin(this.clock * 4 + (hazard.phase || 0)) * 0.25;
      child.material.opacity = hazard.active ? 0.42 * pulse : 0.18;
      child.scale.setScalar(hazard.active ? 1.03 + pulse * 0.04 : 1);
    });
  }
}
