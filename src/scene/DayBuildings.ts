import * as THREE from 'three';
import type { BuildingLevel, DayBuildingType, DecorType, NaturePropType } from '../core/types';

export interface BuildingMeshHandle {
  group: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  spawnAge: number;
}

export interface DecorMeshHandle {
  type: DecorType;
  group: THREE.Group;
  lanternMat?: THREE.MeshStandardMaterial;
  lanternLight?: THREE.PointLight;
  spawnAge: number;
}

const MAT_STONE = new THREE.MeshStandardMaterial({ color: '#7d776f', roughness: 0.95 });
const MAT_STONE_LIGHT = new THREE.MeshStandardMaterial({ color: '#b5ab9b', roughness: 0.88 });
const MAT_ROAD = new THREE.MeshStandardMaterial({ color: '#9c9282', roughness: 0.88 });
const MAT_WOOD_DARK = new THREE.MeshStandardMaterial({ color: '#5c3f2b', roughness: 0.85 });
const MAT_WOOD_CEDAR = new THREE.MeshStandardMaterial({ color: '#9c714c', roughness: 0.85 });
const MAT_PLASTER = new THREE.MeshStandardMaterial({ color: '#ece5d5', roughness: 0.88 });
const MAT_ROOF_KAWARA = new THREE.MeshStandardMaterial({ color: '#343b46', roughness: 0.75 });
const MAT_ROOF_DARK = new THREE.MeshStandardMaterial({ color: '#262b33', roughness: 0.7 });
const MAT_VERMILION = new THREE.MeshStandardMaterial({ color: '#b83527', roughness: 0.6 });
const MAT_NAVY_NOREN = new THREE.MeshStandardMaterial({ color: '#263859', roughness: 0.85 });
const MAT_RED_CLOTH = new THREE.MeshStandardMaterial({ color: '#b8342a', roughness: 0.8 });
const MAT_GRAVEL = new THREE.MeshStandardMaterial({ color: '#d4cec0', roughness: 0.95 });
const MAT_GOLD = new THREE.MeshStandardMaterial({ color: '#d4a64a', roughness: 0.4, metalness: 0.45 });
const MAT_PINE = new THREE.MeshStandardMaterial({ color: '#38573c', roughness: 0.92 });
const MAT_BAMBOO = new THREE.MeshStandardMaterial({ color: '#5f854d', roughness: 0.8 });
const MAT_MOSS = new THREE.MeshStandardMaterial({ color: '#5b7347', roughness: 0.95 });
const MAT_SAKURA_1 = new THREE.MeshStandardMaterial({ color: '#e6a3b5', roughness: 0.85 });
const MAT_SAKURA_2 = new THREE.MeshStandardMaterial({ color: '#f2c5d1', roughness: 0.85 });
const MAT_WATER = new THREE.MeshStandardMaterial({ color: '#2f6b7a', roughness: 0.25, metalness: 0.15 });
const MAT_STEAM = new THREE.MeshStandardMaterial({
  color: '#ffffff',
  transparent: true,
  opacity: 0.72,
  roughness: 0.9,
});
const MAT_IRON = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.5, metalness: 0.6 });
const MAT_PLUM = new THREE.MeshStandardMaterial({ color: '#8e4a6d', roughness: 0.8 });

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function createGableRoof(
  width: number,
  depth: number,
  height: number,
  material: THREE.Material,
  goldOrnament = false
): THREE.Group {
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

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.08, 0.1), MAT_ROOF_DARK);
  ridge.position.y = height + 0.02;
  roof.add(ridge);

  if (goldOrnament) {
    const capL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.12), MAT_GOLD);
    capL.position.set(-(width / 2 + 0.08), height + 0.06, 0);
    roof.add(capL);

    const capR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.12), MAT_GOLD);
    capR.position.set(width / 2 + 0.08, height + 0.06, 0);
    roof.add(capR);
  }

  return roof;
}

export function createDayBuildingMesh(
  type: DayBuildingType,
  level: BuildingLevel = 1
): BuildingMeshHandle {
  const group = new THREE.Group();
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const isLv2 = level === 2;

  if (type === 'hatago') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.12, 1.06), MAT_STONE);
    base.position.y = 0.06;
    group.add(base);

    const floor1 = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.94), MAT_WOOD_CEDAR);
    floor1.position.y = 0.33;
    group.add(floor1);

    const eave = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.055, 0.26), MAT_ROOF_KAWARA);
    eave.position.set(0, 0.5, 0.52);
    eave.rotation.x = 0.25;
    group.add(eave);

    const noren = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.22, 0.04),
      isLv2 ? MAT_RED_CLOTH : MAT_NAVY_NOREN
    );
    noren.position.set(0, 0.34, 0.49);
    group.add(noren);

    const floor2 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.4, 0.98), MAT_PLASTER);
    floor2.position.y = 0.74;
    group.add(floor2);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 1.0), MAT_WOOD_DARK);
    trim.position.y = 0.55;
    group.add(trim);

    const shojiMat = new THREE.MeshStandardMaterial({
      color: '#f5ecd7',
      emissive: '#ffbe6b',
      emissiveIntensity: 0,
      roughness: 0.6,
    });
    windowMaterials.push(shojiMat);

    const winFront = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.04), shojiMat);
    winFront.position.set(0, 0.75, 0.49);
    group.add(winFront);

    const winBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.04), shojiMat);
    winBack.position.set(0, 0.75, -0.49);
    group.add(winBack);

    if (isLv2) {
      const midRoof = createGableRoof(1.22, 1.08, 0.22, MAT_ROOF_KAWARA);
      midRoof.position.y = 0.92;
      group.add(midRoof);

      const floor3 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.36, 0.74), MAT_PLASTER);
      floor3.position.y = 1.24;
      group.add(floor3);

      const winTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.04), shojiMat);
      winTop.position.set(0, 1.25, 0.37);
      group.add(winTop);

      const topRoof = createGableRoof(0.98, 0.88, 0.34, MAT_ROOF_KAWARA, true);
      topRoof.position.y = 1.4;
      group.add(topRoof);
    } else {
      const roof = createGableRoof(1.2, 1.08, 0.38, MAT_ROOF_KAWARA);
      roof.position.y = 0.92;
      group.add(roof);
    }
  } else if (type === 'chaya') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 1.08), MAT_STONE);
    base.position.y = 0.04;
    group.add(base);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isLv2 ? 1.02 : 0.88, isLv2 ? 0.54 : 0.44, 0.64),
      MAT_WOOD_CEDAR
    );
    body.position.set(0, isLv2 ? 0.35 : 0.3, -0.16);
    group.add(body);

    const shojiMat = new THREE.MeshStandardMaterial({
      color: '#f5ecd7',
      emissive: '#ffc470',
      emissiveIntensity: 0,
      roughness: 0.6,
    });
    windowMaterials.push(shojiMat);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.04), shojiMat);
    door.position.set(0, 0.27, 0.16);
    group.add(door);

    const roof = createGableRoof(isLv2 ? 1.14 : 1.02, 0.82, isLv2 ? 0.34 : 0.28, MAT_ROOF_KAWARA, isLv2);
    roof.position.set(0, isLv2 ? 0.6 : 0.5, -0.14);
    group.add(roof);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.24), MAT_RED_CLOTH);
    bench.position.set(-0.22, 0.14, 0.36);
    group.add(bench);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.54, 6), MAT_WOOD_DARK);
    pole.position.set(0.3, 0.33, 0.32);
    group.add(pole);

    const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.13, 8), MAT_VERMILION);
    umbrella.position.set(0.3, 0.6, 0.32);
    group.add(umbrella);

    if (isLv2) {
      const pole2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), MAT_WOOD_DARK);
      pole2.position.set(-0.34, 0.29, 0.34);
      group.add(pole2);

      const umbrella2 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.11, 8), MAT_GOLD);
      umbrella2.position.set(-0.34, 0.52, 0.34);
      group.add(umbrella2);
    }
  } else if (type === 'yuya') {
    // 湯屋：湯殿＋高い煙突＋湯気＋「ゆ」暖簾
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 1.08), MAT_STONE);
    base.position.y = 0.05;
    group.add(base);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, isLv2 ? 0.72 : 0.52, 0.9),
      MAT_WOOD_CEDAR
    );
    body.position.y = isLv2 ? 0.46 : 0.36;
    group.add(body);

    const noren = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.24, 0.05),
      isLv2 ? MAT_RED_CLOTH : MAT_NAVY_NOREN
    );
    noren.position.set(0, 0.32, 0.47);
    group.add(noren);

    const steamMat = new THREE.MeshStandardMaterial({
      color: '#e6f5f7',
      emissive: '#ffd599',
      emissiveIntensity: 0,
      roughness: 0.5,
    });
    windowMaterials.push(steamMat);

    const upperWin = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.04), steamMat);
    upperWin.position.set(0, isLv2 ? 0.68 : 0.52, 0.46);
    group.add(upperWin);

    const roof = createGableRoof(1.18, 1.02, isLv2 ? 0.42 : 0.34, MAT_ROOF_KAWARA, isLv2);
    roof.position.y = isLv2 ? 0.8 : 0.6;
    group.add(roof);

    // 煙突＋白い湯気
    const chimneyH = isLv2 ? 1.55 : 1.25;
    const chimney = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, chimneyH, 8),
      MAT_WOOD_DARK
    );
    chimney.position.set(0.36, chimneyH / 2 + 0.1, -0.32);
    group.add(chimney);

    const puff1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), MAT_STEAM);
    puff1.position.set(0.36, chimneyH + 0.2, -0.32);
    group.add(puff1);

    const puff2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), MAT_STEAM);
    puff2.position.set(0.42, chimneyH + 0.35, -0.28);
    group.add(puff2);
  } else if (type === 'gofuku') {
    // 呉服屋：白壁格子＋色とりどりの反物ディスプレイ
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 1.04), MAT_STONE);
    base.position.y = 0.05;
    group.add(base);

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, isLv2 ? 0.84 : 0.52, 0.9),
      MAT_PLASTER
    );
    body.position.y = isLv2 ? 0.52 : 0.36;
    group.add(body);

    // 軒先に並ぶ色反物（紅・藍・金・梅）
    const fabricMats = [MAT_VERMILION, MAT_NAVY_NOREN, MAT_GOLD, MAT_PLUM];
    fabricMats.forEach((mat, idx) => {
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 8), mat);
      roll.position.set(-0.3 + idx * 0.2, 0.24, 0.48);
      group.add(roll);
    });

    const eave = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.05, 0.24), MAT_ROOF_DARK);
    eave.position.set(0, 0.46, 0.5);
    eave.rotation.x = 0.25;
    group.add(eave);

    const shojiMat = new THREE.MeshStandardMaterial({
      color: '#fff3db',
      emissive: '#ffbe6b',
      emissiveIntensity: 0,
      roughness: 0.5,
    });
    windowMaterials.push(shojiMat);

    if (isLv2) {
      const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.04), shojiMat);
      win2.position.set(0, 0.72, 0.46);
      group.add(win2);
    }

    const roof = createGableRoof(1.16, 1.02, 0.36, MAT_ROOF_DARK, isLv2);
    roof.position.y = isLv2 ? 0.92 : 0.6;
    group.add(roof);
  } else if (type === 'kajiya') {
    // 鍛冶屋：黒瓦＋赤く熾る炉＋金床＋煙突
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 1.04), MAT_STONE);
    base.position.y = 0.05;
    group.add(base);

    const shed = new THREE.Mesh(
      new THREE.BoxGeometry(0.98, isLv2 ? 0.62 : 0.48, 0.74),
      MAT_WOOD_DARK
    );
    shed.position.set(0, isLv2 ? 0.41 : 0.34, -0.1);
    group.add(shed);

    // 炉の炭火（常に少し赤く光り、夜にさらに映える）
    const forgeMat = new THREE.MeshStandardMaterial({
      color: '#ff6a2b',
      emissive: '#ff4510',
      emissiveIntensity: 1.1,
      roughness: 0.3,
    });
    windowMaterials.push(forgeMat);

    const furnace = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.32), MAT_STONE);
    furnace.position.set(-0.24, 0.26, 0.34);
    group.add(furnace);

    const fire = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.2), forgeMat);
    fire.position.set(-0.24, 0.38, 0.38);
    group.add(fire);

    // 金床
    const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.14), MAT_IRON);
    anvil.position.set(0.26, 0.18, 0.36);
    group.add(anvil);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.2, isLv2 ? 1.25 : 0.98, 0.2), MAT_STONE);
    chimney.position.set(-0.28, isLv2 ? 0.72 : 0.58, -0.28);
    group.add(chimney);

    const roof = createGableRoof(1.14, 0.96, 0.34, MAT_ROOF_DARK, isLv2);
    roof.position.set(0, isLv2 ? 0.7 : 0.56, -0.08);
    group.add(roof);
  } else if (type === 'kura') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, isLv2 ? 0.2 : 0.14, 1.0), MAT_STONE);
    base.position.y = isLv2 ? 0.1 : 0.07;
    group.add(base);

    const yOff = isLv2 ? 0.06 : 0;
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.32, 0.88), MAT_ROOF_DARK);
    lowerWall.position.y = 0.3 + yOff;
    group.add(lowerWall);

    const upperWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, isLv2 ? 0.68 : 0.5, 0.86),
      MAT_PLASTER
    );
    upperWall.position.y = (isLv2 ? 0.78 : 0.7) + yOff;
    group.add(upperWall);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.06), MAT_WOOD_DARK);
    door.position.set(0, 0.42 + yOff, 0.44);
    group.add(door);

    if (isLv2) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 0.94), MAT_ROOF_DARK);
      band.position.y = 0.82;
      group.add(band);
    }

    const roof = createGableRoof(1.12, 1.04, isLv2 ? 0.46 : 0.4, MAT_ROOF_DARK, isLv2);
    roof.position.y = (isLv2 ? 1.1 : 0.93) + yOff;
    group.add(roof);
  } else if (type === 'yashiro') {
    const gravel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 1.28), MAT_GRAVEL);
    gravel.position.y = 0.03;
    group.add(gravel);

    const addTorii = (zPos: number, scale = 1): void => {
      const torii = new THREE.Group();
      torii.position.set(0, 0, zPos);
      torii.scale.setScalar(scale);

      const leftPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.7, 8), MAT_VERMILION);
      leftPillar.position.set(-0.25, 0.37, 0);
      torii.add(leftPillar);

      const rightPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.7, 8), MAT_VERMILION);
      rightPillar.position.set(0.25, 0.37, 0);
      torii.add(rightPillar);

      const nuki = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.055, 0.055), MAT_VERMILION);
      nuki.position.set(0, 0.58, 0);
      torii.add(nuki);

      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.075, 0.095), MAT_VERMILION);
      kasagi.position.set(0, 0.72, 0);
      torii.add(kasagi);

      const kasagiTop = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.032, 0.105), MAT_ROOF_DARK);
      kasagiTop.position.set(0, 0.77, 0);
      torii.add(kasagiTop);

      group.add(torii);
    };

    addTorii(0.44, 1);
    if (isLv2) addTorii(0.18, 0.92);

    const shrineBase = new THREE.Mesh(
      new THREE.BoxGeometry(isLv2 ? 0.76 : 0.64, isLv2 ? 0.18 : 0.13, 0.54),
      MAT_STONE
    );
    shrineBase.position.set(0, isLv2 ? 0.14 : 0.11, -0.26);
    group.add(shrineBase);

    const shrineBody = new THREE.Mesh(
      new THREE.BoxGeometry(isLv2 ? 0.64 : 0.54, isLv2 ? 0.44 : 0.36, 0.42),
      MAT_WOOD_CEDAR
    );
    shrineBody.position.set(0, isLv2 ? 0.43 : 0.36, -0.26);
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
    mirror.position.set(0, isLv2 ? 0.44 : 0.36, -0.04);
    group.add(mirror);

    const shrineRoof = createGableRoof(
      isLv2 ? 0.84 : 0.7,
      0.62,
      isLv2 ? 0.34 : 0.26,
      MAT_WOOD_DARK,
      isLv2
    );
    shrineRoof.position.set(0, isLv2 ? 0.64 : 0.53, -0.26);
    group.add(shrineRoof);
  } else if (type === 'yagura') {
    // 火の見櫓：4本木柱＋見張り台＋半鐘＋小屋根
    const towerH = isLv2 ? 1.55 : 1.25;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.86, isLv2 ? 0.24 : 0.12, 0.86), MAT_STONE);
    base.position.y = isLv2 ? 0.12 : 0.06;
    group.add(base);

    const legPositions: Array<[number, number]> = [
      [-0.24, -0.24],
      [0.24, -0.24],
      [-0.24, 0.24],
      [0.24, 0.24],
    ];
    for (const [lx, lz] of legPositions) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, towerH, 6), MAT_WOOD_DARK);
      leg.position.set(lx * 0.85, towerH / 2 + 0.1, lz * 0.85);
      group.add(leg);
    }

    // 途中の筋交い棚
    const mid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.56), MAT_WOOD_CEDAR);
    mid.position.y = towerH * 0.55;
    group.add(mid);

    // てっぺんの見張り台
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), MAT_WOOD_CEDAR);
    deck.position.y = towerH + 0.1;
    group.add(deck);

    // 半鐘
    const bell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.1, 0.16, 8),
      isLv2 ? MAT_GOLD : MAT_IRON
    );
    bell.position.y = towerH + 0.28;
    group.add(bell);

    // 小屋根
    const topRoof = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.28, 4), MAT_ROOF_DARK);
    topRoof.rotation.y = Math.PI / 4;
    topRoof.position.y = towerH + 0.52;
    group.add(topRoof);
  }

  enableShadows(group);
  return { group, windowMaterials, spawnAge: 0 };
}

export function createDecorMesh(type: DecorType): DecorMeshHandle {
  const group = new THREE.Group();
  let lanternMat: THREE.MeshStandardMaterial | undefined;
  let lanternLight: THREE.PointLight | undefined;

  if (type === 'path') {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.05, 1.46), MAT_ROAD);
    pad.position.y = 0.015;
    group.add(pad);

    const slabs: Array<[number, number, number, number]> = [
      [-0.36, -0.32, 0.44, 0.36],
      [0.24, -0.26, 0.48, 0.42],
      [-0.22, 0.26, 0.5, 0.38],
      [0.34, 0.3, 0.38, 0.42],
    ];
    for (const [sx, sz, sw, sd] of slabs) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.025, sd), MAT_STONE_LIGHT);
      slab.position.set(sx, 0.045, sz);
      group.add(slab);
    }
  } else if (type === 'sakura') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.52, 7), MAT_WOOD_DARK);
    trunk.position.y = 0.26;
    group.add(trunk);

    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), MAT_SAKURA_1);
    crown1.scale.set(1.15, 0.78, 1.1);
    crown1.position.set(-0.08, 0.68, 0.05);
    group.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 1), MAT_SAKURA_2);
    crown2.scale.set(1.1, 0.75, 1.05);
    crown2.position.set(0.2, 0.62, -0.14);
    group.add(crown2);

    const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), MAT_SAKURA_2);
    crown3.position.set(-0.22, 0.58, -0.16);
    group.add(crown3);
  } else if (type === 'lantern') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 6), MAT_STONE);
    base.position.y = 0.06;
    group.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.44, 6), MAT_STONE);
    pillar.position.y = 0.34;
    group.add(pillar);

    lanternMat = new THREE.MeshStandardMaterial({
      color: '#fff1cc',
      emissive: '#ffaa44',
      emissiveIntensity: 0,
      roughness: 0.35,
    });
    const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), lanternMat);
    fireBox.position.y = 0.64;
    group.add(fireBox);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.16, 6), MAT_STONE);
    roof.position.y = 0.82;
    group.add(roof);

    lanternLight = new THREE.PointLight('#ffaa44', 0, 3.6, 1.8);
    lanternLight.position.y = 0.68;
    group.add(lanternLight);
  } else if (type === 'pond') {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 0.06, 12), MAT_WATER);
    basin.position.y = 0.03;
    group.add(basin);

    // 周囲の庭石
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), i % 2 === 0 ? MAT_STONE : MAT_MOSS);
      r.position.set(Math.cos(a) * 0.58, 0.08, Math.sin(a) * 0.58);
      group.add(r);
    }

    // 小さな朱色の太鼓橋
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.07, 0.28), MAT_VERMILION);
    bridge.position.y = 0.16;
    group.add(bridge);

    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.04), MAT_VERMILION);
    railL.position.set(0, 0.23, 0.13);
    group.add(railL);

    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.04), MAT_VERMILION);
    railR.position.set(0, 0.23, -0.13);
    group.add(railR);
  } else if (type === 'bamboo_garden') {
    const gravel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.04, 1.24), MAT_GRAVEL);
    gravel.position.y = 0.02;
    group.add(gravel);

    const stalks: Array<[number, number, number]> = [
      [-0.3, 0.92, -0.22],
      [-0.1, 1.08, -0.32],
      [0.2, 0.84, -0.18],
      [0.32, 0.96, 0.14],
      [-0.24, 0.74, 0.22],
    ];
    for (const [bx, bh, bz] of stalks) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, bh, 6), MAT_BAMBOO);
      stalk.position.set(bx, bh / 2, bz);
      group.add(stalk);

      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 5), MAT_PINE);
      leaf.position.set(bx, bh + 0.04, bz);
      group.add(leaf);
    }

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), MAT_MOSS);
    rock.position.set(0.06, 0.1, 0.26);
    group.add(rock);
  } else if (type === 'jizo') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), MAT_STONE);
    base.position.y = 0.07;
    group.add(base);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 8), MAT_STONE_LIGHT);
    body.position.y = 0.29;
    group.add(body);

    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.06), MAT_RED_CLOTH);
    bib.position.set(0, 0.3, 0.12);
    group.add(bib);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), MAT_STONE_LIGHT);
    head.position.y = 0.5;
    group.add(head);

    // 小さな覆い屋根
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), MAT_WOOD_DARK);
    postL.position.set(-0.24, 0.42, 0);
    group.add(postL);

    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), MAT_WOOD_DARK);
    postR.position.set(0.24, 0.42, 0);
    group.add(postR);

    const roof = createGableRoof(0.62, 0.56, 0.2, MAT_WOOD_DARK);
    roof.position.y = 0.74;
    group.add(roof);
  }

  enableShadows(group);
  return { type, group, lanternMat, lanternLight, spawnAge: 0 };
}

export function createNaturePropMesh(prop: NaturePropType): THREE.Group | null {
  if (prop === 'none') return null;
  const group = new THREE.Group();

  if (prop === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.42, 6), MAT_WOOD_DARK);
    trunk.position.y = 0.21;
    group.add(trunk);

    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.32, 7), MAT_PINE);
    tier1.position.y = 0.48;
    group.add(tier1);

    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 7), MAT_PINE);
    tier2.position.y = 0.7;
    group.add(tier2);

    const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 7), MAT_PINE);
    tier3.position.y = 0.88;
    group.add(tier3);
  } else if (prop === 'bamboo') {
    const stalks: Array<[number, number, number]> = [
      [-0.18, 0.72, -0.1],
      [0.14, 0.88, 0.08],
      [-0.02, 0.62, 0.18],
      [0.2, 0.56, -0.16],
    ];
    for (const [bx, bh, bz] of stalks) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, bh, 6), MAT_BAMBOO);
      stalk.position.set(bx, bh / 2, bz);
      group.add(stalk);

      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.18, 5), MAT_PINE);
      leaf.position.set(bx, bh + 0.04, bz);
      group.add(leaf);
    }
  } else if (prop === 'rock') {
    const rock1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), MAT_STONE);
    rock1.scale.set(1.2, 0.75, 1.0);
    rock1.position.set(-0.08, 0.12, 0.04);
    group.add(rock1);

    const rock2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), MAT_MOSS);
    rock2.scale.set(1.1, 0.7, 1.1);
    rock2.position.set(0.18, 0.08, -0.1);
    group.add(rock2);
  }

  enableShadows(group);
  return group;
}

function applyGhostMaterial(group: THREE.Group): THREE.Group {
  const ghostMat = new THREE.MeshStandardMaterial({
    color: '#fff6de',
    emissive: '#d4a64a',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = ghostMat;
      child.castShadow = false;
      child.receiveShadow = false;
    }
  });
  return group;
}

export function createGhostBuildingMesh(
  type: DayBuildingType,
  level: BuildingLevel
): THREE.Group {
  const { group } = createDayBuildingMesh(type, level);
  return applyGhostMaterial(group);
}

export function createGhostDecorMesh(type: DecorType): THREE.Group {
  const { group } = createDecorMesh(type);
  return applyGhostMaterial(group);
}
