import React, { useEffect, useState } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';

// Paint once so the window and its garden cost a single textured plane.
function paintWindow() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  const arch = (x, y, width, height) => {
    ctx.beginPath();
    ctx.arc(x + width / 2, y + width / 2, width / 2, Math.PI, 2 * Math.PI);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
  };

  arch(12, 10, 488, 732);
  ctx.fillStyle = '#fdf3dd';
  ctx.fill();
  ctx.save();
  arch(32, 31, 448, 682);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, 60, 0, 700);
  sky.addColorStop(0, '#c9afcc');
  sky.addColorStop(0.65, '#f6bbc0');
  sky.addColorStop(1, '#ffe4bb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 768);
  ctx.fillStyle = '#fff1cb';
  ctx.beginPath();
  ctx.arc(340, 290, 53, 0, 2 * Math.PI);
  ctx.fill();
  for (const [height, slope, color] of [[493, -145, '#d8a5b2'], [522, 120, '#bb889e'], [599, -110, '#987a92']]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.bezierCurveTo(190, height + slope, 320, height - slope, 512, height - 52);
    ctx.lineTo(512, 768);
    ctx.lineTo(0, 768);
    ctx.fill();
  }
  ctx.fillStyle = '#fff0d7';
  ctx.fillRect(249, 0, 14, 768);
  ctx.fillRect(0, 360, 512, 13);
  ctx.restore();
  ctx.fillStyle = '#e9c4a9';
  ctx.fillRect(2, 728, 508, 19);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export default function StudioWindow() {
  const [texture] = useState(paintWindow);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[-1.1, 0.82, -1.72]}>
      <planeGeometry args={[1.12, 1.68]} />
      <meshStandardMaterial map={texture} transparent alphaTest={0.1} roughness={1} />
    </mesh>
  );
}
