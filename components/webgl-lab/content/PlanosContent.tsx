import { useRef } from "react";
import { Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useTimeline, sectionFocus } from "../timeline";

const PLANS = [
  {
    title: "Consultoria Individual",
    desc: "Periodização e acompanhamento semanal completo.",
    price: "A partir de R$ 000/mês",
  },
  {
    title: "Consultoria + Vídeo",
    desc: "Tudo do plano individual, com correção técnica por vídeo.",
    price: "A partir de R$ 000/mês",
  },
];

const PLAN_X = [-1.4, 1.4];
const PLAN_STAGGER = 0.2;

function PlanCard({
  title,
  desc,
  price,
  x,
  focusIndex,
}: {
  title: string;
  desc: string;
  price: string;
  x: number;
  focusIndex: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const timelineRef = useTimeline();

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const raw = sectionFocus(timelineRef.current.segment, focusIndex, 0.5);
    const focus = THREE.MathUtils.smoothstep(raw, 0, 1);
    const sideOffset = x < 0 ? -0.45 : 0.45;
    group.position.set(x + (1 - focus) * sideOffset, -0.55, 0);
    group.scale.setScalar(THREE.MathUtils.lerp(0.7, 1, focus));
  });

  return (
    <group ref={groupRef} position={[x, -0.55, 0]}>
      <Text
        fontSize={0.1}
        maxWidth={1.7}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
      >
        {title.toUpperCase()}
      </Text>
      <Text
        position={[0, -0.25, 0]}
        fontSize={0.055}
        lineHeight={1.3}
        maxWidth={1.6}
        textAlign="center"
        color="#8b8579"
        anchorX="center"
        anchorY="middle"
      >
        {desc}
      </Text>
      <Text
        position={[0, -0.55, 0]}
        fontSize={0.09}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        {price}
      </Text>
    </group>
  );
}

export default function PlanosContent({ sectionIndex }: { sectionIndex: number }) {
  return (
    <>
      <Text
        position={[0, 1.3, 0]}
        fontSize={0.09}
        letterSpacing={0.25}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        PLANOS
      </Text>
      <Text
        position={[0, 0.85, 0]}
        fontSize={0.32}
        maxWidth={5}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        VAGAS LIMITADAS POR CICLO
      </Text>
      {PLANS.map((plan, i) => (
        <PlanCard
          key={plan.title}
          title={plan.title}
          desc={plan.desc}
          price={plan.price}
          x={PLAN_X[i]}
          focusIndex={sectionIndex + (i - 0.5) * PLAN_STAGGER}
        />
      ))}
    </>
  );
}
