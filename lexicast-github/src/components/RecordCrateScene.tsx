import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { Episode } from '../types';
import {
  POLY_HAVEN_ASSETS,
  WalnutPBRSet,
  createCoverTexture,
  createDividerTabTexture,
  createWalnutPBR,
  loadPolyHavenPBR,
} from '../textures/pbrMaterials';
import { WalnutCrate } from './WalnutCrate';

interface RecordCrateSceneProps {
  episodes: Episode[];
  activeIdx: number;
  searchMode?: boolean;
  onSelectIdx: (idx: number) => void;
  onOpenEpisode: (idx: number) => void;
}

interface VinylJacketProps {
  episode: Episode;
  index: number;
  activeIdx: number;
  paperNormalMap?: THREE.Texture;
  onSelect: () => void;
  onOpen: () => void;
}

class HdriErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const FallbackStudioEnv: React.FC = () => (
  <Environment resolution={256}>
    <Lightformer
      form="rect"
      intensity={2.2}
      position={[2, 6, 4]}
      rotation={[Math.PI / 2, 0, 0]}
      scale={[12, 8, 1]}
      color="#FFFFFF"
    />
    <Lightformer
      form="rect"
      intensity={1.5}
      position={[6, 3, 5]}
      rotation={[0, -Math.PI / 3, 0]}
      scale={[8, 5, 1]}
      color="#FFF7EB"
    />
  </Environment>
);

const SLEEVE_EDGE_PALETTE = [
  '#EBE5D8',
  '#DED6C5',
  '#E5DFD0',
  '#30343B',
  '#D8CEBA',
  '#EAE3D5',
  '#C9BFA9',
  '#E3DCCD',
];

/**
 * 12-inch Museum Cardstock Vinyl Jacket pivoted on its physical BOTTOM EDGE (y=0 inside group)
 * with subtle organic stack variance, varied archival spine paper tones, and tactile paper normal map.
 */
const VinylJacket: React.FC<VinylJacketProps> = ({
  episode,
  index,
  activeIdx,
  paperNormalMap,
  onSelect,
  onOpen,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const offset = index - activeIdx;

  // Deterministic subtle organic height/x-shift so the record stack feels genuinely hand-shelved
  const jitterX = ((index * 17) % 7 - 3) * 0.004;
  const jitterY = ((index * 13) % 5 - 2) * 0.006;

  const frontTex = useMemo(
    () => createCoverTexture(episode.artStyle, index),
    [episode.artStyle, index]
  );

  useEffect(() => () => frontTex.dispose(), [frontTex]);

  const edgeColor = SLEEVE_EDGE_PALETTE[index % SLEEVE_EDGE_PALETTE.length];

  const materials = useMemo(() => {
    const edgeMat = new THREE.MeshStandardMaterial({
      color: edgeColor,
      roughness: 0.9,
      metalness: 0.0,
    });
    const backMat = new THREE.MeshStandardMaterial({
      color: '#E6E0D2',
      normalMap: paperNormalMap ?? null,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.88,
    });
    const frontMat = new THREE.MeshStandardMaterial({
      map: frontTex,
      normalMap: paperNormalMap ?? null,
      normalScale: new THREE.Vector2(0.20, 0.20),
      roughness: 0.84,
      metalness: 0.01,
    });
    return [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat];
  }, [frontTex, paperNormalMap, edgeColor]);

  useEffect(() => {
    return () => {
      materials[0].dispose();
      materials[4].dispose();
      materials[5].dispose();
    };
  }, [materials]);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-10 * dt);

    let targetZ = 0;
    let targetY = -0.51;
    let targetRotX = 0;

    if (offset === 0) {
      targetZ = 0.56;
      targetY = activeIdx > 0 ? -0.36 : -0.51;
      targetRotX = -0.09;
    } else if (offset === -1) {
      // Pivots from bottom edge inside crate floor -> leans cleanly forward onto low front lip, ZERO clipping
      targetZ = 0.88;
      targetY = -0.50;
      targetRotX = 0.40;
    } else {
      targetZ = 0.40 - offset * 0.098;
      targetY = -0.51 + jitterY;
      targetRotX = -0.06;
    }

    g.position.z = THREE.MathUtils.lerp(g.position.z, targetZ, k);
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, k);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, targetRotX, k);
  });

  if (offset < -1 || offset > 9) return null;

  return (
    <group
      ref={groupRef}
      position={[offset === 0 ? 0 : jitterX, -0.51, 0.40 - offset * 0.098]}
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
      {/* Physical bottom edge at local y=0 */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow material={materials}>
        <boxGeometry args={[1.98, 1.70, 0.028]} />
      </mesh>
      {/* Subtle dark vinyl inner-sleeve lip peeking 1.5mm above spine for authentic analog depth */}
      <mesh position={[0, 1.702, -0.002]}>
        <boxGeometry args={[1.94, 0.006, 0.008]} />
        <meshStandardMaterial color="#1E1E20" roughness={0.65} />
      </mesh>
    </group>
  );
};

const ArchivalFillers: React.FC<{ count: number; startZ: number }> = ({ count, startZ }) => {
  const colors = ['#E6E0D3', '#24272D', '#D7A33B', '#C24227', '#234C7D', '#DFD9CA', '#2E4335', '#E8E2D5'];
  return (
    <>
      {Array.from({ length: count }).map((_, i) => {
        const z = startZ - i * 0.066;
        if (z < -0.94) return null;
        return (
          <mesh
            key={`filler-${i}`}
            position={[((i % 3) - 1) * 0.006, 0.34, z]}
            rotation={[-0.06, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[1.96, 1.66, 0.022]} />
            <meshStandardMaterial color={colors[i % colors.length]} roughness={0.86} />
          </mesh>
        );
      })}
    </>
  );
};

interface DividerTabProps {
  label: string;
  zPos: number;
  tabOffsetX: number;
  onClick: () => void;
}

/**
 * Rounded Archival Manila Folder Divider Tab matching the die-cut silhouette in reference mockup
 */
const DividerTab: React.FC<DividerTabProps> = ({ label, zPos, tabOffsetX, onClick }) => {
  const tex = useMemo(() => createDividerTabTexture(label), [label]);

  const tabCapGeo = useMemo(() => {
    const w = 0.70;
    const h = 0.21;
    const r = 0.048;
    const s = new THREE.Shape();
    s.moveTo(-w / 2 - 0.03, 0);
    s.lineTo(-w / 2, h - r);
    s.quadraticCurveTo(-w / 2, h, -w / 2 + r, h);
    s.lineTo(w / 2 - r, h);
    s.quadraticCurveTo(w / 2, h, w / 2, h - r);
    s.lineTo(w / 2 + 0.03, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
  }, []);

  useEffect(() => {
    return () => {
      tex.dispose();
      tabCapGeo.dispose();
    };
  }, [tex, tabCapGeo]);

  return (
    <group
      position={[0, -0.50, zPos]}
      rotation={[-0.06, 0, 0]}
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
      {/* Full archival manila divider sheet */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.00, 1.70, 0.012]} />
        <meshStandardMaterial color="#D6C8AE" roughness={0.78} />
      </mesh>
      {/* Die-cut rounded manila tab ear */}
      <mesh geometry={tabCapGeo} position={[tabOffsetX, 1.69, -0.007]} castShadow>
        <meshStandardMaterial color="#D6C8AE" roughness={0.76} />
      </mesh>
      {/* Crisp printed label overlay on front of rounded tab */}
      <mesh position={[tabOffsetX, 1.795, 0.010]}>
        <planeGeometry args={[0.64, 0.17]} />
        <meshStandardMaterial map={tex} roughness={0.72} />
      </mesh>
    </group>
  );
};

const CrateRig: React.FC<RecordCrateSceneProps> = ({
  episodes,
  activeIdx,
  searchMode = false,
  onSelectIdx,
  onOpenEpisode,
}) => {
  const rigRef = useRef<THREE.Group>(null);
  const fallbackPbr = useMemo(() => createWalnutPBR(), []);
  const [pbr, setPbr] = useState<WalnutPBRSet>(fallbackPbr);

  useEffect(() => {
    const cancelLoad = loadPolyHavenPBR((upgrade) => {
      setPbr((prev) => ({ ...prev, ...upgrade }));
    });
    return () => {
      cancelLoad();
      fallbackPbr.longGrainMap.dispose();
      fallbackPbr.endGrainMap.dispose();
      fallbackPbr.bumpMap.dispose();
      fallbackPbr.roughnessMap.dispose();
    };
  }, [fallbackPbr]);

  const categories = useMemo(() => {
    const wanted = ['CINEMA', 'SCIENCE', 'PHILOSOPHY'];
    const res: [string, number][] = [];
    wanted.forEach((cat) => {
      const idx = episodes.findIndex((e) => e.category.toUpperCase() === cat);
      if (idx >= 0) res.push([cat, idx]);
    });
    if (res.length < 3) {
      const seen = new Set(res.map((r) => r[0]));
      episodes.forEach((ep, i) => {
        if (res.length < 3 && !seen.has(ep.category)) {
          seen.add(ep.category);
          res.push([ep.category, i]);
        }
      });
    }
    return res;
  }, [episodes]);

  useFrame((state, delta) => {
    const rig = rigRef.current;
    if (!rig) return;
    const dt = Math.min(delta, 0.05);
    const k = 1 - Math.exp(-6.5 * dt);

    const targetX = searchMode ? 0.0 : -1.24;
    const targetY = searchMode ? -0.88 : -0.02;
    const targetZ = searchMode ? -0.35 : 0.0;
    const targetScale = searchMode ? 0.65 : 0.85;
    const targetRotY = (searchMode ? -0.34 : 0.48) + (searchMode ? 0 : state.pointer.x * 0.08);
    const targetRotX = (searchMode ? 0.06 : 0.03) - (searchMode ? 0 : state.pointer.y * 0.025);

    rig.position.x = THREE.MathUtils.lerp(rig.position.x, targetX, k);
    rig.position.y = THREE.MathUtils.lerp(rig.position.y, targetY, k);
    rig.position.z = THREE.MathUtils.lerp(rig.position.z, targetZ, k);
    const nextS = THREE.MathUtils.lerp(rig.scale.x, targetScale, k);
    rig.scale.setScalar(nextS);
    rig.rotation.y = THREE.MathUtils.lerp(rig.rotation.y, targetRotY, k);
    rig.rotation.x = THREE.MathUtils.lerp(rig.rotation.x, targetRotX, k);
  });

  const visibleCount = Math.min(episodes.length, 8);
  const remainingBehind = Math.max(0, visibleCount - 1 - Math.min(activeIdx, visibleCount - 1));
  const fillerStartZ = 0.40 - (remainingBehind + 1) * 0.098 - 0.04;

  // Staggered depths & horizontal offsets matching the reference mockup's legible rhythm
  const tabSlots = [
    { z: -0.78, x: -0.60 },
    { z: -0.36, x: 0.24 },
    { z: 0.16, x: -0.34 },
  ];

  return (
    <group
      ref={rigRef}
      position={[searchMode ? 0.0 : -1.24, searchMode ? -0.88 : -0.02, searchMode ? -0.35 : 0]}
      scale={searchMode ? 0.65 : 0.85}
      rotation={[0.03, searchMode ? -0.34 : 0.48, 0]}
    >
      <WalnutCrate pbr={pbr} />

      {episodes.map((ep, idx) => (
        <VinylJacket
          key={ep.id}
          episode={ep}
          index={idx}
          activeIdx={activeIdx}
          paperNormalMap={pbr.paperNormalMap}
          onSelect={() => onSelectIdx(idx)}
          onOpen={() => onOpenEpisode(idx)}
        />
      ))}

      <ArchivalFillers count={8} startZ={fillerStartZ} />

      {categories.map(([cat, firstIdx], cIdx) => {
        const slot = tabSlots[cIdx] || { z: -0.7, x: 0 };
        return (
          <DividerTab
            key={cat}
            label={cat}
            zPos={slot.z}
            tabOffsetX={slot.x}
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
      shadows="soft"
      dpr={[1, 2]}
      camera={{ position: [0.0, 2.35, 7.6], fov: 26.5 }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.06,
      }}
    >
      <color attach="background" args={['#EFEFEA']} />

      {/* Warm Museum Studio Three-Point Lighting */}
      <hemisphereLight args={['#FFFDF9', '#D8CEC0', 0.88]} />
      {/* Primary soft studio key light from upper-right-front -> casts realistic grounded shadow to front-left */}
      <directionalLight
        position={[4.2, 7.2, 5.2]}
        intensity={1.55}
        color="#FFF9F0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
        shadow-bias={-0.0003}
        shadow-radius={4}
      />
      {/* Gentle cool-warm fill from left to reveal dovetail grain */}
      <directionalLight position={[-5.2, 3.8, 3.6]} intensity={0.62} color="#F7F3EC" />
      {/* Subtle rim light from back to kiss beveled walnut edges & paper spines */}
      <directionalLight position={[0.0, 4.5, -5.0]} intensity={0.42} color="#FFFBF4" />

      <HdriErrorBoundary fallback={<FallbackStudioEnv />}>
        <Suspense fallback={<FallbackStudioEnv />}>
          <Environment
            files={POLY_HAVEN_ASSETS.studioHdri}
            environmentIntensity={0.82}
          />
        </Suspense>
      </HdriErrorBoundary>

      <CrateRig {...props} />

      {/* True directional shadow-catcher studio floor directly under the crate */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[props.searchMode ? 0.0 : -1.24, props.searchMode ? -1.29 : -0.555, props.searchMode ? -0.35 : 0]}
        receiveShadow
      >
        <planeGeometry args={[10, 10]} />
        <shadowMaterial transparent opacity={0.055} color="#261A10" />
      </mesh>

      {/* Tight base ambient-occlusion contact shadow so crate sits heavily on the studio surface */}
      <ContactShadows
        position={[props.searchMode ? 0.0 : -1.24, props.searchMode ? -1.28 : -0.55, props.searchMode ? -0.35 : 0]}
        opacity={0.42}
        scale={4.6}
        blur={2.6}
        far={2.4}
        color="#24160D"
      />
    </Canvas>
  );
};
