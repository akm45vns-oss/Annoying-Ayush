import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { applyStudioOutfit } from '../utils/studioOutfit';
import { normalizeWardrobe, getWardrobeItemById } from '../utils/wardrobeData';

/**
 * CustomAyushModel
 * 
 * High-performance, mobile-optimized loader for personalized rigged 3D models (GLB/GLTF).
 * 
 * Features:
 * - Proper SkinnedMesh cloning with SkeletonUtils to ensure skeleton bone bindings deform meshes.
 * - Auto-scaling & Auto-centering: Fits model proportionately onto the cozy studio podium at y = -0.88.
 * - Morph Target / Jaw Lip-Sync: Modulates mouth/jaw opening with talkingVolume & audio energy.
 * - Skeletal Animation Integration: Auto-detects and plays bundled animation clips (e.g. WalkAndTalk).
 * - Head & Face Secondary Motion: Conversational nods, smiling, blushing, and physics bounce.
 * - Multi-Zone Touch Hitboxes: Retains touch reactions for head, cheeks, and body.
 * - Wardrobe & Costume Customization: Seamless real-time outfit materials and synchronized 3D accessories.
 */
export default function CustomAyushModel({
  modelUrl = '/models/ayush.glb',
  currentAction = 'idle',
  onTapPart = () => {},
  setIsHovered = () => {},
  talkingVolume = 0,
  equippedWardrobe = {}
}) {
  const groupRef = useRef();
  const modelRef = useRef();
  const bonesRef = useRef({});
  const morphMeshesRef = useRef([]);
  const tapPartRef = useRef('body');

  // Load GLTF / GLB model
  const gltf = useGLTF(modelUrl);
  const { scene, animations } = gltf;

  // Clone scene with SkeletonUtils so SkinnedMesh bones are bound to the cloned skeleton
  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(scene);

    // Compute accurate bounding box from mesh geometries
    let box = new THREE.Box3();
    let hasGeometry = false;

    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        // High-definition texture filtering & anisotropic sharpening
        if (child.material) {
          ['map', 'normalMap', 'roughnessMap', 'metalnessMap'].forEach((mapName) => {
            if (child.material[mapName]) {
              child.material[mapName].anisotropy = 8;
              child.material[mapName].generateMipmaps = true;
              child.material[mapName].minFilter = THREE.LinearMipmapLinearFilter;
              child.material[mapName].magFilter = THREE.LinearFilter;
              child.material[mapName].needsUpdate = true;
            }
          });
        }
        if (child.geometry) {
          child.geometry.computeBoundingBox();
          const geomBox = child.geometry.boundingBox.clone();
          child.updateWorldMatrix(true, false);
          geomBox.applyMatrix4(child.matrixWorld);
          box.union(geomBox);
          hasGeometry = true;
        }
      }
    });

    if (!hasGeometry || box.isEmpty()) {
      box.setFromObject(clone);
    }

    const size = box.getSize(new THREE.Vector3());
    const rawHeight = size.y > 0.05 ? size.y : 1;

    // Prominent, mobile-friendly height (~2.18 units tall)
    const targetHeight = 2.18;
    const scaleFactor = targetHeight / rawHeight;
    clone.scale.setScalar(scaleFactor);

    // Recompute bounding box after scaling
    box = new THREE.Box3();
    hasGeometry = false;
    clone.updateMatrixWorld(true);

    clone.traverse((child) => {
      if (child.isMesh && child.geometry) {
        const geomBox = child.geometry.boundingBox.clone();
        geomBox.applyMatrix4(child.matrixWorld);
        box.union(geomBox);
        hasGeometry = true;
      }
    });

    if (!hasGeometry || box.isEmpty()) {
      box.setFromObject(clone);
    }

    const center = box.getCenter(new THREE.Vector3());
    const bottomY = box.min.y;

    // Anchor feet directly at podium surface (y = -0.88)
    clone.position.x = -center.x;
    clone.position.z = -center.z;
    clone.position.y = -0.88 - bottomY;

    // Immediately apply natural relaxed arm pose to cloned hierarchy so first frame is already resting
    const la = clone.getObjectByName('LeftArm');
    const ra = clone.getObjectByName('RightArm');
    const lf = clone.getObjectByName('LeftForeArm');
    const rf = clone.getObjectByName('RightForeArm');
    const hd = clone.getObjectByName('Head');
    if (la) la.rotation.set(1.42, 0.08, -0.04);
    if (ra) ra.rotation.set(1.40, -0.10, 0.04);
    if (lf) lf.rotation.set(0.20, 0, 0);
    if (rf) rf.rotation.set(0.20, 0, 0);
    if (hd) hd.rotation.set(0.03, 0.02, 0.02);

    return clone;
  }, [scene]);

  // Safely index skeleton bones for hierarchical attachment and procedural gestures
  const bones = useMemo(() => {
    if (!clonedScene) return {};
    const b = {};

    clonedScene.traverse((child) => {
      if (child.isBone) {
        const name = child.name;
        if (name === 'Head' || name.toLowerCase().includes('head')) b.head = child;
        else if (name === 'Jaw' || name.toLowerCase().includes('jaw')) b.jaw = child;
        else if (name === 'Neck' || name.toLowerCase().includes('neck')) b.neck = child;
        else if (name === 'Spine2' || name === 'Chest') b.spine = child;
        else if (name === 'LeftShoulder' || name.toLowerCase().includes('leftshoulder')) b.leftShoulder = child;
        else if (name === 'RightShoulder' || name.toLowerCase().includes('rightshoulder')) b.rightShoulder = child;
        else if (name === 'LeftArm' || name.toLowerCase().includes('leftarm')) b.leftArm = child;
        else if (name === 'RightArm' || name.toLowerCase().includes('rightarm')) b.rightArm = child;
        else if (name === 'LeftForeArm' || name === 'LeftElbow' || name.toLowerCase().includes('leftforearm')) b.leftForeArm = child;
        else if (name === 'RightForeArm' || name === 'RightElbow' || name.toLowerCase().includes('rightforearm')) b.rightForeArm = child;
        else if (name === 'LeftHand' || name === 'LeftWrist' || name.toLowerCase() === 'lefthand') b.leftHand = child;
        else if (name === 'RightHand' || name === 'RightWrist' || name.toLowerCase() === 'righthand') b.rightHand = child;
        else if (name === 'Hips' || name.toLowerCase().includes('hips')) b.hips = child;
      }
    });

    // Establish resting natural arm pose
    if (b.leftArm) b.leftArm.rotation.set(1.42, 0.08, -0.04);
    if (b.rightArm) b.rightArm.rotation.set(1.40, -0.10, 0.04);
    if (b.leftForeArm) b.leftForeArm.rotation.set(0.20, 0, 0);
    if (b.rightForeArm) b.rightForeArm.rotation.set(0.20, 0, 0);
    if (b.head) b.head.rotation.set(0.03, 0.02, 0.02);

    b.spineRest = b.spine?.rotation.clone();
    return b;
  }, [clonedScene]);

  // Keep bonesRef and morphMeshes in sync for per-frame animation loops
  useEffect(() => {
    bonesRef.current = bones;
    if (!clonedScene) return;

    const morphs = [];
    clonedScene.traverse((child) => {
      if (child.isMesh && child.morphTargetDictionary && child.morphTargetInfluences) {
        morphs.push(child);
      }
    });
    morphMeshesRef.current = morphs;
  }, [clonedScene, bones]);

  // Outfit surfaces use the original skinned geometry, with independent fabrics
  // for the top, trousers and shoes. The rest-position coordinates follow the rig.
  useEffect(() => {
    const outfit = normalizeWardrobe(equippedWardrobe);
    const top = getWardrobeItemById(outfit.top);
    const pants = getWardrobeItemById(outfit.pants);
    const footwear = getWardrobeItemById(outfit.shoes);
    if (clonedScene.getObjectByName('wardrobe_trousers')) {
      return applyStudioOutfit(clonedScene, outfit, top, pants, footwear);
    }
    const materials = [];
    clonedScene.traverse(mesh => {
      if (!mesh.isMesh || !['avaturn_look_0', 'avaturn_shoes_0'].includes(mesh.name)) return;
      if (mesh.name === 'avaturn_shoes_0' && outfit.shoes === 'shoes_original') return;
      if (mesh.name === 'avaturn_look_0' && outfit.top === 'tshirt_original' && outfit.pants === 'pants_original') return;

      const original = mesh.material;
      const material = original.clone();
      const shoes = mesh.name === 'avaturn_shoes_0';
      const pattern = top.pattern;
      const colors = [top, pants, footwear].map(item => new THREE.Color(item.color));
      material.color.set('#ffffff');
      material.roughness = 0.82;
      material.metalness = 0;
      material.onBeforeCompile = shader => {
        shader.uniforms.topFabric = { value: colors[0] };
        shader.uniforms.pantsFabric = { value: colors[1] };
        shader.uniforms.shoeFabric = { value: colors[2] };
        shader.vertexShader = 'varying vec3 garmentPosition;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n garmentPosition = position;');
        shader.fragmentShader = 'varying vec3 garmentPosition; uniform vec3 topFabric; uniform vec3 pantsFabric; uniform vec3 shoeFabric;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
          #include <map_fragment>
          vec3 p = garmentPosition;
          float shade = clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
          float fabricLight = mix(0.64, 1.18, shade);
          float upper = max(step(0.98, p.y), step(0.28, abs(p.x)));
          vec3 fabric = mix(pantsFabric, topFabric, upper);
          ${shoes ? 'fabric = shoeFabric; float sole = 1.0 - step(0.025, p.y); fabric = mix(fabric, vec3(0.12), sole);' : ''}
          ${!shoes && pattern === 1 ? 'float collar = step(1.36, p.y) * step(abs(p.x), (p.y - 1.36) * 0.55) * step(0.02, p.z); fabric = mix(fabric, vec3(0.8), collar); float seam = (1.0 - smoothstep(0.008, 0.015, abs(p.x))) * step(0.02, p.z); fabric *= 1.0 - 0.18 * seam * upper; float button = seam * step(0.97, cos((p.y - 1.02) * 85.0)) * upper; fabric = mix(fabric, vec3(0.65), button * 0.8);' : ''}
          ${!shoes && pattern === 2 ? 'float check = max(smoothstep(0.65, 0.8, cos(p.y * 83.0)), smoothstep(0.65, 0.8, cos(p.x * 83.0))); fabric *= 1.0 - check * 0.22 * upper;' : ''}
          ${!shoes && pattern === 3 ? 'float stripe = smoothstep(0.35, 0.55, cos(p.y * 90.0)); fabric *= 1.0 - stripe * 0.3 * upper;' : ''}
          float original = ${shoes ? (outfit.shoes === 'shoes_original' ? '1.0' : '0.0') : 'mix(' + (outfit.pants === 'pants_original' ? '1.0' : '0.0') + ', ' + (outfit.top === 'tshirt_original' ? '1.0' : '0.0') + ', upper)'};
          diffuseColor.rgb = mix(fabric * fabricLight, diffuseColor.rgb, original);
        `);
      };
      material.customProgramCacheKey = () => JSON.stringify(outfit) + (shoes ? '-shoes' : '-clothes');
      mesh.material = material;
      materials.push({mesh, original, material});
    });
    return () => materials.forEach(({mesh, original, material}) => {
      mesh.material = original;
      material.dispose();
    });
  }, [clonedScene, equippedWardrobe]);

  // Setup animations if present
  const { actions, names } = useAnimations(animations, groupRef);

  // Play animation clips: only play energetic clip during dance;
  // stop and reset all clips during idle and romantic interactions so the character stands naturally!
  useEffect(() => {
    if (!actions || names.length === 0) return;

    if (currentAction === 'dance') {
      const activeClip = actions['WalkAndTalk'] || actions[names[0]];
      if (activeClip) {
        activeClip.setEffectiveTimeScale(0.9);
        activeClip.reset().fadeIn(0.25).play();
      }
      return () => {
        if (activeClip) activeClip.fadeOut(0.25);
      };
    }

    // Stop and reset all animation clips immediately so WalkAndTalk never bleeds into idle or romantic actions
    Object.values(actions).forEach(act => {
      if (act) {
        act.stop();
        act.reset();
      }
    });
  }, [currentAction, actions, names]);

  // Long press timer tracking for tap vs hug
  const pointerDownTimerRef = useRef(null);
  const isLongPressRef = useRef(false);

  useEffect(() => {
    return () => {
      if (pointerDownTimerRef.current) {
        clearTimeout(pointerDownTimerRef.current);
      }
    };
  }, []);

  const handlePointerDown = (e, part) => {
    e.stopPropagation();
    isLongPressRef.current = false;
    tapPartRef.current = part;

    if (pointerDownTimerRef.current) clearTimeout(pointerDownTimerRef.current);
    pointerDownTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      onTapPart('longpress');
    }, 520);
  };

  const handlePointerUp = (e, part) => {
    e.stopPropagation();
    if (pointerDownTimerRef.current) {
      clearTimeout(pointerDownTimerRef.current);
      pointerDownTimerRef.current = null;
    }
    if (!isLongPressRef.current) {
      onTapPart(part);
    }
    isLongPressRef.current = false;
  };

  const handlePointerCancel = () => {
    if (pointerDownTimerRef.current) {
      clearTimeout(pointerDownTimerRef.current);
      pointerDownTimerRef.current = null;
    }
    isLongPressRef.current = false;
  };

  // Blinking state for blend shapes
  const blinkTimerRef = useRef(0);
  const nextBlinkRef = useRef(3.0);
  const isBlinkingRef = useRef(false);

  // Per-frame procedural animation, lip-sync, and secondary physics
  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    // 1. Natural Blinking Cycle for Morph Targets
    blinkTimerRef.current += delta;
    if (blinkTimerRef.current > nextBlinkRef.current) {
      isBlinkingRef.current = true;
      if (blinkTimerRef.current > nextBlinkRef.current + 0.16) {
        isBlinkingRef.current = false;
        blinkTimerRef.current = 0;
        nextBlinkRef.current = 2.5 + Math.random() * 3.5;
      }
    }

    // 2. Drive Morph Targets (Blend Shapes)
    const morphMeshes = morphMeshesRef.current;
    if (morphMeshes.length > 0) {
      const blinkInfluence = (isBlinkingRef.current || currentAction === 'sleeping') ? 1.0 : 0.0;

      // Calculate speech mouth openness
      let speechMouthOpen = 0;
      if (talkingVolume > 0.05) {
        speechMouthOpen = Math.min(1.0, talkingVolume * 2.4);
      } else if (currentAction === 'talking') {
        speechMouthOpen = Math.abs(Math.sin(t * 16)) * 0.75;
      }

      morphMeshes.forEach((mesh) => {
        const dict = mesh.morphTargetDictionary;
        const influences = mesh.morphTargetInfluences;
        if (!dict || !influences) return;

        // Apply Blinking
        const blinkIndices = [
          dict['eyeBlinkLeft'], dict['eyeBlinkRight'],
          dict['eyesClosed'], dict['blink'], dict['Blink_Left'], dict['Blink_Right']
        ].filter((i) => i !== undefined);

        blinkIndices.forEach((idx) => {
          influences[idx] = THREE.MathUtils.damp(influences[idx], blinkInfluence, 18, delta);
        });

        // Apply Mouth Open / Jaw Open
        const mouthIndices = [
          dict['mouthOpen'], dict['jawOpen'], dict['viseme_aa'],
          dict['viseme_O'], dict['mouth_open'], dict['MouthOpen']
        ].filter((i) => i !== undefined);

        mouthIndices.forEach((idx) => {
          influences[idx] = THREE.MathUtils.damp(influences[idx], speechMouthOpen, 15, delta);
        });

        // Apply Smile for laugh/kiss/happy
        const isSmiling = (currentAction === 'laugh' || currentAction === 'kiss' || currentAction === 'happy') ? 0.85 : 0.0;
        const smileIndices = [
          dict['mouthSmileLeft'], dict['mouthSmileRight'],
          dict['smile'], dict['Smile']
        ].filter((i) => i !== undefined);

        smileIndices.forEach((idx) => {
          influences[idx] = THREE.MathUtils.damp(influences[idx], isSmiling, 10, delta);
        });
      });
    }

    // 3. Humanoid Armature Animation (Head, Jaw & Procedural Arms/Body)
    const bones = bonesRef.current;
    const isClipRunning = actions && Object.values(actions).some(act => act && act.isRunning());

    // Head nods & emotional tilt (always active, as WalkAndTalk has no head track)
    // Warm, romantic head posture & tilt (subtle and affectionate, not exaggerated)
    if (bones.head) {
      const idleHeadSway = Math.sin(t * 1.5) * 0.015;
      const breatheHead = Math.sin(t * 2.2) * 0.012;

      let targetHeadRotX = breatheHead + 0.03; // natural gentle forward tilt
      let targetHeadRotY = idleHeadSway + 0.02; // warm attentive gaze
      let targetHeadRotZ = 0.02; // sweet romantic tilt

      if (talkingVolume > 0.05 || currentAction === 'talking') {
        const speechBeat = Math.sin(t * 2.1 + 0.5 * Math.sin(t * 0.7));
        targetHeadRotX = 0.03 + speechBeat * 0.04;
        targetHeadRotY = Math.sin(t * 0.9) * 0.025;
      } else if (currentAction === 'kiss') {
        targetHeadRotX = -0.04;
        targetHeadRotY = 0.03;
      } else if (currentAction === 'hug') {
        targetHeadRotX = 0.04;
        targetHeadRotY = -0.02;
        targetHeadRotZ = 0.03;
      } else if (currentAction === 'blush') {
        targetHeadRotX = 0.09;
        targetHeadRotY = 0.04;
        targetHeadRotZ = 0.06;
      } else if (currentAction === 'laugh') {
        const giggle = Math.sin(t * 4) * 0.03;
        targetHeadRotX = -0.06 + giggle;
      } else if (currentAction === 'surprised') {
        targetHeadRotX = -0.08;
      } else if (currentAction === 'annoyed') {
        targetHeadRotY = 0.15;
        targetHeadRotX = -0.03;
      } else if (currentAction === 'sleeping') {
        targetHeadRotX = 0.22;
        targetHeadRotY = 0;
        targetHeadRotZ = 0.04;
      } else if (currentAction === 'celebrating') {
        targetHeadRotX = -0.12 + Math.sin(t * 2.1 + 0.5 * Math.sin(t * 0.7)) * 0.04;
        targetHeadRotY = 0;
      } else if (currentAction === 'thinking') {
        targetHeadRotX = -0.06;
        targetHeadRotY = -0.10;
        targetHeadRotZ = 0.08;
      } else if (currentAction === 'sad') {
        targetHeadRotX = 0.18;
        targetHeadRotY = 0;
      } else if (currentAction === 'listening') {
        targetHeadRotX = 0.02;
        targetHeadRotY = -0.12;
        targetHeadRotZ = 0.07;
      } else if (currentAction === 'eating') {
        targetHeadRotX = 0.06;
        targetHeadRotY = 0;
      } else if (currentAction === 'hurt_comical') {
        targetHeadRotX = -0.08 + Math.sin(t * 4) * 0.06;
        targetHeadRotY = Math.cos(t * 4) * 0.06;
      }

      bones.head.rotation.x = THREE.MathUtils.damp(bones.head.rotation.x, targetHeadRotX, 8, delta);
      bones.head.rotation.y = THREE.MathUtils.damp(bones.head.rotation.y, targetHeadRotY, 8, delta);
      bones.head.rotation.z = THREE.MathUtils.damp(bones.head.rotation.z, targetHeadRotZ, 8, delta);
    }

    // Jaw bone speech modulation
    if (bones.jaw) {
      const extraJaw = Math.min(0.18, talkingVolume * 0.32);
      bones.jaw.rotation.x = THREE.MathUtils.damp(bones.jaw.rotation.x, extraJaw, 15, delta);
    }

    // Procedural Arms/Body when no baked animation clip is actively playing (natural relaxed standing idle)
    if (!isClipRunning && bones.leftArm && bones.rightArm) {
      // Natural resting arm pose:
      // Relax shoulders and keep a slight, asymmetric elbow bend.
      // Rotating Y by +/-0.15 angles hands naturally toward hips.
      // Note: Clavicles (LeftShoulder/RightShoulder) stay at natural bind orientation and are never zeroed.
      let targetLeftArmX = 1.42;
      let targetRightArmX = 1.40;
      let targetLeftArmY = 0.08;
      let targetRightArmY = -0.10;
      let targetLeftArmZ = -0.05;
      let targetRightArmZ = 0.05;

      let targetLeftForeArmX = 0.20;
      let targetRightForeArmX = 0.22;

      const idleArmSway = Math.sin(t * 1.2) * 0.015;
      const breathe = Math.sin(t * 2.2) * 0.03;

      targetLeftArmX += breathe * 0.12 + idleArmSway;
      targetRightArmX += breathe * 0.12 - idleArmSway;

      if (talkingVolume > 0.05 || currentAction === 'talking') {
        // Conversational gesture: gentle right arm gesture, left arm resting beside hip
        const speechBeat = Math.sin(t * 2.1 + 0.5 * Math.sin(t * 0.7));
        targetRightArmX = 1.32 - Math.min(0.19, talkingVolume * 0.22) + speechBeat * 0.025;
        targetRightArmY = -0.15;
        targetRightArmZ = 0.05;
        targetRightForeArmX = 0.30 + talkingVolume * 0.16 + speechBeat * 0.035;
      } else if (currentAction === 'kiss') {
        // Affectionate kiss: right hand gently rises towards chin/lips
        targetRightArmX = 0.65;
        targetRightArmY = -0.20;
        targetRightArmZ = 0.15;
        targetRightForeArmX = 1.10;
      } else if (currentAction === 'hug') {
        // Warm embrace: both arms open and come forward gently
        targetLeftArmX = 0.70;
        targetRightArmX = 0.70;
        targetLeftArmY = 0.30;
        targetRightArmY = -0.30;
        targetLeftArmZ = 0.10;
        targetRightArmZ = -0.10;
        targetLeftForeArmX = 0.55;
        targetRightForeArmX = 0.55;
      } else if (currentAction === 'blush') {
        // Shy romantic blush: right hand gently touches chest/heart
        targetRightArmX = 0.85;
        targetRightArmY = -0.15;
        targetRightArmZ = 0.10;
        targetRightForeArmX = 0.85;
      } else if (currentAction === 'laugh') {
        // Cheerful romantic laugh: gentle torso giggle, arms relaxed with tiny bounce
        const giggle = Math.sin(t * 5) * 0.03;
        targetLeftArmX = 1.28 + giggle;
        targetRightArmX = 1.28 + giggle;
        targetLeftForeArmX = 0.38;
        targetRightForeArmX = 0.38;
      } else if (currentAction === 'surprised') {
        // Playful surprise: subtle forearm raise with open posture
        targetLeftArmX = 1.10;
        targetRightArmX = 1.10;
        targetLeftForeArmX = 0.50;
        targetRightForeArmX = 0.50;
      } else if (currentAction === 'sleeping') {
        // Relaxed resting arms beside torso
        targetLeftArmX = 1.35;
        targetRightArmX = 1.35;
      } else if (currentAction === 'celebrating') {
        // Both arms joyfully raised high
        targetLeftArmX = 0.20;
        targetRightArmX = 0.20;
        targetLeftArmY = 0.40;
        targetRightArmY = -0.40;
        targetLeftForeArmX = 0.85;
        targetRightForeArmX = 0.85;
      } else if (currentAction === 'thinking') {
        // Right hand to chin, left arm resting
        targetRightArmX = 0.60;
        targetRightArmY = -0.25;
        targetRightArmZ = 0.20;
        targetRightForeArmX = 1.25;
      } else if (currentAction === 'sad') {
        targetLeftArmX = 1.35;
        targetRightArmX = 1.35;
        targetLeftForeArmX = 0.20;
        targetRightForeArmX = 0.20;
      } else if (currentAction === 'listening') {
        // Attentive lean, right hand raised slightly toward ear
        targetRightArmX = 0.75;
        targetRightArmY = -0.20;
        targetRightForeArmX = 0.90;
      } else if (currentAction === 'eating') {
        // Right hand to mouth rhythm
        const chew = Math.sin(t * 3) * 0.05;
        targetRightArmX = 0.55 + chew;
        targetRightForeArmX = 1.35;
      } else if (currentAction === 'wave') {
        // Wave right hand
        const waveSway = Math.sin(t * 4) * 0.25;
        targetRightArmX = 0.40;
        targetRightArmY = -0.30;
        targetRightArmZ = waveSway;
        targetRightForeArmX = 1.10;
      } else if (currentAction === 'hurt_comical') {
        // Stagger back
        targetLeftArmX = 0.80;
        targetRightArmX = 0.80;
        targetLeftForeArmX = 0.60;
        targetRightForeArmX = 0.60;
      }

      bones.leftArm.rotation.x = THREE.MathUtils.damp(bones.leftArm.rotation.x, targetLeftArmX, 8, delta);
      bones.leftArm.rotation.y = THREE.MathUtils.damp(bones.leftArm.rotation.y, targetLeftArmY, 8, delta);
      bones.leftArm.rotation.z = THREE.MathUtils.damp(bones.leftArm.rotation.z, targetLeftArmZ, 8, delta);

      bones.rightArm.rotation.x = THREE.MathUtils.damp(bones.rightArm.rotation.x, targetRightArmX, 8, delta);
      bones.rightArm.rotation.y = THREE.MathUtils.damp(bones.rightArm.rotation.y, targetRightArmY, 8, delta);
      bones.rightArm.rotation.z = THREE.MathUtils.damp(bones.rightArm.rotation.z, targetRightArmZ, 8, delta);

      if (bones.leftForeArm) {
        bones.leftForeArm.rotation.x = THREE.MathUtils.damp(bones.leftForeArm.rotation.x, targetLeftForeArmX, 8, delta);
      }
      if (bones.rightForeArm) {
        bones.rightForeArm.rotation.x = THREE.MathUtils.damp(bones.rightForeArm.rotation.x, targetRightForeArmX, 8, delta);
      }

      if (bones.spine) {
        bones.spine.rotation.z = THREE.MathUtils.damp(bones.spine.rotation.z, bones.spineRest.z + Math.sin(t * 0.54) * 0.018, 3, delta);
        bones.spine.rotation.y = THREE.MathUtils.damp(bones.spine.rotation.y, bones.spineRest.y + Math.sin(t * 0.81 + 0.7) * 0.025, 3, delta);
        bones.spine.rotation.x = THREE.MathUtils.damp(bones.spine.rotation.x, bones.spineRest.x + breathe * 0.5, 3, delta);
      }
    }

    // Keep the feet planted; breathing and weight shifts happen in the torso.
    if (groupRef.current) groupRef.current.position.y = 0;
  });

  return (
    <group 
      ref={groupRef}
      onPointerOver={() => setIsHovered(true)}
      onPointerOut={() => setIsHovered(false)}
    >
      {/* The Rigged 3D Cloned Model */}
      <primitive ref={modelRef} object={clonedScene} />

{/* Invisible Interactive Hitboxes covering Head, Cheeks/Face, Torso, Belly, Hands, and Feet */}
      {/* Head hitbox */}
      <mesh
        position={[0, 1.08, 0.04]}
        onPointerDown={(e) => handlePointerDown(e, 'head')}
        onPointerUp={(e) => handlePointerUp(e, 'head')}
        onPointerCancel={handlePointerCancel}
      >
        <sphereGeometry args={[0.28, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Cheeks/Nose hitbox */}
      <mesh
        position={[0, 0.98, 0.16]}
        onPointerDown={(e) => handlePointerDown(e, 'cheeks')}
        onPointerUp={(e) => handlePointerUp(e, 'cheeks')}
        onPointerCancel={handlePointerCancel}
      >
        <boxGeometry args={[0.3, 0.18, 0.18]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Torso / Upper Body hitbox */}
      <mesh
        position={[0, 0.55, 0]}
        onPointerDown={(e) => handlePointerDown(e, 'body')}
        onPointerUp={(e) => handlePointerUp(e, 'body')}
        onPointerCancel={handlePointerCancel}
      >
        <cylinderGeometry args={[0.32, 0.35, 0.45, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Belly Tickle hitbox */}
      <mesh
        position={[0, 0.25, 0.12]}
        onPointerDown={(e) => handlePointerDown(e, 'belly')}
        onPointerUp={(e) => handlePointerUp(e, 'belly')}
        onPointerCancel={handlePointerCancel}
      >
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Left Hand hitbox */}
      <mesh
        position={[-0.32, 0.05, 0.05]}
        onPointerDown={(e) => handlePointerDown(e, 'hand')}
        onPointerUp={(e) => handlePointerUp(e, 'hand')}
        onPointerCancel={handlePointerCancel}
      >
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Right Hand hitbox */}
      <mesh
        position={[0.32, 0.05, 0.05]}
        onPointerDown={(e) => handlePointerDown(e, 'hand')}
        onPointerUp={(e) => handlePointerUp(e, 'hand')}
        onPointerCancel={handlePointerCancel}
      >
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Feet hitbox */}
      <mesh
        position={[0, -0.78, 0.08]}
        onPointerDown={(e) => handlePointerDown(e, 'feet')}
        onPointerUp={(e) => handlePointerUp(e, 'feet')}
        onPointerCancel={handlePointerCancel}
      >
        <boxGeometry args={[0.42, 0.18, 0.28]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

// Pre-load default path if available
try {
  useGLTF.preload('/models/ayush.glb');
} catch {}
