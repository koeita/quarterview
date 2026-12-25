import * as THREE from 'three';

const DAY_BG = new THREE.Color('#ebe2cf');
const DUSK_BG = new THREE.Color('#8c4f4a');
const NIGHT_BG = new THREE.Color('#0c1322');

const DAY_SUN_COLOR = new THREE.Color('#fff4dd');
const DUSK_SUN_COLOR = new THREE.Color('#ff8e53');
const NIGHT_MOON_COLOR = new THREE.Color('#7ca3db');

const DAY_HEMI_SKY = new THREE.Color('#fff9ed');
const DAY_HEMI_GROUND = new THREE.Color('#8f7e68');
const NIGHT_HEMI_SKY = new THREE.Color('#1d2d52');
const NIGHT_HEMI_GROUND = new THREE.Color('#090d16');

export class LightingManager {
  public nightFactor = 0;
  private targetNightFactor = 0;

  private readonly scene: THREE.Scene;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly tempColor = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.scene.background = DAY_BG.clone();
    this.fog = new THREE.FogExp2(DAY_BG.getHex(), 0.014);
    this.scene.fog = this.fog;

    this.hemiLight = new THREE.HemisphereLight(DAY_HEMI_SKY, DAY_HEMI_GROUND, 0.95);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(DAY_SUN_COLOR, 1.55);
    this.dirLight.position.set(11, 18, 9);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(2048, 2048);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 50;
    const d = 10;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    // 影側が潰れすぎないための柔らかな補助光
    this.fillLight = new THREE.DirectionalLight('#b7c8e6', 0.35);
    this.fillLight.position.set(-10, 8, -8);
    this.scene.add(this.fillLight);
  }

  public setTargetNight(isNight: boolean): void {
    this.targetNightFactor = isNight ? 1 : 0;
  }

  public update(dt: number): void {
    const speed = 1.35;
    if (Math.abs(this.targetNightFactor - this.nightFactor) > 0.001) {
      const step = Math.min(1, dt * speed);
      this.nightFactor += (this.targetNightFactor - this.nightFactor) * Math.min(1, step * 2.8);
      if (Math.abs(this.targetNightFactor - this.nightFactor) < 0.003) {
        this.nightFactor = this.targetNightFactor;
      }
      this.applyLighting(this.nightFactor);
    }
  }

  private applyLighting(t: number): void {
    // 0 -> 0.45 -> 1 で逢魔が時（夕暮れ）を経由して墨紺へ
    if (t < 0.45) {
      const u = t / 0.45;
      this.tempColor.copy(DAY_BG).lerp(DUSK_BG, u);
      this.dirLight.color.copy(DAY_SUN_COLOR).lerp(DUSK_SUN_COLOR, u);
    } else {
      const u = (t - 0.45) / 0.55;
      this.tempColor.copy(DUSK_BG).lerp(NIGHT_BG, u);
      this.dirLight.color.copy(DUSK_SUN_COLOR).lerp(NIGHT_MOON_COLOR, u);
    }

    (this.scene.background as THREE.Color).copy(this.tempColor);
    this.fog.color.copy(this.tempColor);
    this.fog.density = THREE.MathUtils.lerp(0.012, 0.022, t);

    this.dirLight.intensity = THREE.MathUtils.lerp(1.55, 0.55, t);
    this.dirLight.position.set(
      THREE.MathUtils.lerp(11, -7, t),
      THREE.MathUtils.lerp(18, 14, t),
      THREE.MathUtils.lerp(9, -6, t)
    );

    this.hemiLight.color.copy(DAY_HEMI_SKY).lerp(NIGHT_HEMI_SKY, t);
    this.hemiLight.groundColor.copy(DAY_HEMI_GROUND).lerp(NIGHT_HEMI_GROUND, t);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.42, t);

    this.fillLight.intensity = THREE.MathUtils.lerp(0.35, 0.18, t);
  }
}
