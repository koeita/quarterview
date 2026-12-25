import * as THREE from 'three';
import type { NightOverlayType } from '../core/types';

export interface NightOverlayHandle {
  type: NightOverlayType;
  group: THREE.Group;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  lights: Array<{ light: THREE.PointLight; maxIntensity: number }>;
  orbiters: Array<{ mesh: THREE.Object3D; radius: number; speed: number; phase: number; baseY: number }>;
  lanterns: Array<{ mesh: THREE.Object3D; phase: number }>;
}

const MAT_CAP = new THREE.MeshStandardMaterial({ color: '#1b191d', roughness: 0.8 });
const MAT_FUR = new THREE.MeshStandardMaterial({ color: '#7a583b', roughness: 0.9 });
const MAT_HAT = new THREE.MeshStandardMaterial({ color: '#bfa16c', roughness: 0.85 });

export function createNightOverlayMesh(type: NightOverlayType): NightOverlayHandle {
  const group = new THREE.Group();
  const emissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const lights: Array<{ light: THREE.PointLight; maxIntensity: number }> = [];
  const orbiters: NightOverlayHandle['orbiters'] = [];
  const lanterns: NightOverlayHandle['lanterns'] = [];

  if (type === 'sakaba') {
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#ff523b',
      emissive: '#ff3b22',
      emissiveIntensity: 0,
      roughness: 0.35,
    });
    emissiveMaterials.push(lanternMat);

    const positions: Array<[number, number, number]> = [
      [-0.56, 0.72, 0.62],
      [0.56, 0.72, 0.62],
      [-0.56, 0.72, -0.62],
      [0.56, 0.72, -0.62],
    ];

    positions.forEach(([lx, ly, lz], idx) => {
      const holder = new THREE.Group();
      holder.position.set(lx, ly, lz);

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), lanternMat);
      body.scale.set(0.85, 1.25, 0.85);
      holder.add(body);

      const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8), MAT_CAP);
      topCap.position.y = 0.13;
      holder.add(topCap);

      const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8), MAT_CAP);
      botCap.position.y = -0.13;
      holder.add(botCap);

      group.add(holder);
      lanterns.push({ mesh: holder, phase: idx * 1.4 });
    });

    const light = new THREE.PointLight('#ff5636', 0, 3.8, 1.8);
    light.position.set(0, 0.85, 0.55);
    group.add(light);
    lights.push({ light, maxIntensity: 2.4 });
  } else if (type === 'kitsune') {
    const andonMat = new THREE.MeshStandardMaterial({
      color: '#ffd98c',
      emissive: '#f59e2d',
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    emissiveMaterials.push(andonMat);

    const andonPositions: Array<[number, number, number]> = [
      [-0.52, 0.24, 0.56],
      [0.52, 0.24, 0.56],
    ];
    for (const [ax, ay, az] of andonPositions) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.2), MAT_CAP);
      frame.position.set(ax, ay, az);
      group.add(frame);

      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.21), andonMat);
      paper.position.set(ax, ay + 0.02, az);
      group.add(paper);

      const paperSide = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.24, 0.16), andonMat);
      paperSide.position.set(ax, ay + 0.02, az);
      group.add(paperSide);
    }

    const maskGroup = new THREE.Group();
    maskGroup.position.set(0, 1.28, 0.42);
    const maskMat = new THREE.MeshStandardMaterial({
      color: '#fff8ec',
      emissive: '#ffb85c',
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    emissiveMaterials.push(maskMat);

    const face = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 4), maskMat);
    face.rotation.x = Math.PI;
    face.rotation.y = Math.PI / 4;
    maskGroup.add(face);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), maskMat);
    earL.position.set(-0.08, 0.13, 0);
    maskGroup.add(earL);

    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), maskMat);
    earR.position.set(0.08, 0.13, 0);
    maskGroup.add(earR);

    group.add(maskGroup);
    lanterns.push({ mesh: maskGroup, phase: 0.5 });

    const light = new THREE.PointLight('#ffaa38', 0, 3.6, 1.8);
    light.position.set(0, 0.75, 0.55);
    group.add(light);
    lights.push({ light, maxIntensity: 2.1 });
  } else if (type === 'kappa') {
    // 河童の湯処：翠色の提灯×3＋光る湯気球
    const jadeMat = new THREE.MeshStandardMaterial({
      color: '#7ef2c8',
      emissive: '#2ec48f',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    emissiveMaterials.push(jadeMat);

    const pos: Array<[number, number, number]> = [
      [-0.54, 0.74, 0.58],
      [0.54, 0.74, 0.58],
      [0, 1.18, 0.48],
    ];
    pos.forEach(([x, y, z], i) => {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), jadeMat);
      orb.position.set(x, y, z);
      group.add(orb);
      lanterns.push({ mesh: orb, phase: i * 1.7 });
    });

    const light = new THREE.PointLight('#38d99c', 0, 3.8, 1.8);
    light.position.set(0, 0.9, 0.5);
    group.add(light);
    lights.push({ light, maxIntensity: 2.2 });
  } else if (type === 'onibi') {
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#a8fffb',
      emissive: '#2ce0d8',
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#32d9d2',
      emissive: '#1db5b0',
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.42,
      roughness: 0.2,
    });
    emissiveMaterials.push(coreMat, haloMat);

    for (let i = 0; i < 3; i++) {
      const wisp = new THREE.Group();
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), coreMat);
      wisp.add(core);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), haloMat);
      tail.position.y = 0.12;
      wisp.add(tail);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), haloMat);
      wisp.add(halo);

      group.add(wisp);
      orbiters.push({
        mesh: wisp,
        radius: 0.68,
        speed: 1.15 + i * 0.15,
        phase: (i * Math.PI * 2) / 3,
        baseY: 0.85 + i * 0.22,
      });
    }

    const light = new THREE.PointLight('#38e8e0', 0, 4.2, 1.7);
    light.position.set(0, 1.15, 0);
    group.add(light);
    lights.push({ light, maxIntensity: 2.6 });
  } else if (type === 'tengu') {
    // 天狗の賭場：大型の紅蓮提灯×2＋屋根上の天狗面
    const crimsonMat = new THREE.MeshStandardMaterial({
      color: '#ff3838',
      emissive: '#d91c1c',
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    emissiveMaterials.push(crimsonMat);

    const pos: Array<[number, number, number]> = [
      [-0.58, 0.78, 0.58],
      [0.58, 0.78, 0.58],
    ];
    pos.forEach(([x, y, z], i) => {
      const bigLantern = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), crimsonMat);
      bigLantern.scale.set(0.9, 1.35, 0.9);
      bigLantern.position.set(x, y, z);
      group.add(bigLantern);
      lanterns.push({ mesh: bigLantern, phase: i * 1.9 });
    });

    // 天狗面（赤い顔＋長い鼻）
    const tengu = new THREE.Group();
    tengu.position.set(0, 1.32, 0.44);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), crimsonMat);
    tengu.add(face);
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 6), crimsonMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.16;
    tengu.add(nose);
    group.add(tengu);
    lanterns.push({ mesh: tengu, phase: 0.8 });

    const light = new THREE.PointLight('#ff2e2e', 0, 4.4, 1.6);
    light.position.set(0, 1.0, 0.55);
    group.add(light);
    lights.push({ light, maxIntensity: 2.9 });
  } else if (type === 'tanuki') {
    const purpleLanternMat = new THREE.MeshStandardMaterial({
      color: '#d4b8ff',
      emissive: '#9b6be8',
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    emissiveMaterials.push(purpleLanternMat);

    const lPos: Array<[number, number, number]> = [
      [-0.5, 0.74, 0.56],
      [0.5, 0.74, 0.56],
    ];
    lPos.forEach(([lx, ly, lz], idx) => {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), purpleLanternMat);
      orb.position.set(lx, ly, lz);
      group.add(orb);
      lanterns.push({ mesh: orb, phase: idx * 2.1 });
    });

    const tanuki = new THREE.Group();
    tanuki.position.set(0, 0, 0.62);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), MAT_FUR);
    body.scale.set(1, 1.15, 0.95);
    body.position.y = 0.15;
    tanuki.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), MAT_FUR);
    head.position.y = 0.34;
    tanuki.add(head);

    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.08, 8), MAT_HAT);
    hat.position.y = 0.43;
    tanuki.add(hat);
    group.add(tanuki);

    const light = new THREE.PointLight('#a678f0', 0, 3.6, 1.8);
    light.position.set(0, 0.7, 0.52);
    group.add(light);
    lights.push({ light, maxIntensity: 2.0 });
  } else if (type === 'zashiki') {
    // 座敷童の宿：柔らかな金色の鞠・ほたる火が周囲を舞う
    const goldOrbMat = new THREE.MeshStandardMaterial({
      color: '#fff2b8',
      emissive: '#f2c14e',
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    emissiveMaterials.push(goldOrbMat);

    for (let i = 0; i < 3; i++) {
      const mari = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 1), goldOrbMat);
      group.add(mari);
      orbiters.push({
        mesh: mari,
        radius: 0.62,
        speed: 0.85 + i * 0.12,
        phase: (i * Math.PI * 2) / 3,
        baseY: 0.92 + i * 0.18,
      });
    }

    const light = new THREE.PointLight('#ffd269', 0, 4.0, 1.8);
    light.position.set(0, 1.05, 0);
    group.add(light);
    lights.push({ light, maxIntensity: 2.3 });
  }

  return { type, group, emissiveMaterials, lights, orbiters, lanterns };
}

export function updateNightOverlayVisuals(
  handle: NightOverlayHandle,
  nightFactor: number,
  elapsedTime: number
): void {
  const visibility = THREE.MathUtils.smoothstep(nightFactor, 0.15, 0.85);
  handle.group.visible = visibility > 0.01;
  if (!handle.group.visible) return;

  const scale = THREE.MathUtils.lerp(0.65, 1.0, visibility);
  handle.group.scale.setScalar(scale);

  const flicker = 0.9 + Math.sin(elapsedTime * 4.5 + handle.group.position.x * 2) * 0.1;

  for (const mat of handle.emissiveMaterials) {
    mat.emissiveIntensity = visibility * 2.1 * flicker;
  }

  for (const item of handle.lights) {
    item.light.intensity = visibility * item.maxIntensity * flicker;
  }

  for (const orb of handle.orbiters) {
    const angle = elapsedTime * orb.speed + orb.phase;
    orb.mesh.position.set(
      Math.cos(angle) * orb.radius,
      orb.baseY + Math.sin(elapsedTime * 2.4 + orb.phase) * 0.12,
      Math.sin(angle) * orb.radius
    );
  }

  for (const l of handle.lanterns) {
    l.mesh.rotation.z = Math.sin(elapsedTime * 2.2 + l.phase) * 0.08;
  }
}
