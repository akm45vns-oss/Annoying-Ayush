import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

describe('Minimal Talking Tom Experience — UI Simplification Verification', () => {
  const interactionMenuSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/InteractionMenu.jsx'),
    'utf8'
  );
  const headerSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/Header.jsx'),
    'utf8'
  );
  const sceneSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AyushScene.jsx'),
    'utf8'
  );
  const settingsSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/RomanticSettingsModal.jsx'),
    'utf8'
  );
  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.jsx'),
    'utf8'
  );

  it('keeps Play & Romance and AI Chat on either side of the single talk control', () => {
    assert.match(interactionMenuSource, /Play &amp; Romance[\s\S]*\{children\}[\s\S]*AI Chat/);
    assert.doesNotMatch(interactionMenuSource, /Voice & Repeat|menu-meta-bar|<VoicePanel/);
    assert.match(interactionMenuSource, /select\('romance'\)/);
    assert.match(interactionMenuSource, /select\('chat'\)/);
  });

  it('maps all six romance actions to controls and exposes a back button', () => {
    const ids = [...interactionMenuSource.matchAll(/\['(\w+)', '[^']+', '[^']+'\]/g)].map(match => match[1]);
    assert.deepEqual(ids, ['kiss', 'hug', 'blush', 'cuddle', 'laugh', 'loveNote']);
    assert.match(interactionMenuSource, /onTriggerAction\(id\)/);
    assert.match(interactionMenuSource, /aria-label="Back to home"/);
  });

  it('keeps the header limited to the secret, sound and settings', () => {
    assert.equal(headerSource.match(/<button\b/g).length, 3);
    assert.match(headerSource, /aria-label="Secret heart button"/);
    assert.match(headerSource, /aria-label="Open settings"/);
    assert.match(headerSource, /isMuted \? 'Turn sound on' : 'Mute sound'/);
  });

  it('fits head and feet within the actual fixed camera, including a margin for movement', () => {
    const [, y, z, degrees] = sceneSource.match(/position: \[0, ([\d.]+), ([\d.]+)\].*fov: ([\d.]+)/).map(Number);
    const model = fs.readFileSync('src/components/CustomAyushModel.jsx', 'utf8');
    const height = Number(model.match(/const targetHeight = ([\d.]+);/)[1]);
    const feet = Number(model.match(/clone\.position\.y = ([-\d.]+) - bottomY/)[1]);
    const half = z * Math.tan(degrees * Math.PI / 360);
    assert.ok(y - half < feet - 0.04 && y + half > feet + height + 0.04);
    assert.ok(height / (half * 2) > 0.80);
    assert.match(sceneSource, /camera=\{CAMERA\}/);
    assert.match(sceneSource, /paused \|\| !inView \? 'never' : 'always'/);
  });

  it('Settings modal contains Indian language recognition selection with honest capability indicators', () => {
    assert.match(settingsSource, /Speech & Language Recognition/);
    assert.match(settingsSource, /Auto \/ Multilingual/);
    assert.match(settingsSource, /Hindi \(हिन्दी\)/);
    assert.match(settingsSource, /Hinglish/);
    assert.match(settingsSource, /Indian English/);
    assert.match(settingsSource, /Bhojpuri \(भोजपुरी\)/);
    assert.match(settingsSource, /Browser speech recognition fallback/);
  });

  it('Settings describes local pitched playback and keeps legacy recognition settings in the fallback', () => {
    assert.match(settingsSource, /Voice Repetition Engine/);
    assert.match(settingsSource, /plays your own voice back at a higher pitch/);
    assert.match(settingsSource, /!talkingTomController\.canRecordVoice\(\) &&/);
    assert.doesNotMatch(settingsSource, /Funny Ayush/);
    assert.doesNotMatch(settingsSource, /Cloned Voice/);
  });

  it('App.jsx does not display recognized phrase in speech bubble (no transcripts/subtitles)', () => {
    // In onPhraseFinalized, showSpeech must NOT be called with the phrase!
    const onPhraseFinalizedBlock = appSource.substring(
      appSource.indexOf('talkingTomController.onPhraseFinalized ='),
      appSource.indexOf('clonedVoiceEngine.speakPhraseWithMode')
    );
    assert.doesNotMatch(onPhraseFinalizedBlock, /showSpeech\(/);
  });

  it('uses the same primary button for start, pause and resume with a separate stop control', () => {
    assert.equal(appSource.match(/Tap to talk to Ayush/g).length, 1);
    assert.match(appSource, /isPaused \? 'Resume listening' : isListening \? 'Pause listening'/);
    assert.match(appSource, /onClick=\{handleStopListening\} aria-label="Stop microphone"/);
  });

  it('reserves imported clips for dancing and keeps the bundled rig planted', () => {
    const model = fs.readFileSync('src/components/CustomAyushModel.jsx', 'utf8');
    assert.match(model, /bones\.poseArms \|\| reducedMotion \|\| currentAction !== 'dance'/);
    assert.match(model, /return \(\) => clip\?\.stop\(\)/);
    assert.match(model, /createArmPoses\(b\)/);
    assert.match(model, /bones\.poseArms\(currentAction,/);
    assert.match(model, /handlePointerDown\(e, 'nose'\)/);
  });

  it('Verifies 3D rig forward kinematics: arms hang naturally beside torso near hips and do not point up', async () => {
    const THREE = await import('three');
    const glbPath = path.resolve(process.cwd(), 'public/models/ayush.glb');
    const buf = fs.readFileSync(glbPath);
    const chunk0Len = buf.readUInt32LE(12);
    const jsonStr = buf.toString('utf8', 20, 20 + chunk0Len);
    const gltf = JSON.parse(jsonStr);

    // Build bone hierarchy from GLTF nodes
    const nodes = [];
    gltf.nodes.forEach((n, idx) => {
      const obj = n.children ? new THREE.Bone() : new THREE.Object3D();
      obj.name = n.name || `node_${idx}`;
      if (n.translation) obj.position.fromArray(n.translation);
      if (n.rotation) obj.quaternion.fromArray(n.rotation);
      if (n.scale) obj.scale.fromArray(n.scale);
      nodes[idx] = obj;
    });

    gltf.nodes.forEach((n, idx) => {
      if (n.children) {
        n.children.forEach(cIdx => {
          nodes[idx].add(nodes[cIdx]);
        });
      }
    });

    const root = nodes.find(n => n.name === 'Armature') || nodes[57];
    const leftArm = root.getObjectByName('LeftArm');
    const rightArm = root.getObjectByName('RightArm');
    const leftForeArm = root.getObjectByName('LeftForeArm');
    const rightForeArm = root.getObjectByName('RightForeArm');
    const leftHand = root.getObjectByName('LeftHand');
    const rightHand = root.getObjectByName('RightHand');
    const hips = root.getObjectByName('Hips');

    assert.ok(leftArm && rightArm && leftForeArm && rightForeArm && leftHand && rightHand && hips);

    const { createArmPoses } = await import('../src/utils/armPoses.js');
    const pose = createArmPoses({ leftArm, rightArm, leftForeArm, rightForeArm, leftHand, rightHand });
    for (let frame = 0; frame < 120; frame++) pose('idle', frame / 60, 1 / 60, 0, false);

    root.updateMatrixWorld(true);

    const hipsY = hips.getWorldPosition(new THREE.Vector3()).y;
    const leftArmPos = leftArm.getWorldPosition(new THREE.Vector3());
    const rightArmPos = rightArm.getWorldPosition(new THREE.Vector3());
    const leftElbowPos = leftForeArm.getWorldPosition(new THREE.Vector3());
    const rightElbowPos = rightForeArm.getWorldPosition(new THREE.Vector3());
    const leftHandPos = leftHand.getWorldPosition(new THREE.Vector3());
    const rightHandPos = rightHand.getWorldPosition(new THREE.Vector3());

    // 1. Shoulders/Arms must be higher than elbows, and elbows higher than hands (arms hang downward)
    assert.ok(leftArmPos.y > leftElbowPos.y, `Left shoulder Y (${leftArmPos.y.toFixed(3)}) must be higher than elbow Y (${leftElbowPos.y.toFixed(3)})`);
    assert.ok(leftElbowPos.y > leftHandPos.y, `Left elbow Y (${leftElbowPos.y.toFixed(3)}) must be higher than hand Y (${leftHandPos.y.toFixed(3)})`);
    assert.ok(rightArmPos.y > rightElbowPos.y, `Right shoulder Y (${rightArmPos.y.toFixed(3)}) must be higher than elbow Y (${rightElbowPos.y.toFixed(3)})`);
    assert.ok(rightElbowPos.y > rightHandPos.y, `Right elbow Y (${rightElbowPos.y.toFixed(3)}) must be higher than hand Y (${rightHandPos.y.toFixed(3)})`);

    // 2. Hands must NOT be above shoulders (arms must not point vertically upward)
    assert.ok(leftHandPos.y < leftArmPos.y - 0.4, 'Left hand must be well below shoulder (not raised up)');
    assert.ok(rightHandPos.y < rightArmPos.y - 0.4, 'Right hand must be well below shoulder (not raised up)');

    // 3. Hands must rest near hip level (within 0.15 units of hips Y)
    const leftHandHipDelta = Math.abs(leftHandPos.y - hipsY);
    const rightHandHipDelta = Math.abs(rightHandPos.y - hipsY);
    assert.ok(leftHandHipDelta < 0.10, `Left hand Y (${leftHandPos.y.toFixed(3)}) must be close to hip level (${hipsY.toFixed(3)})`);
    assert.ok(rightHandHipDelta < 0.10, `Right hand Y (${rightHandPos.y.toFixed(3)}) must be close to hip level (${hipsY.toFixed(3)})`);

    // 4. Arms hang beside torso (X coordinate magnitude between 0.20 and 0.35, not stretched out to > 0.6)
    assert.ok(Math.abs(leftHandPos.x) >= 0.20 && Math.abs(leftHandPos.x) <= 0.35, `Left hand X (${leftHandPos.x.toFixed(3)}) must hang beside torso`);
    assert.ok(Math.abs(rightHandPos.x) >= 0.20 && Math.abs(rightHandPos.x) <= 0.35, `Right hand X (${rightHandPos.x.toFixed(3)}) must hang beside torso`);
  });
});

