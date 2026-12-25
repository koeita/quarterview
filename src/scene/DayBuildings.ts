import * as THREE from 'three';
import type { DayBuildingType } from '../core/types';

export interface BuildingMeshHandle {
  group: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  spawnAge: number;
}

const MAT_STONE = new THREE.MeshStandardMaterial({ color: '#7d776f', roughness: 0.95 });
const MAT_WOOD_DARK = new THREE.MeshStandardMaterial({ color: '#5c3f2b', roughness: 0.85 });
const MAT_WOOD_CEDAR = new THREE.MeshStandardMaterial({ color: '#9c714c', roughness: 0.85 });
const MAT_PLASTER = new THREE.MeshStandardMaterial({ color: '#ece5d5', roughness: 0.88 });
const MAT_ROOF_KAWARA = new THREE.MeshStandardMaterial({ color: '#343b46', roughness: 0.75 });
const MAT_ROOF_DARK = new THREE.MeshStandardMaterial({ color: '#262b33', roughness: 0.7 });
const MAT_VERMILION = new THREE.MeshStandardMaterial({ color: '#c93a2b', roughness: 0.6 });
const MAT_NAVY_NOREN = new THREE.MeshStandardMaterial({ color: '#263859', roughness: 0.85 });
const MAT_RED_CLOTH = new THREE.MeshStandardMaterial({ color: '#bf342a', roughness: 0.8 });
const MAT_GRAVEL = new THREE.MeshStandardMaterial({ color: '#d4cec0', roughness: 0.95 });

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createGableRoof(width: number, depth: number, height: number, material: THREE.Material): THREE.Group {
  const roof = new THREE.Group();
  const slopeLen = Math.hypot(depth / 2 + 0.08, height);
  const angle = Math.atan2(height, depth / 2 + 0.08);

  const panelGeo = new THREE.BoxGeometry(width + 0.16, 0.06, slopeLen);
  const frontPanel = new THREE.Mesh(panelGeo, material);
  frontPanel.position.set(0, height / 2, depth / 4 + 0.02);
  frontPanel.rotation.x = angle;
  roof.add(frontPanel);

  const backPanel = new THREE.Mesh(panelGeo, material);
  backPanel.position.set(0, height / 2, -(depth / 4 + 0.02));
  backPanel.rotation.x = -angle;
  roof.add(backPanel);

  // 棟瓦
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.08, 0.1), MAT_ROOF_DARK);
  ridge.position.y = height + 0.02;
  roof.add(ridge);

  return roof;
}

export function createDayBuildingMesh(type: DayBuildingType): BuildingMeshHandle {
  const group = new THREE.Group();
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  if (type === 'hatago') {
    // 旅籠：2階建て切妻瓦屋根・暖簾・障子窓
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.12), MAT_STONE);
    base.position.y = 0.06;
    group.add(base);

    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.98), MAT_WOOD_CEDAR);
    floor1.position.y = 0.34;
    group.add(floor1);

    // 1階庇
    const eave = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.28), MAT_ROOF_KAWARA);
    eave.position.set(0, 0.52, 0.56);
    eave.rotation.x = 0.25;
    group.add(eave);

    // 暖簾
    const noren = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.04), MAT_NAVY_NOREN);
    noren.position.set(0, 0.36, 0.53);
    group.add(noren);

    // 2階
    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 1.02), MAT_PLASTER);
    floor2.position.y = 0.77;
    group.add(floor2);

    // 2階木格子フレーム
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 1.04), MAT_WOOD_DARK);
    trim.position.y = 0.58;
    group.add(trim);

    // 2階障子窓（夜にほのかに光る）
    const shojiMat = new THREE.MeshStandardMaterial({
      color: '#f5ecd7',
      emissive: '#ffbe6b',
      emissiveIntensity: 0,
      roughness: 0.6,
    });
    windowMaterials.push(shojiMat);

    const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.04), shojiMat);
    winFront.position.set(0, 0.78, 0.51);
    group.add(winFront);

    const winBack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.04), shojiMat);
    winBack.position.set(0, 0.78, -0.51);
    group.add(winBack);

    const roof = createGableRoof(1.26, 1.12, 0.4, MAT_ROOF_KAWARA);
    roof.position.y = 0.96;
    group.add(roof);
  } else if (type === 'chaya') {
    // 茶屋：平屋＋赤い毛氈の縁台＋赤い和傘
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.12), MAT_STONE);
    base.position.y = 0.04;
    group.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.66), MAT_WOOD_CEDAR);
    body.position.set(0, 0.31, -0.16);
    group.add(body);

    const shojiMat = new THREE.MeshStandardMaterial({
      color: '#f5ecd7',
      emissive: '#ffc470',
      emissiveIntensity: 0,
      roughness: 0.6,
    });
    windowMaterials.push(shojiMat);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.3, 0.04), shojiMat);
    door.position.set(0, 0.28, 0.17);
    group.add(door);

    const roof = createGableRoof(1.06, 0.84, 0.3, MAT_ROOF_KAWARA);
    roof.position.set(0, 0.52, -0.14);
    group.add(roof);

    // 赤い毛氈の縁台
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.26), MAT_RED_CLOTH);
    bench.position.set(-0.22, 0.14, 0.38);
    group.add(bench);

    // 赤い和傘
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), MAT_WOOD_DARK);
    pole.position.set(0.32, 0.34, 0.34);
    group.add(pole);

    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.14, 8), MAT_VERMILION);
    umbrella.position.set(0.32, 0.62, 0.34);
    group.add(umbrella);
  } else if (type === 'kura') {
    // 蔵：白漆喰＋黒腰壁＋重厚な黒瓦屋根
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 1.04), MAT_STONE);
    base.position.y = 0.07;
    group.add(base);

    // 黒い腰壁（なまこ壁風）
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.32, 0.92), MAT_ROOF_DARK);
    lowerWall.position.y = 0.3;
    group.add(lowerWall);

    // 白漆喰の上壁
    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.52, 0.9), MAT_PLASTER);
    upperWall.position.y = 0.72;
    group.add(upperWall);

    // 重厚な鉄扉
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.06), MAT_WOOD_DARK);
    door.position.set(0, 0.42, 0.46);
    group.add(door);

    const roof = createGableRoof(1.16, 1.08, 0.44, MAT_ROOF_DARK);
    roof.position.y = 0.96;
    group.add(roof);
  } else if (type === 'yashiro') {
    // 社：玉砂利境内＋朱色の鳥居＋小さな祠
    const gravel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 1.36), MAT_GRAVEL);
    gravel.position.y = 0.03;
    group.add(gravel);

    // 鳥居
    const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.72, 8), MAT_VERMILION);
    leftPillar.position.set(-0.26, 0.38, 0.44);
    group.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.72, 8), MAT_VERMILION);
    rightPillar.position.set(0.26, 0.38, 0.44);
    group.add(rightPillar);

    const nuki = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.06), MAT_VERMILION);
    nuki.position.set(0, 0.6, 0.44);
    group.add(nuki);

    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.08, 0.1), MAT_VERMILION);
    kasagi.position.set(0, 0.74, 0.44);
    group.add(kasagi);

    const kasagiTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.035, 0.11), MAT_ROOF_DARK);
    kasagiTop.position.set(0, 0.79, 0.44);
    group.add(kasagiTop);

    // 祠（ほこら）
    const shrineBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.56), MAT_STONE);
    shrineBase.position.set(0, 0.12, -0.24);
    group.add(shrineBase);

    const shrineBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 0.44), MAT_WOOD_CEDAR);
    shrineBody.position.set(0, 0.38, -0.24);
    group.add(shrineBody);

    const shrineGlow = new THREE.MeshStandardMaterial({
      color: '#fff6db',
      emissive: '#ffe4a8',
      emissiveIntensity: 0,
      roughness: 0.4,
    });
    windowMaterials.push(shrineGlow);

    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), shrineGlow);
    mirror.rotation.x = Math.PI / 2;
    mirror.position.set(0, 0.38, -0.01);
    group.add(mirror);

    const shrineRoof = createGableRoof(0.74, 0.64, 0.28, MAT_WOOD_DARK);
    shrineRoof.position.set(0, 0.56, -0.24);
    group.add(shrineRoof);
  }

  enableShadows(group);
  return { group, windowMaterials, spawnAge: 0 };
}
