import * as THREE from 'three';
import { GRID_SIZE, ROAD_ROW_Z } from '../core/definitions';

export const TILE_SIZE = 1.5;

export interface BoardTileCoord {
  x: number;
  z: number;
}

export function tileToWorld(x: number, z: number): THREE.Vector3 {
  const offset = ((GRID_SIZE - 1) * TILE_SIZE) / 2;
  return new THREE.Vector3(x * TILE_SIZE - offset, 0, z * TILE_SIZE - offset);
}

export class BoardMesh {
  public readonly group = new THREE.Group();
  public readonly pickables: THREE.Mesh[] = [];

  private readonly hoverRing: THREE.Mesh;
  private readonly rangeRings: THREE.Mesh[] = [];
  private readonly wardRings: THREE.Mesh[][] = [];
  private readonly roadLanternLights: THREE.PointLight[] = [];
  private readonly roadLanternCores: THREE.MeshStandardMaterial[] = [];

  constructor() {
    this.buildSeamlessLandscape();
    this.buildGridTiles();
    this.buildTownBoundary();
    this.buildExtendedRoadAndDecor();

    // ホバーハイライト
    const ringGeo = new THREE.RingGeometry(TILE_SIZE * 0.42, TILE_SIZE * 0.49, 4);
    ringGeo.rotateZ(Math.PI / 4);
    ringGeo.rotateX(-Math.PI / 2);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: '#f2c14e',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    this.hoverRing = new THREE.Mesh(ringGeo, hoverMat);
    this.hoverRing.position.y = 0.05;
    this.hoverRing.visible = false;
    this.group.add(this.hoverRing);

    // 影響範囲プレビュー（最大8方向：火の見櫓の3×3にも対応）
    for (let i = 0; i < 8; i++) {
      const rGeo = new THREE.PlaneGeometry(TILE_SIZE * 0.88, TILE_SIZE * 0.88);
      rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: '#6ce5d8',
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(rGeo, rMat);
      mesh.position.y = 0.035;
      mesh.visible = false;
      this.group.add(mesh);
      this.rangeRings.push(mesh);
    }

    // 結界表示用リング
    for (let z = 0; z < GRID_SIZE; z++) {
      const row: THREE.Mesh[] = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        const wGeo = new THREE.RingGeometry(TILE_SIZE * 0.32, TILE_SIZE * 0.37, 24);
        wGeo.rotateX(-Math.PI / 2);
        const wMat = new THREE.MeshBasicMaterial({
          color: '#f7efd2',
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(wGeo, wMat);
        const pos = tileToWorld(x, z);
        ring.position.set(pos.x, 0.04, pos.z);
        ring.visible = false;
        this.group.add(ring);
        row.push(ring);
      }
      this.wardRings.push(row);
    }
  }

  /**
   * 盤面が宙に浮かないよう、地続きの広大な里山フィールド・小川・遠景の山並みを敷く
   */
  private buildSeamlessLandscape(): void {
    // 広大な地続きの草地（遠方はフォグで背景の霞へ自然に溶け込む）
    const groundGeo = new THREE.CircleGeometry(52, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#88946e',
      roughness: 0.96,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -0.07;
    ground.receiveShadow = true;
    this.group.add(ground);

    // 町の外側を流れる穏やかな小川（奥側と手前側に1本ずつ、対称に川辺の風情）
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#527f8a',
      roughness: 0.35,
      metalness: 0.1,
    });
    const bankStoneMat = new THREE.MeshStandardMaterial({ color: '#8f887d', roughness: 0.92 });

    const riverZ = -8.4;
    const river = new THREE.Mesh(new THREE.PlaneGeometry(54, 1.55), waterMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, -0.045, riverZ);
    river.receiveShadow = true;
    this.group.add(river);

    // 岸辺の石を点在
    for (let x = -14; x <= 14; x += 2.8) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), bankStoneMat);
      rock.scale.set(1.3, 0.55, 0.9);
      rock.position.set(x + 0.5, -0.02, riverZ + (x % 2 === 0 ? 0.85 : -0.85));
      rock.receiveShadow = true;
      this.group.add(rock);
    }

    // 周囲の緩やかな里山（丘）と木立
    const hillMat1 = new THREE.MeshStandardMaterial({ color: '#78885e', roughness: 0.95 });
    const hillMat2 = new THREE.MeshStandardMaterial({ color: '#6b7c54', roughness: 0.95 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c3f2b', roughness: 0.9 });
    const pineMat = new THREE.MeshStandardMaterial({ color: '#3b593e', roughness: 0.92 });
    const sakuraMat = new THREE.MeshStandardMaterial({ color: '#e2a3b4', roughness: 0.88 });

    // 外周のなだらかな丘（建築エリア 7×7 = 半径 ~5.25 の外側に配置）
    const hills: Array<[number, number, number, number, boolean]> = [
      [-11.5, -10.5, 4.8, 1.6, false],
      [-5.5, -13.5, 5.5, 2.0, true],
      [2.0, -14.0, 5.2, 1.8, false],
      [9.5, -12.0, 5.0, 1.9, true],
      [14.0, -6.5, 4.4, 1.4, false],
      [-14.2, -5.8, 4.2, 1.3, true],
      [-12.5, 7.5, 4.5, 1.3, false],
      [12.8, 7.2, 4.6, 1.4, true],
      [-6.5, 12.2, 5.0, 1.5, true],
      [6.2, 12.4, 4.8, 1.4, false],
    ];
    for (const [hx, hz, radius, height, dark] of hills) {
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(radius, height, 9),
        dark ? hillMat2 : hillMat1
      );
      hill.position.set(hx, height / 2 - 0.25, hz);
      hill.receiveShadow = true;
      this.group.add(hill);
    }

    // 周囲に点在する里山の木立（松＋ところどころ桜）
    const treeCoords: Array<[number, number, number, boolean]> = [
      [-7.2, -4.8, 1.0, false],
      [-8.4, -2.5, 1.15, true],
      [-6.8, -6.4, 0.9, false],
      [-9.8, -6.8, 1.25, false],
      [7.2, -4.6, 1.05, false],
      [8.6, -2.6, 1.1, true],
      [6.9, -6.5, 0.95, false],
      [10.2, -6.2, 1.2, false],
      [-7.4, 4.4, 1.0, false],
      [-8.8, 2.5, 1.1, false],
      [-6.6, 6.8, 0.95, true],
      [7.4, 4.5, 1.05, false],
      [8.9, 2.6, 1.15, false],
      [6.8, 6.9, 0.9, true],
      [-3.2, -6.8, 0.95, false],
      [3.4, -6.7, 1.0, false],
      [-2.8, 7.2, 0.9, false],
      [2.9, 7.3, 0.95, false],
      [-11.2, 2.2, 1.2, false],
      [11.4, -2.2, 1.2, false],
    ];

    for (const [tx, tz, sc, isSakura] of treeCoords) {
      const tree = new THREE.Group();
      tree.position.set(tx, -0.05, tz);
      tree.scale.setScalar(sc);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.45, 6), trunkMat);
      trunk.position.y = 0.22;
      trunk.castShadow = true;
      tree.add(trunk);

      if (isSakura) {
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 1), sakuraMat);
        crown.scale.set(1.15, 0.78, 1.1);
        crown.position.y = 0.65;
        crown.castShadow = true;
        tree.add(crown);
      } else {
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.42, 7), pineMat);
        c1.position.y = 0.55;
        c1.castShadow = true;
        tree.add(c1);

        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.36, 7), pineMat);
        c2.position.y = 0.85;
        c2.castShadow = true;
        tree.add(c2);
      }

      this.group.add(tree);
    }

    // 周囲のささやかな田畑パッチ（手前左右に少しだけ和の里山感）
    const fieldMat = new THREE.MeshStandardMaterial({ color: '#9aa16e', roughness: 0.95 });
    const fields: Array<[number, number, number, number]> = [
      [-8.5, 6.2, 2.6, 1.8],
      [8.5, 6.2, 2.6, 1.8],
      [-9.0, -4.6, 2.2, 1.6],
      [9.0, -4.6, 2.2, 1.6],
    ];
    for (const [fx, fz, fw, fd] of fields) {
      const patch = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.03, fd), fieldMat);
      patch.position.set(fx, -0.045, fz);
      patch.receiveShadow = true;
      this.group.add(patch);
    }
  }

  /**
   * 7×7 建築エリアの地面タイル（周囲の草地と自然につながるトーン）
   */
  private buildGridTiles(): void {
    const grassLight = new THREE.MeshStandardMaterial({ color: '#839366', roughness: 0.93 });
    const grassDark = new THREE.MeshStandardMaterial({ color: '#7a8a5e', roughness: 0.93 });
    const roadMat = new THREE.MeshStandardMaterial({ color: '#9c9282', roughness: 0.88 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#b5ab9b', roughness: 0.85 });

    const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.05, 0.06, TILE_SIZE - 0.05);
    const roadTileGeo = new THREE.BoxGeometry(TILE_SIZE, 0.06, TILE_SIZE - 0.04);

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isRoad = z === ROAD_ROW_Z;
        const pos = tileToWorld(x, z);
        const mat = isRoad ? roadMat : (x + z) % 2 === 0 ? grassLight : grassDark;
        const mesh = new THREE.Mesh(isRoad ? roadTileGeo : tileGeo, mat);
        mesh.position.set(pos.x, -0.03, pos.z);
        mesh.receiveShadow = true;
        mesh.userData = { tileX: x, tileZ: z };
        this.group.add(mesh);
        this.pickables.push(mesh);

        if (isRoad) {
          for (let i = 0; i < 3; i++) {
            const slab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.54), stoneMat);
            slab.position.set(
              pos.x + (i - 1) * 0.46,
              0.006,
              pos.z + (i % 2 === 0 ? 0.16 : -0.16)
            );
            slab.receiveShadow = true;
            this.group.add(slab);
          }
        }
      }
    }
  }

  /**
   * 浮かない「町境」表現：低い石縁と角の木の杭で、建築可能エリアの境界を品よく示す
   */
  private buildTownBoundary(): void {
    const half = (GRID_SIZE * TILE_SIZE) / 2;
    const curbMat = new THREE.MeshStandardMaterial({ color: '#8f8679', roughness: 0.9 });
    const postMat = new THREE.MeshStandardMaterial({ color: '#6b4d35', roughness: 0.85 });

    // 奥と手前の低い石縁（街道のない辺）
    const horizGeo = new THREE.BoxGeometry(GRID_SIZE * TILE_SIZE + 0.16, 0.08, 0.12);
    const northCurb = new THREE.Mesh(horizGeo, curbMat);
    northCurb.position.set(0, 0.01, -half - 0.04);
    northCurb.receiveShadow = true;
    this.group.add(northCurb);

    const southCurb = new THREE.Mesh(horizGeo, curbMat);
    southCurb.position.set(0, 0.01, half + 0.04);
    southCurb.receiveShadow = true;
    this.group.add(southCurb);

    // 左右は旧街道（中央1マス分）を空けて2分割の石縁
    const sideLen = 3 * TILE_SIZE;
    const vertGeo = new THREE.BoxGeometry(0.12, 0.08, sideLen);
    const sideZOffsets = [-(TILE_SIZE / 2 + sideLen / 2), TILE_SIZE / 2 + sideLen / 2];
    for (const sx of [-half - 0.04, half + 0.04]) {
      for (const sz of sideZOffsets) {
        const curb = new THREE.Mesh(vertGeo, curbMat);
        curb.position.set(sx, 0.01, sz);
        curb.receiveShadow = true;
        this.group.add(curb);
      }
    }

    // 四隅の木杭（町境の目印）
    const corners: Array<[number, number]> = [
      [-half - 0.04, -half - 0.04],
      [half + 0.04, -half - 0.04],
      [-half - 0.04, half + 0.04],
      [half + 0.04, half + 0.04],
    ];
    for (const [cx, cz] of corners) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.34, 6), postMat);
      post.position.set(cx, 0.14, cz);
      post.castShadow = true;
      this.group.add(post);
    }
  }

  /**
   * 旧街道を左右の霧の彼方まで延伸し、街道沿いに石灯籠を配置
   */
  private buildExtendedRoadAndDecor(): void {
    const half = (GRID_SIZE * TILE_SIZE) / 2;
    const roadZ = tileToWorld(0, ROAD_ROW_Z).z;
    const roadMat = new THREE.MeshStandardMaterial({ color: '#9c9282', roughness: 0.88 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#b5ab9b', roughness: 0.85 });

    // 左右それぞれの延伸街道（長さ22ユニット、霧の中まで続く）
    const extLen = 22;
    const extGeo = new THREE.BoxGeometry(extLen, 0.055, TILE_SIZE - 0.04);

    for (const dir of [-1, 1]) {
      const extRoad = new THREE.Mesh(extGeo, roadMat);
      extRoad.position.set(dir * (half + extLen / 2), -0.032, roadZ);
      extRoad.receiveShadow = true;
      this.group.add(extRoad);

      // 延伸街道上の敷石
      for (let dist = 0.8; dist < 14; dist += 1.5) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.018, 0.56), stoneMat);
        slab.position.set(
          dir * (half + dist),
          0.003,
          roadZ + (Math.round(dist) % 2 === 0 ? 0.18 : -0.18)
        );
        slab.receiveShadow = true;
        this.group.add(slab);
      }
    }

    // 町入口の石灯籠4基（対称）＋遠景街道の石灯籠4基
    const lanternMat = new THREE.MeshStandardMaterial({ color: '#8f8b84', roughness: 0.9 });
    const lanternPositions: Array<[number, number, boolean]> = [
      [-half - 0.15, roadZ - 0.95, true],
      [-half - 0.15, roadZ + 0.95, true],
      [half + 0.15, roadZ - 0.95, true],
      [half + 0.15, roadZ + 0.95, true],
      [-half - 4.8, roadZ - 0.95, false],
      [half + 4.8, roadZ + 0.95, false],
    ];

    for (const [lx, lz, hasLight] of lanternPositions) {
      const lantern = new THREE.Group();
      lantern.position.set(lx, 0, lz);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.34, 6), lanternMat);
      pillar.position.y = 0.17;
      pillar.castShadow = true;
      lantern.add(pillar);

      const coreMat = new THREE.MeshStandardMaterial({
        color: '#fff1cc',
        emissive: '#ffaa44',
        emissiveIntensity: 0,
        roughness: 0.4,
      });
      this.roadLanternCores.push(coreMat);

      const fireBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), coreMat);
      fireBox.position.y = 0.4;
      lantern.add(fireBox);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 4), lanternMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.53;
      roof.castShadow = true;
      lantern.add(roof);

      if (hasLight) {
        const light = new THREE.PointLight('#ffaa44', 0, 3.0, 2);
        light.position.y = 0.45;
        lantern.add(light);
        this.roadLanternLights.push(light);
      }

      this.group.add(lantern);
    }
  }

  public setHover(
    coord: BoardTileCoord | null,
    isValid: boolean,
    affectedCoords: BoardTileCoord[],
    rangeColor: string
  ): void {
    if (!coord) {
      this.hoverRing.visible = false;
      for (const r of this.rangeRings) r.visible = false;
      return;
    }

    const pos = tileToWorld(coord.x, coord.z);
    this.hoverRing.position.set(pos.x, 0.055, pos.z);
    (this.hoverRing.material as THREE.MeshBasicMaterial).color.set(isValid ? '#f4c75c' : '#d9534f');
    this.hoverRing.visible = true;

    for (let i = 0; i < this.rangeRings.length; i++) {
      const ring = this.rangeRings[i];
      if (i < affectedCoords.length) {
        const aPos = tileToWorld(affectedCoords[i].x, affectedCoords[i].z);
        ring.position.set(aPos.x, 0.035, aPos.z);
        (ring.material as THREE.MeshBasicMaterial).color.set(rangeColor);
        ring.visible = true;
      } else {
        ring.visible = false;
      }
    }
  }

  public updateWardMap(wardedMask: boolean[][]): void {
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        this.wardRings[z][x].visible = wardedMask[z][x];
      }
    }
  }

  public updateVisuals(nightFactor: number, elapsedTime: number): void {
    const flicker = 0.92 + Math.sin(elapsedTime * 5.2) * 0.08;
    for (const mat of this.roadLanternCores) {
      mat.emissiveIntensity = nightFactor * 1.45 * flicker;
    }
    for (const light of this.roadLanternLights) {
      light.intensity = nightFactor * 1.3 * flicker;
    }

    const pulse = 0.78 + Math.sin(elapsedTime * 2.2) * 0.22;
    const baseOpacity = THREE.MathUtils.lerp(0.18, 0.48, nightFactor) * pulse;
    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const ring = this.wardRings[z][x];
        if (ring.visible) {
          (ring.material as THREE.MeshBasicMaterial).opacity = baseOpacity;
          ring.rotation.z = elapsedTime * 0.25;
        }
      }
    }
  }
}
