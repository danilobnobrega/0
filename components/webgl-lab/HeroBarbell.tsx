"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  usePlateGeometry,
  usePlateMaterials,
  usePlatePhotoTexture,
  useBarTexture,
} from "../three/plate";
import { useTimeline, sectionRangeProgress } from "./timeline";

// Mesma peça do widget de canto (ScrollBarbell), mas vivendo dentro da
// cena WebGL persistente como o objeto hero central de "Como Funciona" —
// carrega uma anilha por step do método, em vez de ficar presa a um
// canto pequeno da tela. Progresso vem da timeline de scroll (não mais
// de offsetTop de seções DOM), então plateCount aqui é fixo em 4 (os
// quatro passos do método), não dinâmico por seções.
const PLATE_COUNT = 4;
const PLATE_RADIUS = 0.38;
const PLATE_DEPTH = 0.16;
const HANDLE_HALF_LENGTH = 0.55;
const SLEEVE_RADIUS = 0.085;
// Janela (em unidades de segmento) em que os quatro passos carregam —
// mais larga que 1 pra dar folga de scroll confortável antes/depois do
// keyframe de câmera da seção, sem que a barra pareça carregar "de
// repente" bem no meio da transição de entrada.
const LOAD_WINDOW = 1.6;

function BarbellShaft({ plateCount }: { plateCount: number }) {
  const chromeMap = useBarTexture("/textures/bar-chrome.png", 4, 1);
  const knurlMap = useBarTexture("/textures/bar-knurl.png", 4, 2);

  const sleeveLength = plateCount * PLATE_DEPTH + 0.1;
  const sleeveCenter = HANDLE_HALF_LENGTH + sleeveLength / 2 - 0.05;

  const sleeveMaterials = useMemo(
    () => [
      new THREE.MeshStandardMaterial({
        map: chromeMap,
        color: chromeMap ? "#ffffff" : "#c7c7c2",
        metalness: 0.9,
        roughness: 0.15,
      }),
      new THREE.MeshStandardMaterial({ color: "#d8d8d4", metalness: 0.9, roughness: 0.15 }),
      new THREE.MeshStandardMaterial({ color: "#d8d8d4", metalness: 0.9, roughness: 0.15 }),
    ],
    [chromeMap],
  );

  return (
    <>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, HANDLE_HALF_LENGTH * 2, 24]} />
        <meshStandardMaterial
          map={knurlMap}
          color={knurlMap ? "#ffffff" : "#2a2620"}
          metalness={0.6}
          roughness={0.55}
        />
      </mesh>
      {[-sleeveCenter, sleeveCenter].map((x) => (
        <mesh
          key={x}
          position={[x, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
          material={sleeveMaterials}
        >
          <cylinderGeometry args={[SLEEVE_RADIUS, SLEEVE_RADIUS, sleeveLength, 24]} />
        </mesh>
      ))}
    </>
  );
}

function Collar({ targetX, visible }: { targetX: number; visible: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const x = useRef(targetX);
  const scale = useRef(0.001);

  useFrame((_, delta) => {
    if (!ref.current) return;
    x.current = THREE.MathUtils.damp(x.current, targetX, 20, delta);
    ref.current.position.x = x.current;
    const targetScale = visible ? 1 : 0.001;
    scale.current = THREE.MathUtils.damp(scale.current, targetScale, 20, delta);
    ref.current.scale.setScalar(scale.current);
  });

  return (
    <group ref={ref}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.15, 0.06, 24]} />
        <meshStandardMaterial color="#1c1a16" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

function Plate({
  x,
  loaded,
  geometry,
  materials,
}: {
  x: number;
  loaded: boolean;
  geometry: THREE.BufferGeometry;
  materials: THREE.Material[];
}) {
  const ref = useRef<THREE.Mesh>(null);
  const scale = useRef(0.001);

  useFrame((_, delta) => {
    if (!ref.current) return;
    const target = loaded ? 1 : 0.001;
    scale.current = THREE.MathUtils.damp(scale.current, target, 20, delta);
    ref.current.scale.setScalar(scale.current);
  });

  return (
    <mesh
      ref={ref}
      position={[x, 0, 0]}
      geometry={geometry}
      material={materials}
      rotation={[0, Math.PI / 2, 0]}
    />
  );
}

export default function HeroBarbell({
  sectionIndex,
  worldY,
}: {
  sectionIndex: number;
  worldY: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const timelineRef = useTimeline();
  const geometry = usePlateGeometry(PLATE_RADIUS, PLATE_RADIUS * 0.36, PLATE_DEPTH);
  const faceTexture = usePlatePhotoTexture("/textures/plate-5kg.png");
  const materials = usePlateMaterials(faceTexture);
  const [loadedSlots, setLoadedSlots] = useState(0);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const progress = sectionRangeProgress(timelineRef.current.segment, sectionIndex, LOAD_WINDOW);
    const slots = Math.min(PLATE_COUNT, Math.floor(progress * PLATE_COUNT + 0.0001));
    if (slots !== loadedSlots) setLoadedSlots(slots);

    const targetRotation = 0.3 + progress * 0.7;
    groupRef.current.rotation.y = THREE.MathUtils.damp(
      groupRef.current.rotation.y,
      targetRotation,
      3,
      delta,
    );
  });

  if (!faceTexture) return null;

  const collarX = HANDLE_HALF_LENGTH + loadedSlots * PLATE_DEPTH + 0.03;

  return (
    <group position={[0, worldY, -1.9]} scale={2.15}>
      <group ref={groupRef} rotation={[0.08, 0.3, 0]}>
        <BarbellShaft plateCount={PLATE_COUNT} />
        {Array.from({ length: PLATE_COUNT }, (_, i) => {
          const dist = HANDLE_HALF_LENGTH + PLATE_DEPTH / 2 + i * PLATE_DEPTH;
          const loaded = i < loadedSlots;
          return (
            <group key={i}>
              <Plate x={-dist} loaded={loaded} geometry={geometry} materials={materials} />
              <Plate x={dist} loaded={loaded} geometry={geometry} materials={materials} />
            </group>
          );
        })}
        <Collar targetX={-collarX} visible={loadedSlots > 0} />
        <Collar targetX={collarX} visible={loadedSlots > 0} />
      </group>
    </group>
  );
}
