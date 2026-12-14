import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { Bone, BufferGeometry, Group, Matrix4, MeshStandardMaterial, Skeleton, SkinnedMesh } from 'three';
import {
  WARDROBE_CATEGORIES, WARDROBE_ITEMS, equipItem, garmentImagePath,
  getWardrobeItemById, isEquipped, normalizeWardrobe, shuffleWardrobe
} from '../src/utils/wardrobeData.js';
import { INITIAL_PROGRESSION, loadProgression, saveProgression } from '../src/utils/progressionStorage.js';
import { applyStudioOutfit } from '../src/utils/studioOutfit.js';

const slots = ['top', 'pants', 'shoes'];
const initial = INITIAL_PROGRESSION.wardrobe.equipped;

test('offline installation includes the model and every wardrobe photo used by the game', async () => {
  const worker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  const events = {};
  const cached = new Set();
  const cache = {
    addAll: paths => paths.forEach(path => cached.add(path)),
    put: path => cached.add(path)
  };
  runInNewContext(worker, {
    self: { addEventListener: (name, handler) => { events[name] = handler; }, skipWaiting() {} },
    caches: { open: async () => cache },
    fetch: async () => new Response('<script src="/assets/game.js"></script>')
  });
  let installing;
  events.install({ waitUntil: promise => { installing = promise; } });
  await installing;
  assert.ok(cached.has('/models/ayush.glb'));
  assert.ok(cached.has('/assets/game.js'), 'bundled inline graphics');
  for (const category of WARDROBE_CATEGORIES) {
    assert.ok(getWardrobeItemById(category.previewId), category.label);
  }
  const photos = new Set(Object.values(WARDROBE_ITEMS).flat().map(garmentImagePath).filter(Boolean));
  assert.deepEqual(new Set([...cached].filter(path => path.startsWith('/wardrobe/'))), photos);
  for (const path of photos) {
    assert.ok(readFileSync(new URL('../public' + path, import.meta.url)).length > 0, path);
  }
});

test('each complete outfit equips three available pieces and survives a save and reload', t => {
  const saved = new Map();
  const previous = globalThis.window;
  globalThis.window = { localStorage: {
    getItem: key => saved.get(key),
    setItem: (key, value) => saved.set(key, value)
  } };
  t.after(() => {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
  for (const look of WARDROBE_ITEMS.outfits) {
    const equipped = equipItem(initial, look);
    assert.deepEqual(equipped, look.pieces);
    for (const slot of slots) {
      assert.ok(INITIAL_PROGRESSION.wardrobe.owned.includes(equipped[slot]));
      assert.ok(isEquipped(equipped, getWardrobeItemById(equipped[slot])));
    }
    saveProgression({ ...INITIAL_PROGRESSION, wardrobe: { equipped } });
    assert.deepEqual(loadProgression().wardrobe.equipped, equipped);
    assert.deepEqual(WARDROBE_ITEMS.outfits.filter(item => isEquipped(equipped, item)), [look]);
  }
});

test('vest, boxers and socks can be combined with normal clothing one piece at a time', () => {
  const sunday = getWardrobeItemById('lazy_sunday');
  let equipped = initial;
  for (const slot of slots) {
    const id = sunday.pieces[slot];
    const next = equipItem(equipped, getWardrobeItemById(id));
    assert.deepEqual(next, { ...equipped, [slot]: id });
    equipped = next;
  }
  assert.ok(isEquipped(equipped, sunday));
  const mixed = equipItem(equipped, getWardrobeItemById('pants_beige'));
  assert.equal(isEquipped(mixed, sunday), false);
  assert.deepEqual(mixed, { top: 'vest_ivory', pants: 'pants_beige', shoes: 'socks_ivory' });
  assert.deepEqual(normalizeWardrobe({top:'boxers_blue', pants:'midnight', shoes:'vest_sage'}), normalizeWardrobe(null));
  assert.deepEqual(normalizeWardrobe({costume:'costume_pajamas'}), getWardrobeItemById('blue_hour').pieces);
});

test('regular shuffle keeps innerwear opt-in and each shuffle replaces all three pieces', () => {
  let equipped = initial;
  for (const lounge of [true, false, true]) {
    for (let i = 0; i < 12; i++) {
      const next = shuffleWardrobe(equipped, lounge);
      assert.match(next.top, lounge ? /^vest_/ : /^t?shirt_/);
      assert.match(next.pants, lounge ? /^boxers_/ : /^pants_/);
      assert.match(next.shoes, lounge ? /^socks_/ : /^shoes_/);
      for (const slot of slots) assert.notEqual(next[slot], equipped[slot]);
      equipped = next;
    }
  }
});

// Read joint names in the actual model's index order without decoding textures in Node.
function wardrobeRig() {
  const raw = readFileSync(new URL('../public/models/ayush.glb', import.meta.url));
  const gltf = JSON.parse(raw.toString('utf8', 20, 20 + raw.readUInt32LE(12)));
  const skeleton = new Skeleton(gltf.skins[0].joints.map(index => {
    const bone = new Bone();
    bone.name = gltf.nodes[index].name;
    return bone;
  }));
  const scene = new Group();
  for (const name of ['avaturn_look_0', 'wardrobe_trousers', 'avaturn_shoes_0']) {
    assert.ok(gltf.nodes.some(node => node.name === name && node.skin === 0));
    const mesh = new SkinnedMesh(new BufferGeometry(), new MeshStandardMaterial());
    mesh.name = name;
    mesh.bind(skeleton, new Matrix4());
    scene.add(mesh);
  }
  return scene;
}

test('lounge sets and individual pieces bind to Ayush and clean up after each swap', () => {
  const scene = wardrobeRig();
  const originals = scene.children.map(mesh => mesh.material);
  const lounge = getWardrobeItemById('midnight').pieces;
  const mixed = slots.map(slot => ({ ...initial, [slot]: lounge[slot] }));
  for (const outfit of [lounge, ...mixed, initial]) {
    const cleanup = applyStudioOutfit(scene, outfit, ...slots.map(slot => getWardrobeItemById(outfit[slot])));
    const vest = outfit.top.startsWith('vest_');
    const socks = outfit.shoes.startsWith('socks_');
    assert.equal(scene.children[0].visible, !vest);
    assert.equal(scene.children[2].visible, !socks);
    assert.equal(!!scene.getObjectByName('cotton_vest'), vest);
    assert.equal(!!scene.getObjectByName('wardrobe_legs'), socks || outfit.pants.startsWith('boxers_'));
    for (const mesh of scene.children.slice(3)) {
      const {position, skinIndex, skinWeight} = mesh.geometry.attributes;
      assert.ok(position.count > 0 && position.array.every(Number.isFinite));
      assert.equal(skinIndex.count, position.count);
      assert.ok(skinIndex.array.every(i => i < mesh.skeleton.bones.length));
      for (let i = 0; i < position.count; i++) {
        const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i);
        assert.ok(Math.abs(sum - 1) < .00001);
      }
    }
    cleanup();
    assert.equal(scene.children.length, originals.length);
    scene.children.forEach((mesh, i) => {
      assert.equal(mesh.material, originals[i]);
      assert.ok(mesh.visible);
    });
  }
});
