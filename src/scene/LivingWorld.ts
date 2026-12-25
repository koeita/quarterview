import * as THREE from 'three';
import { GRID_SIZE, ROAD_ROW_Z } from '../core/definitions';
import { TILE_SIZE, tileToWorld } from './BoardMesh';

interface TravelerAgent {
  group: THREE.Group;
  direction: 1 | -1;
  speed: number;
  laneOffset: number;
  xPos: number;
  bobPhase: number;
}

interface YokaiAgent {
  group: THREE.Group;
  direction: 1 | -1;
  speed: number;
  laneOffset: number;
  xPos: number;
  phase: number;
  glowMat: THREE.MeshStandardMaterial;
}

const KIMONO_COLORS = ['#2e4361', '#7d4934', '#4d6145', '#7a333b', '#5d536b'];
const HAT_MAT = new THREE.MeshStandardMaterial({ color: '#c4a672', roughness: 0.9 });
const HEAD_MAT = new THREE.MeshStandardMaterial({ color: '#ecd5bc', roughness: 0.85 });
const DARK_CLOAK_MAT = new THREE.MeshStandardMaterial({ color: '#1b2033', roughness: 0.9 });

export class LivingWorld {
  public readonly group = new THREE.Group();

  private readonly travelers: TravelerAgent[] = [];
  private readonly yokais: YokaiAgent[] = [];
  private readonly fireflies: THREE.Points;
  private readonly fireflyBasePositions: Float32Array;
  private readonly fireflyMat: THREE.PointsMaterial;

  private readonly roadZWorld: number;
  private readonly halfSpan: number;
  private activeTravelerCount = 3;

  constructor() {
    this.roadZWorld = tileToWorld(0, ROAD_ROW_Z).z;
    // 街道の延伸先の霞の中から現れ、霞の中へ歩いていく
    this.halfSpan = (GRID_SIZE * TILE_SIZE) / 2 + 7.5;

    // 昼の旅人（最大10人プール）
    for (let i = 0; i < 10; i++) {
      const kimono = new THREE.MeshStandardMaterial({
        color: KIMONO_COLORS[i % KIMONO_COLORS.length],
        roughness: 0.85,
      });
      const person = new THREE.Group();

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.24, 7), kimono);
      body.position.y = 0.12;
      body.castShadow = true;
      person.add(body);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), HEAD_MAT);
      head.position.y = 0.27;
      person.add(head);

      // 旅人の笠（半数に装着）
      if (i % 2 === 0) {
        const hat = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.06, 8), HAT_MAT);
        hat.position.y = 0.32;
        hat.castShadow = true;
        person.add(hat);
      }

      const direction: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneOffset = direction === 1 ? 0.24 : -0.24;
      const xPos = -this.halfSpan + ((i + 0.5) / 10) * (this.halfSpan * 2);
      person.position.set(xPos, 0, this.roadZWorld + laneOffset);
      this.group.add(person);

      this.travelers.push({
        group: person,
        direction,
        speed: 0.55 + (i % 4) * 0.12,
        laneOffset,
        xPos,
        bobPhase: i * 1.1,
      });
    }

    // 夜の妖怪行列（提灯持ち＋人魂、6体プール）
    for (let i = 0; i < 6; i++) {
      const isWisp = i % 2 === 1;
      const yokai = new THREE.Group();
      const glowColor = isWisp ? '#4bc4be' : '#ff5a3c';
      const glowMat = new THREE.MeshStandardMaterial({
        color: isWisp ? '#b8fffb' : '#ff8c66',
        emissive: glowColor,
        emissiveIntensity: 0,
        roughness: 0.3,
      });

      if (isWisp) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), glowMat);
        orb.position.y = 0.38;
        yokai.add(orb);
      } else {
        const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 7), DARK_CLOAK_MAT);
        cloak.position.y = 0.15;
        yokai.add(cloak);

        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), glowMat);
        lantern.position.set(0.12, 0.26, 0);
        yokai.add(lantern);
      }

      const direction: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneOffset = direction === 1 ? 0.28 : -0.28;
      const xPos = -this.halfSpan + ((i + 0.5) / 6) * (this.halfSpan * 2);
      yokai.position.set(xPos, 0, this.roadZWorld + laneOffset);
      yokai.visible = false;
      this.group.add(yokai);

      this.yokais.push({
        group: yokai,
        direction,
        speed: 0.42 + (i % 3) * 0.11,
        laneOffset,
        xPos,
        phase: i * 1.6,
        glowMat,
      });
    }

    // 夜の蛍・鬼火パーティクル（盤面全体をゆっくり漂う）
    const count = 36;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const amber = new THREE.Color('#f2b857');
    const cyan = new THREE.Color('#5be0d8');

    for (let i = 0; i < count; i++) {
      const px = (Math.random() - 0.5) * GRID_SIZE * TILE_SIZE * 0.95;
      const py = 0.4 + Math.random() * 1.8;
      const pz = (Math.random() - 0.5) * GRID_SIZE * TILE_SIZE * 0.95;
      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      const c = i % 3 === 0 ? cyan : amber;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    this.fireflyBasePositions = positions.slice();
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.fireflyMat = new THREE.PointsMaterial({
      size: 0.14,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.fireflies = new THREE.Points(geo, this.fireflyMat);
    this.group.add(this.fireflies);
  }

  public setTownBustle(totalBustle: number): void {
    // 賑わいに応じて旅人の数を 2〜10人 で増減
    this.activeTravelerCount = Math.max(2, Math.min(this.travelers.length, 2 + Math.floor(totalBustle / 3)));
  }

  public update(dt: number, elapsedTime: number, nightFactor: number): void {
    const dayVis = THREE.MathUtils.smoothstep(1 - nightFactor, 0.2, 0.8);
    const nightVis = THREE.MathUtils.smoothstep(nightFactor, 0.25, 0.85);

    // 昼の旅人
    this.travelers.forEach((t, idx) => {
      const shouldShow = idx < this.activeTravelerCount && dayVis > 0.05;
      t.group.visible = shouldShow;
      if (!shouldShow) return;

      t.xPos += t.direction * t.speed * dt;
      if (t.xPos > this.halfSpan) t.xPos = -this.halfSpan;
      if (t.xPos < -this.halfSpan) t.xPos = this.halfSpan;

      const bob = Math.abs(Math.sin(elapsedTime * 7 + t.bobPhase)) * 0.04;
      t.group.position.set(t.xPos, bob, this.roadZWorld + t.laneOffset);
      t.group.scale.setScalar(dayVis);
    });

    // 夜の妖怪行列
    this.yokais.forEach((y) => {
      y.group.visible = nightVis > 0.05;
      if (!y.group.visible) return;

      y.xPos += y.direction * y.speed * dt;
      if (y.xPos > this.halfSpan) y.xPos = -this.halfSpan;
      if (y.xPos < -this.halfSpan) y.xPos = this.halfSpan;

      const floatY = Math.sin(elapsedTime * 2.6 + y.phase) * 0.08;
      y.group.position.set(y.xPos, floatY, this.roadZWorld + y.laneOffset);
      y.group.scale.setScalar(nightVis);
      y.glowMat.emissiveIntensity = nightVis * 2.2;
    });

    // 夜の蛍・鬼火パーティクル
    this.fireflyMat.opacity = nightVis * 0.72;
    this.fireflies.visible = nightVis > 0.03;
    if (this.fireflies.visible) {
      const posAttr = this.fireflies.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length / 3; i++) {
        const bx = this.fireflyBasePositions[i * 3];
        const by = this.fireflyBasePositions[i * 3 + 1];
        const bz = this.fireflyBasePositions[i * 3 + 2];
        arr[i * 3] = bx + Math.sin(elapsedTime * 0.55 + i) * 0.35;
        arr[i * 3 + 1] = by + Math.sin(elapsedTime * 1.1 + i * 1.7) * 0.22;
        arr[i * 3 + 2] = bz + Math.cos(elapsedTime * 0.48 + i * 0.9) * 0.35;
      }
      posAttr.needsUpdate = true;
    }
  }
}
