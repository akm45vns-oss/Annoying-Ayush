import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial,
  SkinnedMesh, Uint16BufferAttribute
} from 'three';

// Build in the avatar's T-pose coordinates. Each ring blends adjacent bones so
// the sleeve and exposed arm follow the same elbow during gestures.
export function createCrewNeck(source, item) {
  const positions = [], colors = [], joints = [], weights = [], indices = [];
  const bones = source.skeleton.bones;
  const vest = item.id.startsWith('vest_');
  const fabric = new Color(item.color);
  const trim = fabric.clone().multiplyScalar(0.72);
  const skin = new Color('#ab7559');
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: DoubleSide });
  if (vest) {
    // Define the binding in bind space. A vertex-only color change leaves
    // jagged steps along the curves of the straps on this low-poly mesh.
    material.onBeforeCompile = shader => {
      shader.uniforms.shoulderTone = { value: skin };
      shader.vertexShader = 'varying vec3 vestPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nvestPos = position;'
      );
      shader.fragmentShader = 'varying vec3 vestPos; uniform vec3 shoulderTone;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          if (vestPos.y > 1.33) {
            float x = abs(vestPos.x);
            float armhole = .204 - .082 * smoothstep(1.35, 1.535, vestPos.y) - x;
            float depth = mix(.056, .119, smoothstep(-.067, .012, vestPos.z));
            float collar = length(vec2(x, (1.596 - vestPos.y) * .077 / depth)) - .077;
            float edge = min(armhole, collar);
            float aa = clamp(.5 * fwidth(edge), .0008, .005);
            vec3 cloth = diffuseColor.rgb * mix(.58, 1., smoothstep(.008-aa, .008+aa, edge));
            diffuseColor.rgb = mix(shoulderTone, cloth, smoothstep(-aa, aa, edge));
          }`);
    };
  }
  function tube(rings, across = 0) {
    const start = positions.length / 3;
    const segments = 48;
    rings.forEach(([axis, radius, depth, center, color, boneA, boneB = boneA, blend = 0], row) => {
      const a = bones.findIndex(bone => bone.name === boneA);
      const b = bones.findIndex(bone => bone.name === boneB);
      for (let i = 0; i < segments; i++) {
        const angle = i * 2 * Math.PI / segments;
        const c = Math.cos(angle), s = Math.sin(angle);
        const xyz = across
          ? [(axis + .028 * Math.max(0, 1 - (axis - .143) / .19)) * across, 1.504 + radius * c, center + depth * s]
          : [radius * c, axis, center + depth * s];
        if (vest && !across && axis < 1.08) {
          // Leave enough ease for the waistband when the hips turn.
          xyz[0] *= 1.025;
          xyz[2] *= 1.025;
        }
        // Let the neckline dip in front. Uneven vertical folds keep the hem
        // and side seams from reading as a perfectly smooth cylinder.
        if (!across) {
          const collar = Math.min(1, Math.max(0, (axis - 1.48) / .08));
          xyz[1] -= Math.max(0, s) ** 2 * collar * .044;
          xyz[1] += collar * (.013 - .029 * Math.abs(c) * (radius / .20));
          const drape = Math.max(0, 1 - (axis - .94) / .43);
          xyz[2] += drape * s * (.004 * Math.sin(angle * 11 + axis * 5) + .003 * Math.sin(angle * 6));
          xyz[1] += drape * .005 * Math.sin(3 * angle + .5);
        }
        positions.push(...xyz);
        colors.push(color.r, color.g, color.b);
        joints.push(a, b, 0, 0);
        weights.push(1-blend, blend, 0, 0);
        if (row === 0) continue;
        const v = start + row * segments + i, next = start + row * segments + (i+1)%segments;
        const face = [v-segments, v, next, v-segments, next, next-segments];
        if (across === 1) face.reverse();
        indices.push(...face);
      }
    });
  }
  const torso = [
    [.936,.193,.151,-.004,trim,'Hips'], [.945,.193,.151,-.004,fabric,'Hips'],
    [.952,.192,.149,-.004,fabric,'Hips'], [.982,.191,.146,-.005,fabric,'Hips'],
    [1.018,.187,.142,-.005,fabric,'Hips','Spine',.45], [1.051,.181,.137,-.002,fabric,'Spine'],
    [1.076,.177,.132,.002,fabric,'Spine'], [1.094,.18,.135,.002,fabric,'Spine'],
    [1.12,.174,.129,.004,fabric,'Spine','Spine1',.35], [1.19,.169,.124,.008,fabric,'Spine1'],
    [1.31,.18,.131,-.005,fabric,'Spine1','Spine2',.7], [1.40,.201,.141,-.015,fabric,'Spine2'],
    [1.46,.206,.135,-.022,fabric,'Spine2'], [1.515,.209,.119,-.028,fabric,'Spine2'],
    [1.545,.201,.105,-.032,fabric,'Spine2'], [1.556,.162,.095,-.034,fabric,'Spine2'],
    [1.561,.093,.091,-.035,fabric,'Spine2'], [1.563,.091,.09,-.035,trim,'Spine2'],
    [1.568,.079,.081,-.035,trim,'Spine2'], [1.569,.067,.073,-.035,skin,'Spine2'],
    [1.58,.048,.059,-.035,skin,'Spine2']
  ];
  if (item.pattern === 3) {
    // Sample the original outline, including any folds crossing each stripe.
    const outline = [...torso];
    for (let y = 1; y < 1.46; y += .058) {
      for (const ring of torso) if (ring[0] > y && ring[0] < y + .018) ring[4] = trim;
      for (const offset of [0, .002, .016, .018]) {
        const at = y + offset;
        const index = outline.findIndex(ring => ring[0] > at);
        const low = outline[index - 1], high = outline[index];
        const t = (at - low[0]) / (high[0] - low[0]);
        const color = offset > 0 && offset < .018 ? trim : fabric;
        const bone = ring => ring[7] > .5 ? ring[6] : ring[5];
        torso.push([at, ...[1,2,3].map(k => low[k] + (high[k] - low[k]) * t), color, bone(low), bone(high), t]);
      }
    }
    torso.sort((a,b) => a[0] - b[0]);
  }
  tube(torso);
  for (const side of [-1,1]) {
    const prefix=side===1?'Left':'Right';
    const arm=prefix+'Arm', fore=prefix+'ForeArm', hand=prefix+'Hand';
    if (vest) {
      tube([
        [.144,.012,.01,-.037,skin,arm], [.16,.05,.054,-.037,skin,arm],
        [.19,.069,.076,-.037,skin,arm], [.218,.074,.078,-.037,skin,arm],
        [.245,.072,.073,-.038,skin,arm], [.269,.064,.068,-.039,skin,arm],
        [.30,.058,.060,-.042,skin,arm], [.336,.056,.057,-.044,skin,arm]
      ],side);
    } else tube([
      // Round the cap around the shoulder pivot instead of stretching a
      // diagonal seam between the torso and an already rotated upper arm.
      [.143,.004,.005,-.037,fabric,arm], [.147,.032,.036,-.037,fabric,arm],
      [.156,.055,.059,-.037,fabric,arm], [.17,.07,.076,-.037,fabric,arm],
      [.191,.079,.085,-.037,fabric,arm], [.22,.081,.088,-.037,fabric,arm],
      [.258,.08,.085,-.04,fabric,arm], [.305,.077,.082,-.043,fabric,arm],
      [.348,.075,.080,-.045,fabric,arm], [.353,.076,.08,-.045,trim,arm],
      [.361,.076,.080,-.045,trim,arm], [.361,.054,.056,-.045,trim,arm]
    ],side);
    tube([
      [.318,.055,.057,-.044,skin,arm], [.393,.054,.053,-.047,skin,arm,fore,.12],
      [.454,.045,.046,-.051,skin,arm,fore,.5], [.514,.050,.048,-.050,skin,fore],
      [.610,.040,.038,-.048,skin,fore], [.708,.029,.031,-.046,skin,fore,hand,.65],
      [.728,.030,.032,-.045,skin,hand]
    ],side);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setAttribute('skinIndex',new Uint16BufferAttribute(joints,4));
  geometry.setAttribute('skinWeight',new Float32BufferAttribute(weights,4));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh=new SkinnedMesh(geometry,material);
  mesh.name = vest ? 'cotton_vest' : 'crew_neck';
  mesh.bind(source.skeleton,source.bindMatrix);
  mesh.frustumCulled=false;
  source.parent.add(mesh);
  return () => { mesh.removeFromParent(); geometry.dispose(); material.dispose(); };
}

