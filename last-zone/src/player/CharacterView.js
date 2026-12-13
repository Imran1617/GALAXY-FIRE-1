import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, damp, dampAngle } from '../utils/math.js';

const OPERATIVE_MODEL_URL = new URL(
  '../../../assets/gf1_open_face_soldier.glb',
  import.meta.url,
).href;

const BONE_ALIASES = {
  Hips: ['GF1_Root', 'GF1_Pelvis'],
  Spine: ['GF1_Spine'],
  Spine2: ['GF1_Chest'],
  Neck: ['GF1_Neck'],
  Head: ['GF1_Head'],
  LeftShoulder: ['GF1_Shoulder_L'],
  LeftForeArm: ['GF1_Elbow_L'],
  LeftHand: ['GF1_Wrist_L'],
  RightShoulder: ['GF1_Shoulder_R'],
  RightForeArm: ['GF1_Elbow_R'],
  RightHand: ['GF1_Wrist_R'],
  LeftUpLeg: ['GF1_Hip_L'],
  LeftLeg: ['GF1_Knee_L'],
  LeftFoot: ['GF1_Ankle_L'],
  RightUpLeg: ['GF1_Hip_R'],
  RightLeg: ['GF1_Knee_R'],
  RightFoot: ['GF1_Ankle_R'],
};

const REQUIRED_BONES = [
  'GF1_Root',
  'GF1_Pelvis',
  'GF1_Spine',
  'GF1_Chest',
  'GF1_Neck',
  'GF1_Head',
  'GF1_Shoulder_L',
  'GF1_Elbow_L',
  'GF1_Wrist_L',
  'GF1_Shoulder_R',
  'GF1_Elbow_R',
  'GF1_Wrist_R',
  'GF1_Hip_L',
  'GF1_Knee_L',
  'GF1_Ankle_L',
  'GF1_Hip_R',
  'GF1_Knee_R',
  'GF1_Ankle_R',
];

/**
 * Loads the existing rigged GALAXY FIRE 1 operative asset.
 *
 * The simulation pawn remains PlayerSystem/PlayerController-owned. This class
 * only presents that pawn, using the embedded GLB skeleton and animation clips.
 */
export class CharacterView {
  constructor({ name = 'avatar' } = {}) {
    this.name = 'characterView';
    this.modelName = name;
    this.root = new THREE.Group();
    this.root.name = `${name}-root`;
    this.materials = [];
    this.bones = new Map();
    this.animationNames = [];
    this.loadedModel = false;
    this.downed = false;
    this._currentActionName = null;
    this._unsubscribe = [];
    this._tmpBox = new THREE.Box3();
    this._tmpSize = new THREE.Vector3();
    this._tmpCenter = new THREE.Vector3();
  }

  async init(game) {
    this.game = game;
    const renderer = game.services.require('renderer');
    this.player = game.services.get('player');
    this.camera = game.services.get('camera3p');
    this.combat = game.services.get('combat');

    const loader = new GLTFLoader();
    let gltf;
    try {
      gltf = await loader.loadAsync(OPERATIVE_MODEL_URL);
    } catch (error) {
      throw new Error(`GALAXY FIRE 1 open-face soldier GLB failed to load: ${error?.message ?? error}`);
    }

    if (!gltf.scene || !gltf.animations?.length) {
      throw new Error('GALAXY FIRE 1 operative GLB is missing its scene or animation clips');
    }

    this.model = new THREE.Group();
    this.model.name = `${this.modelName}-rigged-model`;
    this.model.add(gltf.scene);
    this.root.add(this.model);
    this.gltfScene = gltf.scene;

    // Normalize the authored GLB to the existing 1.8 m gameplay body height.
    this._tmpBox.setFromObject(gltf.scene);
    this._tmpBox.getSize(this._tmpSize);
    this._tmpBox.getCenter(this._tmpCenter);
    if (!Number.isFinite(this._tmpSize.y) || this._tmpSize.y < 0.2) {
      throw new Error('GALAXY FIRE 1 operative GLB has invalid model bounds');
    }
    const scale = 1.8 / this._tmpSize.y;
    gltf.scene.scale.setScalar(scale);
    gltf.scene.position.set(
      -this._tmpCenter.x * scale,
      -this._tmpBox.min.y * scale,
      -this._tmpCenter.z * scale,
    );

    gltf.scene.traverse((object) => {
      if (object.isBone && object.name) {
        const aliases = BONE_ALIASES[object.name] ?? [object.name];
        for (const alias of aliases) this.bones.set(alias, object);
      }
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      object.frustumCulled = true;
      // The GLB has a display carbine; gameplay weapons are owned by WeaponView.
      // Hide only the embedded display meshes to avoid drawing two rifles.
      if (/^(Carbine_|Handguard$|Barrel$|Stock$|Magazine$|Optic$)/.test(object.name)) {
        object.visible = false;
      }
      const list = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of list) {
        if (material && !this.materials.includes(material)) this.materials.push(material);
      }
    });

    const missingBones = REQUIRED_BONES.filter((name) => !this.bones.has(name));
    if (missingBones.length) {
      throw new Error(`GALAXY FIRE 1 operative rig is incomplete: ${missingBones.join(', ')}`);
    }

    // Keep the existing combat/weapon interface: WeaponView mounts to the
    // actual animated right wrist bone rather than a procedural hand group.
    this.hips = this.bones.get('GF1_Pelvis');
    this.arms = {
      left: {
        joint: this.bones.get('GF1_Shoulder_L'),
        elbow: this.bones.get('GF1_Elbow_L'),
        hand: this.bones.get('GF1_Wrist_L'),
      },
      right: {
        joint: this.bones.get('GF1_Shoulder_R'),
        elbow: this.bones.get('GF1_Elbow_R'),
        hand: this.bones.get('GF1_Wrist_R'),
      },
    };
    this.legs = {
      left: {
        joint: this.bones.get('GF1_Hip_L'),
        knee: this.bones.get('GF1_Knee_L'),
      },
      right: {
        joint: this.bones.get('GF1_Hip_R'),
        knee: this.bones.get('GF1_Knee_R'),
      },
    };

    this.mixer = new THREE.AnimationMixer(gltf.scene);
    this.actions = new Map();
    this.animationNames = gltf.animations.map((clip) => clip.name);
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      this.actions.set(clip.name, action);
    }

    this.idleAction = this._findAction('Idle', /(^| )idle$/i);
    this.runAction = this._findAction('Run', /(^| )run$/i);
    this.aimAction = this._findAction('Rifle aim idle', /Rifle.*aim/i);
    if (!this.idleAction || !this.runAction || !this.aimAction) {
      throw new Error('GALAXY FIRE 1 operative GLB must include Idle, Run and Aim animations');
    }

    this._playAction('idle', true);
    renderer.actorsGroup.add(this.root);
    this.view = {
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      yaw: 0,
      speed: 0,
      onGround: true,
      sprinting: false,
      moving: false,
    };
    this._syncFromPlayer(true);

    this.player?.controller?.events.on('jump', () => { this._jumping = true; });
    this.player?.controller?.events.on('land', () => { this._jumping = false; });
    this._unsubscribe.push(
      game.bus.on('combat:player:eliminated', () => { this.downed = true; }),
    );
    this.loadedModel = true;
  }

  _findAction(exactName, fallbackPattern) {
    const exact = this.actions.get(exactName);
    if (exact) return exact;
    for (const [name, action] of this.actions) {
      if (fallbackPattern.test(name)) return action;
    }
    return null;
  }

  _playAction(name, immediate = false) {
    if (name === this._currentActionName) return;
    const next = name === 'aim' ? this.aimAction : name === 'run' ? this.runAction : this.idleAction;
    const previous = this._currentActionName === 'aim'
      ? this.aimAction
      : this._currentActionName === 'run'
        ? this.runAction
        : this.idleAction;
    next.reset().play();
    if (!immediate && previous && previous !== next) previous.crossFadeTo(next, 0.2, false);
    else next.setEffectiveWeight(1);
    this._currentActionName = name;
  }

  _syncFromPlayer(snap = false) {
    const state = this.player?.state;
    if (!state || !this.view) return;
    this.view.position.copy(state.position);
    this.view.velocity.copy(state.velocity);
    this.view.yaw = state.yaw;
    this.view.speed = state.speed;
    this.view.onGround = state.onGround;
    this.view.sprinting = state.sprinting;
    this.view.moving = state.moving;
    if (snap) {
      this.root.position.copy(this.view.position);
      this.model.rotation.y = this.view.yaw;
    }
  }

  update(dt) {
    if (!this.player?.state || !this.loadedModel) return;
    this._syncFromPlayer(false);
    this.root.position.copy(this.view.position);
    this.model.rotation.y = dampAngle(this.model.rotation.y, this.view.yaw, 14, dt);

    const aiming = !this.downed && (this.combat?.aimBlend ?? 0) > 0.35;
    const moving = !this.downed && this.view.onGround && this.view.moving
      && this.view.speed > 0.65;
    const next = aiming ? 'aim' : moving ? 'run' : 'idle';
    this._playAction(next);
    this.mixer.update(dt);

    if (this.downed) {
      this.model.rotation.z = damp(this.model.rotation.z, Math.PI / 2, 4, dt);
    }
    this._updateVisibility();
  }

  /** The GLB's Aim clip poses both arms; no procedural IK should fight it. */
  alignWeaponSupport() {}

  _updateVisibility() {
    const distance = this.camera?.currentDistance;
    this.root.visible = distance === undefined || distance > 1.55;
  }

  dispose() {
    for (const off of this._unsubscribe) off();
    this._unsubscribe = [];
    this.mixer?.stopAllAction();
    this.root.parent?.remove(this.root);
    this.root.traverse((child) => child.geometry?.dispose?.());
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
  }
}
