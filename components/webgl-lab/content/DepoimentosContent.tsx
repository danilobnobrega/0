import { useRef } from "react";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useTimeline, sectionFocus } from "../timeline";

const TESTIMONIALS = [
  {
    quote:
      "Bati meu recorde pessoal no total depois de 6 meses de acompanhamento.",
    role: "Powerlifter, -83kg",
  },
  {
    quote:
      "Os ajustes semanais evitaram uma lesão que já tinha me tirado de duas temporadas.",
    role: "Levantamento olímpico",
  },
  {
    quote: "A análise de vídeo corrigiu um erro técnico que eu carregava há anos.",
    role: "Powerlifter, -93kg",
  },
];

// Cada card fica num z levemente diferente — profundidade de verdade, nao
// so lado a lado no mesmo plano, ja preparando o terreno pro parallax por
// scroll+mouse que entra na fase de polimento.
const CARD_POSITIONS: [number, number, number][] = [
  [-2.1, -0.5, 0.3],
  [0, -0.5, -0.4],
  [2.1, -0.5, 0.3],
];

const CARD_STAGGER = 0.18;

function TestimonialCard({
  quote,
  role,
  x,
  y,
  z,
  focusIndex,
}: {
  quote: string;
  role: string;
  x: number;
  y: number;
  z: number;
  focusIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const timelineRef = useTimeline();

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const raw = sectionFocus(timelineRef.current.segment, focusIndex, 0.55);
    const focus = THREE.MathUtils.smoothstep(raw, 0, 1);
    group.position.set(x, y - (1 - focus) * 0.3, z);
    group.scale.setScalar(THREE.MathUtils.lerp(0.75, 1, focus));
  });

  return (
    <group ref={groupRef} position={[x, y, z]}>
      <Text
        fontSize={0.058}
        lineHeight={1.35}
        maxWidth={1.7}
        textAlign="center"
        color="#e4ded1"
        anchorX="center"
        anchorY="middle"
      >
        &ldquo;{quote}&rdquo;
      </Text>
      <Text
        position={[0, -0.45, 0]}
        fontSize={0.05}
        letterSpacing={0.1}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        {role.toUpperCase()}
      </Text>
    </group>
  );
}

export default function DepoimentosContent({ sectionIndex }: { sectionIndex: number }) {
  return (
    <>
      <Text
        position={[0, 1.6, 0]}
        fontSize={0.09}
        letterSpacing={0.25}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        PROVA SOCIAL
      </Text>
      <Text
        position={[0, 1.15, 0]}
        fontSize={0.32}
        maxWidth={5}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        RESULTADO DE QUEM COMPETE
      </Text>
      {TESTIMONIALS.map((t, i) => (
        <TestimonialCard
          key={t.role}
          quote={t.quote}
          role={t.role}
          x={CARD_POSITIONS[i][0]}
          y={CARD_POSITIONS[i][1]}
          z={CARD_POSITIONS[i][2]}
          focusIndex={sectionIndex + (i - 1) * CARD_STAGGER}
        />
      ))}
    </>
  );
}
