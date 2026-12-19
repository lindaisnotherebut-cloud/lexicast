import React, { useMemo } from 'react';
import * as THREE from 'three';
import { WalnutPBRSet } from '../textures/pbrMaterials';

interface WalnutCrateProps {
  pbr: WalnutPBRSet;
}

/**
 * 3D Dovetail-Joint Oiled American Walnut Record Flip-Bin Crate.
 * Crafted with sloped side walls, real alternating end-grain dovetail corner pins,
 * recessed dark wool-felt interior floor, and beveled top rim.
 */
export const WalnutCrate: React.FC<WalnutCrateProps> = ({ pbr }) => {
  // Sloped side-wall extruded profile matching the classic record-store flip-bin silhouette
  const sideWallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    // Local X: Z-depth from back (-1.45) to front (+1.45)
    // Local Y: height from bottom (0) to sloped top (back 1.48 -> front 0.84)
    shape.moveTo(-1.45, 0);
    shape.lineTo(1.45, 0);
    shape.lineTo(1.45, 0.84);
    shape.lineTo(-1.45, 1.46);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    // Rotate so shape's X aligns with world Z, and extrusion thickness aligns with world X
    geo.rotateY(Math.PI / 2);
    return geo;
  }, []);

  const longMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: pbr.longGrainMap,
        bumpMap: pbr.bumpMap,
        bumpScale: 0.008,
        roughnessMap: pbr.roughnessMap,
        roughness: 0.52,
        metalness: 0.02,
        clearcoat: 0.24,
        clearcoatRoughness: 0.36,
      }),
    [pbr]
  );

  const endGrainMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: pbr.endGrainMap,
        bumpMap: pbr.bumpMap,
        bumpScale: 0.012,
        roughness: 0.62,
        metalness: 0.02,
        clearcoat: 0.16,
      }),
    [pbr]
  );

  // Dovetail corner pins along front-left, front-right, back-left, back-right seams
  const frontPins = [0.1, 0.26, 0.42, 0.58, 0.74];
  const backPins = [0.12, 0.32, 0.52, 0.72, 0.92, 1.12, 1.32];

  return (
    <group position={[0, -0.78, 0]}>
      {/* Base solid floor */}
      <mesh position={[0, 0.055, 0]} receiveShadow castShadow material={longMat}>
        <boxGeometry args={[2.56, 0.11, 2.9]} />
      </mesh>

      {/* Recessed dark acoustic felt pad inside the crate */}
      <mesh position={[0, 0.114, 0]} receiveShadow>
        <boxGeometry args={[2.32, 0.012, 2.66]} />
        <meshStandardMaterial color="#1B1917" roughness={0.95} />
      </mesh>

      {/* Front low walnut wall */}
      <mesh position={[0, 0.42, 1.395]} castShadow receiveShadow material={longMat}>
        <boxGeometry args={[2.56, 0.84, 0.11]} />
      </mesh>

      {/* Back tall walnut wall */}
      <mesh position={[0, 0.73, -1.395]} castShadow receiveShadow material={longMat}>
        <boxGeometry args={[2.56, 1.46, 0.11]} />
      </mesh>

      {/* Left & Right sloped walnut side walls */}
      <mesh
        geometry={sideWallGeo}
        material={longMat}
        position={[-1.28, 0, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={sideWallGeo}
        material={longMat}
        position={[1.17, 0, 0]}
        castShadow
        receiveShadow
      />

      {/* Interlocking End-Grain Dovetail Joint Pins (Front Corners) */}
      {frontPins.map((y, idx) => (
        <React.Fragment key={`fp-${idx}`}>
          <mesh position={[-1.23, y, 1.452]} material={endGrainMat}>
            <boxGeometry args={[0.105, 0.078, 0.012]} />
          </mesh>
          <mesh position={[1.23, y, 1.452]} material={endGrainMat}>
            <boxGeometry args={[0.105, 0.078, 0.012]} />
          </mesh>
          <mesh position={[-1.288, y + 0.078, 1.395]} material={endGrainMat}>
            <boxGeometry args={[0.012, 0.078, 0.105]} />
          </mesh>
          <mesh position={[1.288, y + 0.078, 1.395]} material={endGrainMat}>
            <boxGeometry args={[0.012, 0.078, 0.105]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Interlocking End-Grain Dovetail Joint Pins (Back Corners) */}
      {backPins.map((y, idx) => (
        <React.Fragment key={`bp-${idx}`}>
          <mesh position={[-1.288, y, -1.395]} material={endGrainMat}>
            <boxGeometry args={[0.012, 0.088, 0.105]} />
          </mesh>
          <mesh position={[1.288, y, -1.395]} material={endGrainMat}>
            <boxGeometry args={[0.012, 0.088, 0.105]} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
};
