import React, { memo, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import AyushModelManager from './AyushModelManager';
import FloatingHearts from './FloatingHearts';

const CAMERA = { position: [0, 0.21, 3.24], rotation: [0, 0, 0], fov: 40.5, near: 0.1, far: 15 };
const RENDERER = {
  antialias: true, alpha: true, powerPreference: 'high-performance',
  toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1
};
const QUALITY = { low: 1, balanced: [1, 1.5], high: [1, 2] };
const LIGHTS = {
  day: { sky: '#fff8f0', key: '#fff4e3', fill: '#e0eaff', rim: '#ffe9cd', intensity: 2.1 },
  sunset: { sky: '#ffe3df', key: '#ffd1a6', fill: '#efdcff', rim: '#ffb365', intensity: 2.0 },
  night: { sky: '#d3daff', key: '#fbe1ee', fill: '#b5b9ff', rim: '#9eb7ff', intensity: 1.2 }
};

export default memo(function AyushScene({
  customModelUrl, currentAction, onTapPart, isHovered, setIsHovered, heartBurst, volumeRef,
  floatingEffectsEnabled, graphicsQuality, lightingMode, equippedWardrobe, onSwipe, onDoubleTap,
  paused, reducedMotion
}) {
  const [inView, setInView] = useState(true);
  const surface = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(surface.current);
    return () => observer.disconnect();
  }, []);
  const gesture = useRef(null);
  const lastTap = useRef(null);
  const light = LIGHTS[lightingMode] || LIGHTS.day;

  function cancelGesture() {
    clearTimeout(gesture.current?.timer);
    gesture.current = null;
  }

  useEffect(() => {
    window.addEventListener('blur', cancelGesture);
    return () => {
      cancelGesture();
      window.removeEventListener('blur', cancelGesture);
    };
  }, [paused]);

  function begin(e) {
    cancelGesture();
    if (!e.isPrimary || e.button !== 0) return;
    e.target.setPointerCapture(e.pointerId);
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp };
  }

  // Use simple touch zones for the initial hit. The DOM keeps tracking
  // the same finger even if it leaves the character or the canvas.
  function touchZone(part) {
    const press = gesture.current;
    if (!press) return;
    press.part = part;
    press.timer = setTimeout(() => {
      if (gesture.current === press) {
        cancelGesture();
        lastTap.current = null;
        onTapPart('longpress');
      }
    }, 520);
  }

  function move(e) {
    const press = gesture.current;
    if (press?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 14) {
      clearTimeout(press.timer);
      press.moved = true;
    }
  }

  function finish(e) {
    const press = gesture.current;
    if (press?.id !== e.pointerId) return;
    cancelGesture();
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    const previous = lastTap.current;
    lastTap.current = null;
    if (Math.abs(dx) > 54 && Math.abs(dy) < 50 && e.timeStamp - press.time < 480) {
      onSwipe(dx > 0 ? 'right' : 'left');
    } else if (!press.moved && Math.hypot(dx, dy) < 15) {
      if (previous && press.time - previous.time < 330 &&
          Math.hypot(press.x - previous.x, press.y - previous.y) < 40) {
        onDoubleTap();
      } else {
        lastTap.current = press;
        if (press.part) onTapPart(press.part);
      }
    }
  }

  return (
    <div ref={surface} className={`scene-container ${isHovered ? 'cursor-grab' : ''}`}
      onPointerDownCapture={begin} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={cancelGesture} onContextMenu={e => e.preventDefault()}>
      {floatingEffectsEnabled && <div className="scene-glints" aria-hidden="true"><i /><i /><i /></div>}
      <Canvas frameloop={paused || !inView ? 'never' : 'always'} dpr={QUALITY[graphicsQuality] || QUALITY.balanced}
        camera={CAMERA} gl={RENDERER}>
        <hemisphereLight args={[light.sky, '#ffdbd7', 1.45]} />
        <directionalLight position={[-3, 4, 4]} intensity={light.intensity} color={light.key} />
        <directionalLight position={[4, 1, 3]} intensity={0.85} color={light.fill} />
        <directionalLight position={[-2, 3, -3]} intensity={2.6} color={light.rim} />
        {floatingEffectsEnabled && <FloatingHearts burstTrigger={heartBurst} />}
        <AyushModelManager customModelUrl={customModelUrl} currentAction={currentAction}
          onTouchZone={touchZone} isHovered={isHovered} setIsHovered={setIsHovered}
          volumeRef={volumeRef} equippedWardrobe={equippedWardrobe} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
});
