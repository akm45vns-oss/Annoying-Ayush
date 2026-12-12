import React, { Suspense, Component } from 'react';
import { useFrame } from '@react-three/fiber';
import AyushCharacter from './AyushCharacter';
import CustomAyushModel from './CustomAyushModel';

/**
 * 3D Loading Fallback inside Canvas: Cute pulsing heart with soft glow ring
 */
function ModelLoaderIndicator() {
  const meshRef = React.useRef();

  useFrame((state) => {
    if (meshRef.current) {
      const t = state.clock.getElapsedTime();
      meshRef.current.rotation.y = t * 2.5;
      meshRef.current.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
    }
  });

  return (
    <group position={[0, 0.4, 0]}>
      {/* Floating 3D heart icon */}
      <mesh ref={meshRef}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial 
          color="#ff4081" 
          emissive="#e91e63" 
          emissiveIntensity={0.6} 
          roughness={0.2} 
        />
      </mesh>
      {/* Soft halo */}
      <pointLight distance={2} intensity={1.5} color="#ff80ab" />
    </group>
  );
}

/**
 * Error boundary that catches GLTF parse/network errors and falls back to procedural character
 */
class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error) {
    console.warn('Custom 3D model failed to load. Falling back to procedural character:', error.message);
    if (this.props.onError) {
      this.props.onError(error);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * AyushModelManager
 * 
 * Orchestrates whether to render the custom 3D avatar (GLB/GLTF) or the procedural chibi avatar.
 * Auto-detects availability of `/models/ayush.glb` or uses a user-supplied model URL.
 */
export default function AyushModelManager({
  customModelUrl,
  reducedMotion,
  onTouchZone,
  currentAction = 'idle',
  isHovered = false,
  setIsHovered = () => {},
  volumeRef,
  equippedWardrobe = {}
}) {
  const activeUrl = customModelUrl || '/models/ayush.glb';
  // Procedural character as fallback
  const proceduralFallback = (
    <AyushCharacter
      currentAction={currentAction}
      onTouchZone={onTouchZone}
      reducedMotion={reducedMotion}
      isHovered={isHovered}
      setIsHovered={setIsHovered}
      volumeRef={volumeRef}
      equippedWardrobe={equippedWardrobe}
    />
  );

  // Render Custom Model with ErrorBoundary and Suspense Loader
  return (
    <ModelErrorBoundary 
      key={activeUrl}
      fallback={proceduralFallback}
    >
      <Suspense fallback={<ModelLoaderIndicator />}>
        <CustomAyushModel
            modelUrl={activeUrl}
            currentAction={currentAction}
            onTouchZone={onTouchZone}
            reducedMotion={reducedMotion}
            setIsHovered={setIsHovered}
            volumeRef={volumeRef}
            equippedWardrobe={equippedWardrobe}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}
