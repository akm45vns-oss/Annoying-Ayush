import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { getRoomThemeById } from '../utils/roomSettings';

import StudioWindow from './StudioWindow';
import { Shape } from 'three';

const printHeart = new Shape();
printHeart.moveTo(0, -0.13);
printHeart.bezierCurveTo(-0.34, 0.09, -0.13, 0.26, 0, 0.12);
printHeart.bezierCurveTo(0.13, 0.26, 0.34, 0.09, 0, -0.13);

export default function RoomEnvironment({ themeId = 'studio', _lightingMode = 'day' }) {
  const starsRef = useRef();
  const theme = getRoomThemeById(themeId);

  useFrame((state) => {
    if (starsRef.current) {
      starsRef.current.rotation.y = state.clock.getElapsedTime() * 0.02;
    }
  });

  return (
    <group name="room-environment" position={[0, 0, -0.6]}>
      {/* 1. Curved Back Wall Panel - Extra wide & tall so no gray void is ever visible */}
      <mesh receiveShadow position={[0, 1.2, -1.8]}>
        <planeGeometry args={[14.0, 10.0]} />
        <meshStandardMaterial 
          color={theme.wallColor} 
          roughness={0.9} 
          metalness={0.05} 
        />
      </mesh>

      {/* 2. Room Floor Plane - Deep and wide floor */}
      <mesh receiveShadow position={[0, -0.90, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14.0, 12.0]} />
        <meshStandardMaterial 
          color={theme.floorColor} 
          roughness={0.8} 
        />
      </mesh>

      {/* 3. Baseboard / Trim molding */}
      <mesh position={[0, -0.86, -1.78]}>
        <boxGeometry args={[14.0, 0.08, 0.04]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} />
      </mesh>

      {/* 4. THEME-SPECIFIC 3D DECORATIONS */}
      {themeId === 'studio' && (
        <group position={[0, 0, 0]}>
          {/* Wall Picture Frame: Cute Heart Art */}
          <group position={[1.08, 0.98, -1.74]}>
            <mesh>
              <boxGeometry args={[0.7, 0.9, 0.03]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[0.6, 0.8]} />
              <meshStandardMaterial color="#f4d4bb" />
            </mesh>
            <mesh position={[0, 0, 0.027]}>
              <shapeGeometry args={[printHeart]} />
              <meshStandardMaterial color="#ae4f69" />
            </mesh>
          </group>

          <StudioWindow />
          <mesh position={[0, -0.23, -1.77]}>
            <boxGeometry args={[14, 1.16, 0.02]} />
            <meshStandardMaterial color="#dfacb7" roughness={1} />
          </mesh>
          <mesh position={[0, 0.36, -1.75]}>
            <boxGeometry args={[14, 0.035, 0.04]} />
            <meshStandardMaterial color="#fff0dc" />
          </mesh>
        </group>
      )}

      {themeId === 'sunset' && (
        <group position={[0, 0, 0]}>
          {/* Glowing Sunset Window */}
          <group position={[0, 0.9, -1.77]}>
            <mesh>
              <boxGeometry args={[2.8, 1.8, 0.03]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} />
            </mesh>
            {/* Window Glass with Sunset Gradient Feel */}
            <mesh position={[0, 0, 0.02]}>
              <planeGeometry args={[2.6, 1.6]} />
              <meshBasicMaterial color="#ff7043" />
            </mesh>
            {/* Balcony Railing */}
            <mesh position={[0, -0.6, 0.08]}>
              <boxGeometry args={[2.7, 0.04, 0.06]} />
              <meshStandardMaterial color="#37474f" />
            </mesh>
          </group>
        </group>
      )}

      {themeId === 'night' && (
        <group position={[0, 0, 0]}>
          {/* Crescent Moon Wall Lamp */}
          <group position={[1.4, 1.2, -1.76]}>
            <mesh>
              <torusGeometry args={[0.22, 0.045, 12, 24, Math.PI * 1.4]} />
              <meshStandardMaterial color="#fff59d" emissive="#fff59d" emissiveIntensity={0.6} />
            </mesh>
            <pointLight color="#fff9c4" intensity={0.5} distance={2.5} />
          </group>

          {/* Twinkling Star Points */}
          <points ref={starsRef} position={[0, 0.8, -1.74]}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                args={[
                  new Float32Array([
                    -1.2, 1.2, 0,
                    -0.8, 0.6, 0,
                    -1.5, 0.4, 0,
                    0.2, 1.4, 0,
                    0.8, 1.0, 0,
                    -0.3, 0.9, 0,
                    1.1, 0.5, 0,
                    -1.6, 1.5, 0
                  ]),
                  3
                ]}
              />
            </bufferGeometry>
            <pointsMaterial size={0.06} color="#ffffff" />
          </points>
        </group>
      )}

      {themeId === 'garden' && (
        <group position={[0, 0, 0]}>
          {/* Garden Paper Lantern */}
          <group position={[-1.4, 1.1, -1.76]}>
            <mesh>
              <cylinderGeometry args={[0.16, 0.16, 0.32, 16]} />
              <meshStandardMaterial color="#ffebee" emissive="#ffcdd2" emissiveIntensity={0.5} />
            </mesh>
            <pointLight color="#ffebee" intensity={0.4} distance={2.0} />
          </group>
        </group>
      )}
    </group>
  );
}
