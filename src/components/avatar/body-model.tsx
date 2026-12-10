"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { computeBoneScales, type AvatarMeasurements } from "./body-geometry";

const MODEL_URL = "/models/avatar-base.glb";
const BODY_COLOR = "#d9d3c7";
const JOINT_COLOR = "#c7bfb0";

export function BodyModel({ measurements }: { measurements: AvatarMeasurements }) {
  const { scene } = useGLTF(MODEL_URL);
  const groupRef = useRef<THREE.Group>(null);

  // Each instance needs its OWN skeleton (plain Object3D.clone() shares bone
  // references across instances, which would make every rendered avatar
  // scale together) — SkeletonUtils.clone() properly duplicates the rig.
  const cloned = useMemo(() => cloneSkeleton(scene) as THREE.Group, [scene]);

  const bonesByName = useMemo(() => {
    const map = new Map<string, THREE.Bone>();
    cloned.traverse((obj) => {
      if ((obj as THREE.Bone).isBone) map.set(obj.name, obj as THREE.Bone);
    });
    return map;
  }, [cloned]);

  useEffect(() => {
    cloned.traverse((obj) => {
      const mesh = obj as THREE.SkinnedMesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const color = mesh.name.toLowerCase().includes("joint") ? JOINT_COLOR : BODY_COLOR;
        mesh.material = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      }
    });
  }, [cloned]);

  useEffect(() => {
    const scales = computeBoneScales(measurements);
    for (const [name, scale] of Object.entries(scales)) {
      const bone = bonesByName.get(name);
      if (bone) bone.scale.set(scale.x, scale.y, scale.z);
    }
  }, [measurements, bonesByName]);

  return <primitive ref={groupRef} object={cloned} />;
}

useGLTF.preload(MODEL_URL);
