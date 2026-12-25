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
    this.buildBaseDiorama();
    this.buildGridTiles();
    this.buildRoadDecorations();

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

    // 結界表示用リング（全マス分）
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

  private buildBaseDiorama(): void {
    const boardSpan = GRID_SIZE * TILE_SIZE;

    // 土台の土層
    const earthGeo = new THREE.BoxGeometry(boardSpan + 0.55, 0.65, boardSpan + 0.55);
    const earthMat = new THREE.MeshStandardMaterial({
      color: '#5b4636',
      roughness: 0.95,
    });
    const earth = new THREE.Mesh(earthGeo, earthMat);
    earth.position.y = -0.38;
    earth.receiveShadow = true;
    this.group.add(earth);

    // 盆栽台風の漆黒木枠
    const frameGeo = new THREE.BoxGeometry(boardSpan + 0.95, 0.36, boardSpan + 0.95);
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#251e1b',
      roughness: 0.6,
      metalness: 0.1,
    });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.y = -0.78;
    frame.receiveShadow = true;
    frame.castShadow = true;
    this.group.add(frame);

    // 縁の杉材トリム
    const trimGeo = new THREE.BoxGeometry(boardSpan + 0.72, 0.12, boardSpan + 0.72);
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#8f6947',
      roughness: 0.8,
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.09;
    trim.receiveShadow = true;
    this.group.add(trim);
  }

  private buildGridTiles(): void {
    const grassLight = new THREE.MeshStandardMaterial({ color: '#7f8f63', roughness: 0.92 });
    const grassDark = new THREE.MeshStandardMaterial({ color: '#748559', roughness: 0.92 });
    const roadMat = new THREE.MeshStandardMaterial({ color: '#9c9282', roughness: 0.88 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#b5ab9b', roughness: 0.85 });

    const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.07, 0.12, TILE_SIZE - 0.07);
    const roadTileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.02, 0.09, TILE_SIZE - 0.06);

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const isRoad = z === ROAD_ROW_Z;
        const pos = tileToWorld(x, z);
        const mat = isRoad ? roadMat : (x + z) % 2 === 0 ? grassLight : grassDark;
        const mesh = new THREE.Mesh(isRoad ? roadTileGeo : tileGeo, mat);
        mesh.position.set(pos.x, isRoad ? -0.055 : -0.06, pos.z);
        mesh.receiveShadow = true;
        mesh.userData = { tileX: x, tileZ: z };
        this.group.add(mesh);
        this.pickables.push(mesh);

        if (isRoad) {
          // 石畳の敷石表現
          for (let i = 0; i < 3; i++) {
            const slab = new THREE.Mesh(
              new THREE.BoxGeometry(0.42, 0.025, 0.56),
              stoneMat
            );
            slab.position.set(
              pos.x + (i - 1) * 0.48,
              0.005,
              pos.z + (i % 2 === 0 ? 0.18 : -0.18)
            );
            slab.receiveShadow = true;
            this.group.add(slab);
          }
        }
      }
    }
  }

  private buildRoadDecorations(): void {
    // 旧街道の両端・両脇に対称に石灯籠を4基配置（夜にほのかに点灯）
    const endpoints = [
      { x: 0, z: ROAD_ROW_Z, dx: -0.62, dz: -0.58 },
      { x: 0, z: ROAD_ROW_Z, dx: -0.62, dz: 0.58 },
      { x: GRID_SIZE - 1, z: ROAD_ROW_Z, dx: 0.62, dz: -0.58 },
      { x: GRID_SIZE - 1, z: ROAD_ROW_Z, dx: 0.62, dz: 0.58 },
    ];
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#8f8b84', roughness: 0.9 });

    for (const ep of endpoints) {
      const basePos = tileToWorld(ep.x, ep.z);
      const lantern = new THREE.Group();
      lantern.position.set(basePos.x + ep.dx, 0, basePos.z + ep.dz);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.34, 6), stoneMat);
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

      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.12, 4), stoneMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.53;
      roof.castShadow = true;
      lantern.add(roof);

      const light = new THREE.PointLight('#ffaa44', 0, 2.8, 2);
      light.position.y = 0.45;
      lantern.add(light);
      this.roadLanternLights.push(light);

      this.group.add(lantern);
    }
  }

  public setHover(coord: BoardTileCoord | null, isValid: boolean, affectedCoords: BoardTileCoord[], rangeColor: string): void {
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
    // 街道の石灯籠
    const flicker = 0.92 + Math.sin(elapsedTime * 5.2) * 0.08;
    for (const mat of this.roadLanternCores) {
      mat.emissiveIntensity = nightFactor * 1.4 * flicker;
    }
    for (const light of this.roadLanternLights) {
      light.intensity = nightFactor * 1.2 * flicker;
    }

    // 結界リング（夜によりくっきり光る）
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
