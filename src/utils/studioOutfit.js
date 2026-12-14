import { Color, DoubleSide } from 'three';
import { createLowerBody } from './lowerBody.js';
import { createCrewNeck } from './crewNeck.js';

// Style the bundled garment shells in bind space so patterns follow animation.
export function applyStudioOutfit(scene, outfit, top, pants, shoes) {
  const jacket = scene.getObjectByName('avaturn_look_0');
  const trousers = scene.getObjectByName('wardrobe_trousers');
  const feet = scene.getObjectByName('avaturn_shoes_0');
  const restorers = [];

  function dress(mesh, item, fragment, vertex = '') {
    const original = mesh.material;
    const material = original.clone();
    material.onBeforeCompile = shader => {
      shader.uniforms.clothingColor = { value: new Color(item.color) };
      shader.vertexShader = 'varying vec3 garmentPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\ngarmentPos = position;\n' + vertex
      );
      shader.fragmentShader = 'varying vec3 garmentPos; uniform vec3 clothingColor;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + fragment);
    };
    material.customProgramCacheKey = () => 'studio-outfit-' + item.id;
    mesh.material = material;
    restorers.push(() => { mesh.material = original; material.dispose(); });
  }

  if (outfit.top.startsWith('tshirt_') || outfit.top.startsWith('vest_')) {
    const visible = jacket.visible;
    jacket.visible = false;
    restorers.push(createCrewNeck(jacket, top), () => { jacket.visible = visible; });
  } else {
    dress(jacket, top, `
      vec3 fabric = clothingColor;
      ${top.pattern === 2 ? 'fabric *= 1.0 - 0.45 * max(smoothstep(0.72,0.88,cos(garmentPos.x*108.0)),smoothstep(0.72,0.88,cos(garmentPos.y*108.0)));' : ''}
      if (garmentPos.z > 0.02) {
        fabric *= 0.74 + 0.26 * smoothstep(0.004, 0.007, abs(garmentPos.x));
        float button = length(vec2(garmentPos.x, mod(garmentPos.y, 0.065)-0.0325));
        fabric = mix(vec3(0.78), fabric, smoothstep(0.003,0.005,button));
      }
      diffuseColor.rgb = fabric;`);
  }
  const boxers = outfit.pants.startsWith('boxers_');
  const socks = outfit.shoes.startsWith('socks_');
  if (boxers || socks) {
    restorers.push(createLowerBody(trousers, boxers, socks ? shoes : null));
  }
  if (boxers) {
    // Keep the original hip and upper-leg skin weights. Cut the fabric near
    // mid-thigh and flare the hems slightly to leave space around each leg.
    const pattern = pants.pattern === 2
      ? 'fabric += vec3(.12) * max(smoothstep(.91,.98,cos(p.x*128.)),smoothstep(.91,.98,cos(p.y*128.)));'
      : pants.pattern === 3 ? 'fabric += vec3(.16) * (1. - smoothstep(.001, .001 + fwidth(p.x), abs(mod(p.x + .014, .028) - .014)));' : '';
    dress(trousers, pants, `
      vec3 p = garmentPos;
      if (p.y < .735) discard;
      vec3 fabric = clothingColor;
      ${pattern}
      if (p.y > .975) fabric = vec3(.026,.028,.055);
      if (p.y < .746) fabric *= .74;
      diffuseColor.rgb = fabric * (.88 + .26 * diffuseColor.r);`, `
      float edge = 1.0 - smoothstep(.735, .89, position.y);
      // Widen the outside of each leg without pulling the inseam off the thigh.
      float flare = mix(.003, .009, smoothstep(.02, .09, abs(position.x)));
      transformed.x += edge * flare * sign(position.x);
      transformed.z += edge * .15 * (position.z - .01);`);
    trousers.material.side = DoubleSide;
  } else if (outfit.pants !== 'pants_original') {
    dress(trousers, pants, 'diffuseColor.rgb = clothingColor * (0.80 + 0.35 * diffuseColor.r);');
  }
  if (socks) {
    const visible = feet.visible;
    feet.visible = false;
    restorers.push(() => { feet.visible = visible; });
  } else if (outfit.shoes !== 'shoes_original') {
    dress(feet, shoes, 'diffuseColor.rgb = mix(vec3(0.74), clothingColor, smoothstep(0.014, 0.025, garmentPos.y));',
      'transformed.y -= 0.70 * max(position.y - 0.070, 0.0);');
  }
  return () => {
    restorers.forEach(restore => restore());
  };
}
