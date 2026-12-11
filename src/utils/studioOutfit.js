import { Color } from 'three';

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

  if (top.id !== 'tshirt_original') {
    const buttonDown = outfit.top.startsWith('shirt_');
    const sleeveEnd = buttonDown ? '1.0' : '0.36';
    const cut = `
      float neckline = 1.565 + 0.048 * smoothstep(0.0, 0.11, abs(garmentPos.x));
      float cloth = step(abs(garmentPos.x), ${sleeveEnd});`;
    dress(jacket, top, cut + `
      if (cloth > 0.5) {
        vec3 fabric = clothingColor;
        ${top.pattern === 2 ? 'fabric *= 1.0 - 0.45 * max(smoothstep(0.72,0.88,cos(garmentPos.x*108.0)),smoothstep(0.72,0.88,cos(garmentPos.y*108.0)));' : ''}
        ${top.pattern === 3 ? 'fabric *= mix(0.42,1.0,smoothstep(-0.1,0.1,cos(garmentPos.y*112.0)));' : ''}
        ${buttonDown ? `if (garmentPos.z > 0.02) {
          float seam = 1.0 - smoothstep(0.002,0.005,abs(garmentPos.x));
          fabric *= 1.0 - 0.32*seam;
          float button = (1.0-smoothstep(0.003,0.005,length(vec2(garmentPos.x,mod(garmentPos.y,0.065)-0.0325))));
          fabric = mix(fabric,vec3(0.75),button);
          if (abs(garmentPos.x)<0.077 && garmentPos.y>1.50+abs(abs(garmentPos.x)-0.044)*1.8) fabric *= 0.7;
        }` : 'if (garmentPos.y > neckline - 0.014) fabric *= 0.72;'}
        diffuseColor.rgb = fabric;
      } else {
        diffuseColor.rgb = vec3(0.38, 0.18, 0.09);
      }`, cut + 'transformed -= normal * mix(0.017, 0.004, cloth);');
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
