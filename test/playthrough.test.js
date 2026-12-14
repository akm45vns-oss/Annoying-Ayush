import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { generateOfflineFallback } from '../src/utils/aiPersonality.js';
import { soundManager } from '../src/utils/audioEffects.js';
import { handleChatRequest } from '../api/chat-handler.js';

describe('Playthrough regressions', () => {
  it('hits the correct body parts at the phone and desktop playthrough coordinates', () => {
    const source = readFileSync('src/components/CustomAyushModel.jsx', 'utf8');
    const scene = readFileSync('src/components/AyushScene.jsx', 'utf8');
    const [, y, z, fov] = scene.match(/position: \[0, ([\d.]+), ([\d.]+)\].*fov: ([\d.]+)/).map(Number);
    const camera = new THREE.PerspectiveCamera(fov, 0.82, 0.1, 15);
    camera.position.set(0, y, z);
    camera.updateMatrixWorld();
    const geometries = { sphere: THREE.SphereGeometry, box: THREE.BoxGeometry, cylinder: THREE.CylinderGeometry };
    const hits = /position=\{(\[[^\]]+\])\}\s+onPointerDown=\{[^}]+handlePointerDown\(e, '(\w+)'\)\}\s*>\s*<(\w+)Geometry args=\{(\[[^\]]+\])\}/g;
    const meshes = Array.from(source.matchAll(hits), ([, position, name, type, args]) => {
      const mesh = new THREE.Mesh(new geometries[type](...JSON.parse(args)));
      mesh.name = name;
      mesh.position.fromArray(JSON.parse(position));
      mesh.updateMatrixWorld();
      return mesh;
    });
    const ray = new THREE.Raycaster();
    function tap(width, height, x, y, part) {
      const canvasHeight = height * 0.64;
      const pointer = new THREE.Vector2((x - width / 2) * 2 / (canvasHeight * camera.aspect),
        (height * 0.48 - y) * 2 / canvasHeight);
      ray.setFromCamera(pointer, camera);
      assert.equal(ray.intersectObjects(meshes)[0]?.object.name, part, 'tap at ' + [width, height, x, y]);
    }
    for (const [x, y, part] of [
      [193, 170, 'head'], [195, 204, 'nose'], [180, 207, 'cheeks'], [195, 288, 'body'],
      [195, 376, 'belly'], [140, 412, 'hand'], [248, 416, 'hand'], [160, 639, 'feet']
    ]) tap(390, 844, x, y, part);
    tap(798, 732, 350, 364, 'hand');
    tap(798, 732, 451, 364, 'hand');
    tap(798, 732, 398, 339, 'belly');
  });

  it('routes real sound effects through master and effect gains including mute during playback', () => {
    const connections = [];
    const parameter = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const connect = target => connections.push(target);
    class AudioContext {
      destination = {};
      currentTime = 0;
      createGain() { return { gain: parameter(), connect }; }
      createOscillator() { return { frequency: parameter(), connect, start() {}, stop() {} }; }
    }
    const oldWindow = globalThis.window;
    globalThis.window = { AudioContext };
    try {
      soundManager.setSfxVolume(0.5);
      soundManager.playPop();
      const output = soundManager.output;
      assert.equal(connections.at(-1), output);
      assert.equal(connections[0], soundManager.ctx.destination);
      assert.equal(output.gain.value, 0.5);
      soundManager.setMasterVolume(0.4);
      assert.equal(output.gain.value, 0.2);
      soundManager.toggleMute();
      assert.equal(output.gain.value, 0);
      soundManager.setMuted(false);
      assert.equal(output.gain.value, 0.2);
      soundManager.setSfxVolume(0);
      assert.equal(output.gain.value, 0);
    } finally {
      if (oldWindow === undefined) delete globalThis.window;
      else globalThis.window = oldWindow;
      soundManager.ctx = null;
      soundManager.output = null;
      soundManager.setMasterVolume(1);
      soundManager.setSfxVolume(1);
      soundManager.setMuted(false);
    }
  });

  it('answers each suggested prompt in context without repeating the previous response', () => {
    const prompts = [
      ['Tell me a sweet joke! 😂', /pink|Wi-Fi|post/, 'laugh'],
      ['Give me a cute compliment 💕', /smile|boring day|chhoti/, 'blush'],
      ['What are you doing right now? 👀', /Waiting|Thinking|Practicing/],
      ['Why are you so annoying? 😜', /annoying|nuisance|stuck with me/],
      ['Can you hug me?', /MWAHHH|hug|Cuddling/]
    ];
    for (const [prompt, match, reaction] of prompts) {
      let last = '';
      for (let i = 0; i < 12; i++) {
        const result = generateOfflineFallback(prompt, 'Jaan', 'AJ', last);
        assert.match(result.reply, match);
        if (reaction) assert.equal(result.reaction, reaction);
        assert.notEqual(last, result.reply);
        last = result.reply;
      }
    }
  });

  it('uses the same personal replies on the keyless server and in offline play', async () => {
    const keys = ['GROQ_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY'];
    const saved = keys.map(key => process.env[key]);
    try {
      for (const key of keys) delete process.env[key];
      for (const [message, reaction] of [['Tell me a sweet joke! 😂', 'laugh'], ['Give me a cute compliment 💕', 'blush']]) {
        const res = { setHeader() {}, end(data) { this.data = JSON.parse(data); } };
        await handleChatRequest({ method: 'POST', headers: {}, body: { message } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.data.reaction, reaction);
        assert.equal(res.data.isOfflineFallback, true);
      }
    } finally {
      keys.forEach((key, i) => {
        if (saved[i] === undefined) delete process.env[key];
        else process.env[key] = saved[i];
      });
    }
  });
});
