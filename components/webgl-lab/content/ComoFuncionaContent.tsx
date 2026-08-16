import { useRef } from "react";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useTimeline, sectionFocus } from "../timeline";

const STEPS = [
  {
    n: "01",
    title: "Avaliação inicial",
    desc: "Diagnóstico biomecânico e histórico de treino.",
  },
  {
    n: "02",
    title: "Periodização personalizada",
    desc: "Blocos de treino desenhados pro seu pico de forma.",
  },
  {
    n: "03",
    title: "Acompanhamento semanal",
    desc: "Ajustes de carga e volume a distância, toda semana.",
  },
  {
    n: "04",
    title: "Análise técnica por vídeo",
    desc: "Correção de execução focada em performance e segurança.",
  },
];

const STEP_POSITIONS: [number, number][] = [
  [-1.7, -0.15],
  [1.7, -0.15],
  [-1.7, -0.95],
  [1.7, -0.95],
];

// Cada step tem seu proprio "keyframe" de foco, levemente deslocado do
// keyframe da secao — isso e o que faz os 4 cards entrarem em cascata (um
// depois do outro, na ordem do metodo) em vez de todos surgirem juntos no
// mesmo instante de scroll.
const STEP_STAGGER = 0.16;

function StepCard({
  n,
  title,
  desc,
  x,
  y,
  focusIndex,
}: {
  n: string;
  title: string;
  desc: string;
  x: number;
  y: number;
  focusIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const timelineRef = useTimeline();

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const raw = sectionFocus(timelineRef.current.segment, focusIndex, 0.5);
    const focus = THREE.MathUtils.smoothstep(raw, 0, 1);
    const sideOffset = x < 0 ? -0.5 : 0.5;
    group.position.set(x + (1 - focus) * sideOffset, y, 0);
    group.scale.setScalar(THREE.MathUtils.lerp(0.6, 1, focus));
  });

  return (
    <group ref={groupRef} position={[x, y, 0]}>
      <Text
        position={[0, 0.28, 0]}
        fontSize={0.22}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        {n}
      </Text>
      <Text
        position={[0, 0.02, 0]}
        fontSize={0.1}
        maxWidth={1.5}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
      >
        {title}
      </Text>
      <Text
        position={[0, -0.2, 0]}
        fontSize={0.06}
        lineHeight={1.3}
        maxWidth={1.4}
        textAlign="center"
        color="#8b8579"
        anchorX="center"
        anchorY="middle"
      >
        {desc}
      </Text>
    </group>
  );
}

export default function ComoFuncionaContent({ sectionIndex }: { sectionIndex: number }) {
  return (
    <>
      <Text
        position={[0, 1.5, 0]}
        fontSize={0.09}
        letterSpacing={0.25}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        COMO FUNCIONA
      </Text>
      <Text
        position={[0, 1.05, 0]}
        fontSize={0.32}
        maxWidth={5}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        DO DIAGNÓSTICO AO PÓDIO
      </Text>
      {STEPS.map((step, i) => (
        <StepCard
          key={step.n}
          n={step.n}
          title={step.title}
          desc={step.desc}
          x={STEP_POSITIONS[i][0]}
          y={STEP_POSITIONS[i][1]}
          focusIndex={sectionIndex + (i - 1.5) * STEP_STAGGER}
        />
      ))}
    </>
  );
}
