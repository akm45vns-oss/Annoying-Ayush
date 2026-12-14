import {
  BufferGeometry, Color, Float32BufferAttribute, MeshStandardMaterial,
  SkinnedMesh, Uint16BufferAttribute
} from 'three';

// The bundled avatar only supplies fragments of the legs inside the trousers.
// These cross sections follow its bind-pose hips, knees, ankles and feet.
export function createLowerBody(source, showLegs, socks) {
  const positions = [], colors = [], joints = [], weights = [], triangles = [];
  const skin = new Color('#ad775b');
  const knee = new Color('#a76f53');
  const cotton = socks && new Color(socks.color);
  const rib = cotton?.clone().multiplyScalar(.76);
  const segments = 32;
  const bones = source.skeleton.bones;
  for (const [side, sign] of [['Left', 1], ['Right', -1]]) {
    const bone = suffix => bones.findIndex(entry => entry.name === side + suffix);
    const thigh = bone('UpLeg'), shin = bone('Leg'), foot = bone('Foot'), toe = bone('ToeBase');
    // Rings run from sole to thigh. Negative z is toward the heel.
    const rings = [];
    if (socks) {
      rings.push(
        [-.014, .001, .001, .052, rib, foot],
        [-.013, .045, .117, .058, rib, foot],
        [-.005, .049, .130, .062, cotton, foot],
        [.016, .050, .134, .063, cotton, foot],
        [.035, .049, .127, .061, cotton, foot],
        [.048, .048, .103, .043, cotton, foot],
        [.064, .046, .080, .021, cotton, foot],
        [.087, .043, .059, -.003, cotton, shin, foot, .85],
        [.111, .041, .054, -.008, cotton, shin, foot, .45],
        [.16, .041, .047, -.013, cotton, shin],
        [.183, .042, .044, -.014, cotton, shin],
        [.185, .043, .045, -.014, rib, shin],
        [.197, .043, .045, -.014, rib, shin],
        [.198, .038, .042, -.014, cotton, shin]
      );
    }
    if (showLegs) {
      if (!socks) {
        rings.push([.048,.038,.044,-.006,skin,foot], [.115,.036,.04,-.012,skin,shin,foot,.35]);
      }
      rings.push(
        [socks ? .199 : .175,.037,.041,-.014,skin,shin],
        [.233,.039,.044,-.013,skin,shin], [.285,.043,.049,-.011,skin,shin],
        [.345,.051,.058,-.010,skin,shin], [.393,.054,.061,-.005,skin,shin],
        [.436,.049,.056,.001,skin,shin], [.465,.045,.052,.008,skin,shin,thigh,.08],
        [.503,.048,.054,.014,knee,shin,thigh,.35], [.523,.049,.055,.017,knee,shin,thigh,.52],
        [.546,.049,.055,.015,skin,shin,thigh,.74], [.578,.052,.058,.014,skin,thigh],
        [.63,.059,.064,.014,skin,thigh], [.69,.066,.072,.013,skin,thigh],
        [.742,.071,.075,.010,skin,thigh], [.788,.073,.076,.010,skin,thigh]
      );
    }
    rings.forEach(([y, radius, depth, center, color, a, b = a, blend = 0], row) => {
      const start = positions.length / 3;
      for (let i = 0; i < segments; i++) {
        const theta = i * 2 * Math.PI / segments;
        const z = center + depth * Math.sin(theta);
        const toeBlend = a === foot && socks ? Math.min(1, Math.max(0, (z - .105) / .065)) : 0;
        positions.push(sign * .086 + radius * Math.cos(theta), y, z);
        colors.push(color.r, color.g, color.b);
        joints.push(a, toeBlend ? toe : b, 0, 0);
        const mix = toeBlend || blend;
        weights.push(1 - mix, mix, 0, 0);
        if (row === 0) continue;
        const current = start + i, next = start + (i + 1) % segments;
        triangles.push(current - segments, current, next, current - segments, next, next - segments);
      }
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: .93 });
  const mesh = new SkinnedMesh(geometry, material);
  mesh.name = 'wardrobe_legs';
  mesh.bind(source.skeleton, source.bindMatrix);
  mesh.frustumCulled = false;
  source.parent.add(mesh);
  return () => {
    mesh.removeFromParent();
    geometry.dispose();
    material.dispose();
  };
}
