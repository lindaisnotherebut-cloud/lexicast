import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { WalnutPBRSet } from '../textures/pbrMaterials';

interface WalnutCrateProps {
  pbr: WalnutPBRSet;
}

/**
 * Museum-Grade Sculptural Oiled American Walnut Vinyl Crate:
 * - Iconic tall-back, sweeping-slope trapezoid side walls (strictly aligned with reference silhouette)
 * - Beveled solid walnut planks catching crisp studio specular highlights
 * - Real Poly Haven CC0 2K Walnut Veneer PBR (Diffuse, Normal, Roughness, AO)
 * - Flush alternating espresso end-grain dovetail corner fingers
 * - Full dark charcoal wool felt interior lining (floor + inner side walls) for lush shadow contrast
 */
export const WalnutCrate: React.FC<WalnutCrateProps> = ({ pbr }) => {
  // Sculptural sloped side wall (tall 1.56 back with flat rear shoulder -> sweeping diagonal down to 0.72 front)
  const sideWallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.12, 0);
    shape.lineTo(1.12, 0);
    shape.lineTo(1.12, 0.72);
    shape.lineTo(-0.76, 1.56);
    shape.lineTo(-1.12, 1.56);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.088,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 3,
    });
    geo.rotateY(-Math.PI / 2);
    return geo;
  }, []);

  // Matching recessed dark charcoal felt inner side liner
  const innerFeltSideGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.02, 0.08);
    shape.lineTo(1.02, 0.08);
    shape.lineTo(1.02, 0.66);
    shape.lineTo(-0.74, 1.48);
    shape.lineTo(-1.02, 1.48);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: false,
    });
    geo.rotateY(-Math.PI / 2);
    return geo;
  }, []);

  // Beveled front wall
  const frontWallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.175, 0);
    shape.lineTo(1.175, 0);
    shape.lineTo(1.175, 0.715);
    shape.lineTo(-1.175, 0.715);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 3,
    });
    return geo;
  }, []);

  // Beveled tall back wall
  const backWallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.175, 0);
    shape.lineTo(1.175, 0);
    shape.lineTo(1.175, 1.555);
    shape.lineTo(-1.175, 1.555);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.006,
      bevelSegments: 3,
    });
    return geo;
  }, []);

  const longMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: pbr.isPhotoPBR ? '#8A6348' : '#7A5134',
        map: pbr.longGrainMap,
        normalMap: pbr.normalMap ?? null,
        normalScale: new THREE.Vector2(1.15, 1.15),
        bumpMap: pbr.normalMap ? null : pbr.bumpMap,
        bumpScale: 0.008,
        roughnessMap: pbr.roughnessMap,
        roughness: pbr.isPhotoPBR ? 0.54 : 0.56,
        aoMap: pbr.aoMap ?? null,
        aoMapIntensity: 0.65,
        metalness: 0.02,
        clearcoat: 0.22,
        clearcoatRoughness: 0.36,
      }),
    [pbr]
  );

  // Rich espresso end-grain for authentic dovetail corner contrast
  const endGrainMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: pbr.isPhotoPBR ? '#382012' : '#321B0E',
        map: pbr.endGrainMap,
        normalMap: pbr.normalMap ?? null,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: pbr.roughnessMap,
        roughness: 0.82,
        aoMap: pbr.aoMap ?? null,
        aoMapIntensity: 0.7,
        metalness: 0.01,
        clearcoat: 0.06,
      }),
    [pbr]
  );

  // Deep charcoal acoustic wool felt interior
  const feltMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#1C1917',
        normalMap: pbr.feltNormalMap ?? null,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughness: 0.97,
        metalness: 0.0,
      }),
    [pbr.feltNormalMap]
  );

  useEffect(() => {
    return () => {
      longMat.dispose();
      endGrainMat.dispose();
      feltMat.dispose();
      sideWallGeo.dispose();
      innerFeltSideGeo.dispose();
      frontWallGeo.dispose();
      backWallGeo.dispose();
    };
  }, [longMat, endGrainMat, feltMat, sideWallGeo, innerFeltSideGeo, frontWallGeo, backWallGeo]);

  // Crisp alternating mortise/tenon dovetail fingers along front & back vertical corners
  const frontPins = [0.065, 0.205, 0.345, 0.485, 0.625];
  const backPins = [0.08, 0.24, 0.40, 0.56, 0.72, 0.88, 1.04, 1.20, 1.36, 1.50];

  return (
    <group position={[0, -0.62, 0]}>
      {/* Solid walnut bottom floor */}
      <mesh position={[0, 0.044, 0]} receiveShadow castShadow material={longMat}>
        <boxGeometry args={[2.36, 0.088, 2.24]} />
      </mesh>

      {/* Deep charcoal wool felt interior floor & inner side walls */}
      <mesh position={[0, 0.092, 0]} receiveShadow material={feltMat}>
        <boxGeometry args={[2.16, 0.012, 2.04]} />
      </mesh>
      <mesh geometry={innerFeltSideGeo} material={feltMat} position={[-1.084, 0, 0]} receiveShadow />
      <mesh geometry={innerFeltSideGeo} material={feltMat} position={[1.096, 0, 0]} receiveShadow />
      <mesh position={[0, 0.78, -1.022]} receiveShadow material={feltMat}>
        <boxGeometry args={[2.16, 1.38, 0.012]} />
      </mesh>

      {/* Beveled Front Low Walnut Wall */}
      <mesh
        geometry={frontWallGeo}
        material={longMat}
        position={[0, 0, 1.036]}
        castShadow
        receiveShadow
      />

      {/* Beveled Tall Back Walnut Wall */}
      <mesh
        geometry={backWallGeo}
        material={longMat}
        position={[0, 0, -1.118]}
        castShadow
        receiveShadow
      />

      {/* Left & Right Sculptural Sloped Walnut Side Walls */}
      <mesh
        geometry={sideWallGeo}
        material={longMat}
        position={[-1.096, 0, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={sideWallGeo}
        material={longMat}
        position={[1.184, 0, 0]}
        castShadow
        receiveShadow
      />

      {/* Flush Interlocking End-Grain Dovetail Fingers (Front Corners) */}
      {frontPins.map((y, idx) => (
        <React.Fragment key={`fp-${idx}`}>
          {/* Front face end-grain pins */}
          <mesh position={[-1.136, y, 1.124]} material={endGrainMat} castShadow>
            <boxGeometry args={[0.094, 0.068, 0.008]} />
          </mesh>
          <mesh position={[1.136, y, 1.124]} material={endGrainMat} castShadow>
            <boxGeometry args={[0.094, 0.068, 0.008]} />
          </mesh>
          {/* Side face alternating end-grain tails */}
          <mesh position={[-1.190, y + 0.068, 1.076]} material={endGrainMat} castShadow>
            <boxGeometry args={[0.008, 0.068, 0.094]} />
          </mesh>
          <mesh position={[1.190, y + 0.068, 1.076]} material={endGrainMat} castShadow>
            <boxGeometry args={[0.008, 0.068, 0.094]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Interlocking End-Grain Dovetail Fingers (Tall Back Corners) */}
      {backPins.map((y, idx) => (
        <React.Fragment key={`bp-${idx}`}>
          <mesh position={[-1.190, y, -1.076]} material={endGrainMat}>
            <boxGeometry args={[0.008, 0.074, 0.094]} />
          </mesh>
          <mesh position={[1.190, y, -1.076]} material={endGrainMat}>
            <boxGeometry args={[0.008, 0.074, 0.094]} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
};
