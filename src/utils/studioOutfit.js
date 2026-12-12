import { Color } from 'three';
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

  if (outfit.top.startsWith('tshirt_')) {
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
  if (outfit.pants !== 'pants_original') {
    dress(trousers, pants, 'diffuseColor.rgb = clothingColor * (0.80 + 0.35 * diffuseColor.r);');
  }
  if (outfit.shoes !== 'shoes_original') {
    dress(feet, shoes, 'diffuseColor.rgb = mix(vec3(0.74), clothingColor, smoothstep(0.014, 0.025, garmentPos.y));',
      'transformed.y -= 0.70 * max(position.y - 0.070, 0.0);');
  }
  return () => {
    restorers.forEach(restore => restore());
  };
}
