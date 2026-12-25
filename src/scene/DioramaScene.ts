import * as THREE from 'three';
import { GRID_SIZE } from '../core/definitions';
import type { BuildingLevel, DayBuildingType, DecorType, TileData } from '../core/types';
import { BoardMesh, type BoardTileCoord, tileToWorld } from './BoardMesh';
import {
  type BuildingMeshHandle,
  type DecorMeshHandle,
  createDayBuildingMesh,
  createDecorMesh,
  createGhostBuildingMesh,
  createGhostDecorMesh,
  createNaturePropMesh,
} from './DayBuildings';
import { LightingManager } from './LightingManager';
import { LivingWorld } from './LivingWorld';
import {
  createNightOverlayMesh,
  type NightOverlayHandle,
  updateNightOverlayVisuals,
} from './NightOverlays';

export type GhostSpec =
  | { kind: 'building'; type: DayBuildingType; level: BuildingLevel }
  | { kind: 'decor'; type: DecorType };

export interface SceneCallbacks {
  onTileHover: (coord: BoardTileCoord | null) => void;
  onTileClick: (coord: BoardTileCoord) => void;
}

export class DioramaScene {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly scene = new THREE.Scene();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly camera: THREE.OrthographicCamera;
  private readonly lighting: LightingManager;
  private readonly board: BoardMesh;
  private readonly livingWorld: LivingWorld;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private lastHoverKey = '';

  private readonly dayMeshes = new Map<string, BuildingMeshHandle>();
  private readonly decorMeshes = new Map<string, DecorMeshHandle>();
  private readonly nightMeshes = new Map<string, NightOverlayHandle>();
  private readonly natureMeshes = new Map<string, THREE.Group>();

  private ghostGroup: THREE.Group | null = null;
  private ghostKey = '';

  private cameraAngle = Math.PI / 4;
  private targetCameraAngle = Math.PI / 4;
  private zoomLevel = 1.0;
  private readonly frustumBase = 9.7;

  private readonly clock = new THREE.Clock();
  private rafId = 0;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    const halfH = this.frustumBase;
    const halfW = halfH * aspect;
    this.camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, -30, 80);
    this.updateCameraPosition();

    this.lighting = new LightingManager(this.scene);
    this.board = new BoardMesh();
    this.scene.add(this.board.group);

    this.livingWorld = new LivingWorld();
    this.scene.add(this.livingWorld.group);

    this.bindEvents();
    this.animate();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.addEventListener('click', this.handleClick);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener('click', this.handleClick);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.dispose();
  }

  public rotateCamera(direction: 1 | -1): void {
    this.targetCameraAngle += (Math.PI / 2) * direction;
  }

  public setNightMode(isNight: boolean): void {
    this.lighting.setTargetNight(isNight);
  }

  public setTownBustle(totalBustle: number): void {
    this.livingWorld.setTownBustle(totalBustle);
  }

  public projectTileToScreen(x: number, z: number, yOffset = 1.15): { x: number; y: number } {
    const world = tileToWorld(x, z);
    world.y += yOffset;
    world.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: ((world.x + 1) / 2) * rect.width + rect.left,
      y: ((-world.y + 1) / 2) * rect.height + rect.top,
    };
  }

  public syncBoard(grid: TileData[][], wardedMask: boolean[][]): void {
    this.board.updateWardMap(wardedMask);

    for (let z = 0; z < GRID_SIZE; z++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const tile = grid[z][x];
        const key = `${x},${z}`;

        // 自然物の差分同期
        const existingNature = this.natureMeshes.get(key);
        const existingNatureType = existingNature?.userData.natureProp ?? 'none';
        const desiredNature = tile.dayBuilding === null && tile.decor === null ? tile.natureProp : 'none';
        if (existingNatureType !== desiredNature) {
          if (existingNature) {
            this.scene.remove(existingNature);
            this.natureMeshes.delete(key);
          }
          if (desiredNature !== 'none') {
            const propGroup = createNaturePropMesh(desiredNature);
            if (propGroup) {
              propGroup.userData.natureProp = desiredNature;
              const pos = tileToWorld(x, z);
              propGroup.position.set(pos.x, 0, pos.z);
              this.scene.add(propGroup);
              this.natureMeshes.set(key, propGroup);
            }
          }
        }

        // 道・装飾品の差分同期
        const existingDecor = this.decorMeshes.get(key);
        const existingDecorType = existingDecor?.type ?? null;
        if (existingDecorType !== tile.decor) {
          if (existingDecor) {
            this.scene.remove(existingDecor.group);
            this.decorMeshes.delete(key);
          }
          if (tile.decor) {
            const handle = createDecorMesh(tile.decor);
            const pos = tileToWorld(x, z);
            handle.group.position.set(pos.x, 0, pos.z);
            handle.group.scale.setScalar(0.01);
            this.scene.add(handle.group);
            this.decorMeshes.set(key, handle);
          }
        }

        // 表建物の差分同期
        const existingDay = this.dayMeshes.get(key);
        const existingDaySig = existingDay
          ? `${existingDay.group.userData.buildingType}:${existingDay.group.userData.level}`
          : '';
        const desiredDaySig = tile.dayBuilding ? `${tile.dayBuilding}:${tile.level}` : '';
        if (existingDaySig !== desiredDaySig) {
          if (existingDay) {
            this.scene.remove(existingDay.group);
            this.dayMeshes.delete(key);
          }
          if (tile.dayBuilding) {
            const handle = createDayBuildingMesh(tile.dayBuilding, tile.level);
            handle.group.userData.buildingType = tile.dayBuilding;
            handle.group.userData.level = tile.level;
            const pos = tileToWorld(x, z);
            handle.group.position.set(pos.x, 0, pos.z);
            handle.group.scale.setScalar(0.01);
            this.scene.add(handle.group);
            this.dayMeshes.set(key, handle);
          }
        }

        // 裏営業装飾の差分同期
        const existingNight = this.nightMeshes.get(key);
        const existingNightType = existingNight?.type ?? null;
        if (existingNightType !== tile.nightOverlay) {
          if (existingNight) {
            this.scene.remove(existingNight.group);
            this.nightMeshes.delete(key);
          }
          if (tile.nightOverlay) {
            const handle = createNightOverlayMesh(tile.nightOverlay);
            const pos = tileToWorld(x, z);
            handle.group.position.set(pos.x, 0, pos.z);
            this.scene.add(handle.group);
            this.nightMeshes.set(key, handle);
          }
        }
      }
    }
  }

  public setHoverVisual(
    coord: BoardTileCoord | null,
    isValid: boolean,
    affectedCoords: BoardTileCoord[],
    rangeColor: string,
    ghost?: GhostSpec | null
  ): void {
    this.board.setHover(coord, isValid, affectedCoords, rangeColor);

    if (!coord || !ghost || !isValid) {
      if (this.ghostGroup) {
        this.scene.remove(this.ghostGroup);
        this.ghostGroup = null;
        this.ghostKey = '';
      }
      return;
    }

    const nextKey =
      ghost.kind === 'building' ? `b:${ghost.type}:${ghost.level}` : `d:${ghost.type}`;
    if (this.ghostKey !== nextKey || !this.ghostGroup) {
      if (this.ghostGroup) this.scene.remove(this.ghostGroup);
      this.ghostGroup =
        ghost.kind === 'building'
          ? createGhostBuildingMesh(ghost.type, ghost.level)
          : createGhostDecorMesh(ghost.type);
      this.ghostKey = nextKey;
      this.scene.add(this.ghostGroup);
    }

    const pos = tileToWorld(coord.x, coord.z);
    this.ghostGroup.position.set(pos.x, 0.04, pos.z);
  }

  private updateCameraPosition(): void {
    const radius = 22;
    const elevation = 16.5;
    this.camera.position.set(
      Math.cos(this.cameraAngle) * radius,
      elevation,
      Math.sin(this.cameraAngle) * radius
    );
    this.camera.lookAt(0, -0.3, 0);
  }

  private updateCameraFrustum(): void {
    const aspect = this.container.clientWidth / Math.max(1, this.container.clientHeight);
    const halfH = this.frustumBase / this.zoomLevel;
    const halfW = halfH * aspect;
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
  }

  private pickTile(event: PointerEvent | MouseEvent): BoardTileCoord | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.board.pickables, false);
    if (hits.length === 0) return null;

    const { tileX, tileZ } = hits[0].object.userData;
    if (typeof tileX === 'number' && typeof tileZ === 'number') {
      return { x: tileX, z: tileZ };
    }
    return null;
  }

  private readonly handleResize = (): void => {
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.updateCameraFrustum();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    const coord = this.pickTile(event);
    const key = coord ? `${coord.x},${coord.z}` : '';
    if (key !== this.lastHoverKey) {
      this.lastHoverKey = key;
      this.callbacks.onTileHover(coord);
    }
  };

  private readonly handlePointerLeave = (): void => {
    if (this.lastHoverKey !== '') {
      this.lastHoverKey = '';
      this.callbacks.onTileHover(null);
    }
  };

  private readonly handleClick = (event: MouseEvent): void => {
    const coord = this.pickTile(event);
    if (coord) {
      this.callbacks.onTileClick(coord);
    }
  };

  private readonly handleWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const delta = event.deltaY > 0 ? -0.08 : 0.08;
    this.zoomLevel = THREE.MathUtils.clamp(this.zoomLevel + delta, 0.72, 1.55);
    this.updateCameraFrustum();
  };

  private readonly animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (Math.abs(this.targetCameraAngle - this.cameraAngle) > 0.001) {
      this.cameraAngle += (this.targetCameraAngle - this.cameraAngle) * Math.min(1, dt * 8);
      this.updateCameraPosition();
    }

    this.lighting.update(dt);
    const nf = this.lighting.nightFactor;

    this.board.updateVisuals(nf, elapsed);
    this.livingWorld.update(dt, elapsed, nf);

    if (this.ghostGroup) {
      this.ghostGroup.position.y = 0.06 + Math.sin(elapsed * 4.5) * 0.03;
    }

    for (const handle of this.dayMeshes.values()) {
      if (handle.spawnAge < 1) {
        handle.spawnAge = Math.min(1, handle.spawnAge + dt * 4.2);
        const t = handle.spawnAge;
        const bounce = t < 0.7 ? (t / 0.7) * 1.08 : 1.08 - ((t - 0.7) / 0.3) * 0.08;
        handle.group.scale.set(bounce, bounce, bounce);
      }
      for (const mat of handle.windowMaterials) {
        if (mat.color.getHex() === 0xff6a2b) {
          // 鍛冶屋の炉は昼も赤く熾り、夜にさらに明るく
          mat.emissiveIntensity = 0.9 + nf * 1.4 + Math.sin(elapsed * 6) * 0.15;
        } else {
          mat.emissiveIntensity = nf * 0.85;
        }
      }
    }

    const lanternFlicker = 0.92 + Math.sin(elapsed * 5.0) * 0.08;
    for (const d of this.decorMeshes.values()) {
      if (d.spawnAge < 1) {
        d.spawnAge = Math.min(1, d.spawnAge + dt * 4.5);
        const t = d.spawnAge;
        const bounce = t < 0.7 ? (t / 0.7) * 1.06 : 1.06 - ((t - 0.7) / 0.3) * 0.06;
        d.group.scale.set(bounce, bounce, bounce);
      }
      if (d.lanternMat) d.lanternMat.emissiveIntensity = nf * 1.7 * lanternFlicker;
      if (d.lanternLight) d.lanternLight.intensity = nf * 1.7 * lanternFlicker;
    }

    for (const handle of this.nightMeshes.values()) {
      updateNightOverlayVisuals(handle, nf, elapsed);
    }

    this.renderer.render(this.scene, this.camera);
  };
}
