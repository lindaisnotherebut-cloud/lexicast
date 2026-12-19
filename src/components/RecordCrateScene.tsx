import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { Episode } from '../types';
import { createCoverTexture, createDividerTabTexture, createWalnutPBR } from '../textures/pbrMaterials';
import { WalnutCrate } from './WalnutCrate';

interface RecordCrateSceneProps {
  episodes: Episode[];
  activeIdx: number;
  onSelectIdx: (idx: number) => void;
  onOpenEpisode: (idx: number) => void;
}

interface VinylJacketProps {
  episode: Episode;
  index: number;
  activeIdx: number;
  total: number;
  onSelect: () => void;
  onOpen: () => void;
}

/**
 * Single 12-inch Matte Cardstock Vinyl Jacket with Critically-Damped Spring Flip Physics.
 * Automatically scales to 100+ episodes by rendering a sliding window around activeIdx.
 */
const VinylJacket: React.FC<VinylJacketProps> = ({
  episode,
  index,
  activeIdx,
  onSelect,
  onOpen,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const offset = index - activeIdx; // 0 = active hero record, <0 = flipped forward, >0 = stacked behind

  const frontTex = useMemo(
    () => createCoverTexture(episode.artStyle, index),
    [episode.artStyle, index]
  );

  // Clean up GPU texture on unmount
  useEffect(() => () => frontTex.dispose(), [frontTex]);

  const materials = useMemo(() => {
    const edgeMat = new THREE.MeshStandardMaterial({ color: '#E4DFD3', roughness: 0.85 });
    const backMat = new THREE.MeshStandardMaterial({ color: '#1A1A1D', roughness: 0.82 });
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.72,
      metalness: 0.02,
    });
    return [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat];
  }, [frontTex]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-10.5 * dt); // Critically-damped smooth spring

    let targetZ = 0;
    let targetY = 0;
    let targetRotX = 0;

    if (offset === 0) {
      // Hero active record: lifted slightly & pitched proudly forward toward viewer
      targetZ = 0.56;
      targetY = 0.18;
      targetRotX = -0.19;
    } else if (offset < 0) {
      // Flipped-forward records resting cleanly against front walnut lip
      const kFlip = Math.min(Math.abs(offset), 4);
      targetZ = 1.06 + (1 - kFlip) * 0.08;
      targetY = -0.06;
      targetRotX = -0.34;
    } else {
      // Stacked records behind active hero receding smoothly into the crate
      targetZ = 0.22 - offset * 0.24;
      targetY = 0.02;
      targetRotX = -0.04;
    }

    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, k);
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, k);
  });

  // Hide sleeves outside visible crate depth window (supports 100+ episodes effortlessly!)
  const visible = offset >= -3 && offset <= 7;
  if (!visible) return null;

  return (
    <group
      ref={groupRef}
      position={[0, 0.02, 0.22 - offset * 0.24]}
      onClick={(e) => {
        e.stopPropagation();
        if (offset === 0) onOpen();
        else onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Pivot around bottom edge of the 12-inch jacket (2.18 x 2.18 x 0.032) */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow material={materials}>
        <boxGeometry args={[2.18, 2.18, 0.032]} />
      </mesh>
    </group>
  );
};

interface DividerTabProps {
  label: string;
  zPos: number;
  tabOffsetX: number;
  onClick: () => void;
}

const DividerTab: React.FC<DividerTabProps> = ({ label, zPos, tabOffsetX, onClick }) => {
  const tex = useMemo(() => createDividerTabTexture(label), [label]);
  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <group
      position={[0, 0.02, zPos]}
      rotation={[-0.04, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Main divider body */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.22, 2.16, 0.016]} />
        <meshStandardMaterial color="#E5E2D9" roughness={0.65} />
      </mesh>
      {/* Raised category tab lip */}
      <mesh position={[tabOffsetX, 1.66, 0]} castShadow>
        <boxGeometry args={[0.78, 0.22, 0.018]} />
        <meshStandardMaterial map={tex} roughness={0.55} />
      </mesh>
    </group>
  );
};

const CrateRig: React.FC<RecordCrateSceneProps> = ({
  episodes,
  activeIdx,
  onSelectIdx,
  onOpenEpisode,
}) => {
  const rigRef = useRef<THREE.Group>(null);
  const pbr = useMemo(() => createWalnutPBR(), []);

  useEffect(() => {
    return () => {
      pbr.longGrainMap.dispose();
      pbr.endGrainMap.dispose();
      pbr.bumpMap.dispose();
      pbr.roughnessMap.dispose();
    };
  }, [pbr]);

  // Unique category tabs with first episode index
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    episodes.forEach((ep, i) => {
      if (!map.has(ep.category)) map.set(ep.category, i);
    });
    return Array.from(map.entries()).slice(0, 3);
  }, [episodes]);

  // Subtle interactive studio parallax following pointer
  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;
    const dt = Math.min(delta, 0.05);
    const targetRotY = -0.52 + state.pointer.x * 0.14;
    const targetRotX = 0.08 - state.pointer.y * 0.06;
    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, targetRotY, 1 - Math.exp(-5 * dt));
    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, targetRotX, 1 - Math.exp(-5 * dt));
  });

  return (
    <group ref={rigRef} position={[-0.22, -0.05, 0]} rotation={[0.08, -0.52, 0]}>
      <WalnutCrate pbr={pbr} />

      {/* Sliding window of 3D Vinyl Jackets */}
      {episodes.map((ep, idx) => (
        <VinylJacket
          key={ep.id}
          episode={ep}
          index={idx}
          activeIdx={activeIdx}
          total={episodes.length}
          onSelect={() => onSelectIdx(idx)}
          onOpen={() => onOpenEpisode(idx)}
        />
      ))}

      {/* Matte Plastic Category Divider Tabs */}
      {categories.map(([cat, firstIdx], cIdx) => {
        const offset = firstIdx - activeIdx;
        if (offset < 0 || offset > 6) return null;
        return (
          <DividerTab
            key={cat}
            label={cat}
            zPos={0.22 - offset * 0.24 - 0.11}
            tabOffsetX={-0.66 + cIdx * 0.56}
            onClick={() => onSelectIdx(firstIdx)}
          />
        );
      })}
    </group>
  );
};

export const RecordCrateScene: React.FC<RecordCrateSceneProps> = (props) => {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [0.4, 2.35, 5.1], fov: 33 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
    >
      <color attach="background" args={['#F1F1EE']} />

      {/* Studio Softbox Lighting via Procedural Lightformers (Zero heavy HDRI downloads!) */}
      <ambientLight intensity={0.42} />
      <directionalLight
        position={[4.5, 6.5, 4.2]}
        intensity={1.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.4} color="#FFF4E6" />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 6, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 6, 1]}
          color="#FFFFFF"
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          position={[-6, 3, 4]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[6, 4, 1]}
          color="#FFF8EE"
        />
      </Environment>

      <CrateRig {...props} />

      <ContactShadows
        position={[-0.22, -0.84, 0]}
        opacity={0.34}
        scale={9.5}
        blur={2.1}
        far={3.2}
        color="#23170F"
      />
    </Canvas>
  );
};
