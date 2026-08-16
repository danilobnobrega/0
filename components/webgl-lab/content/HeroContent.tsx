import { Text } from "@react-three/drei";

// sectionIndex existe pra manter a mesma assinatura das outras seções
// (algumas usam pra escalonar itens internos, esta não precisa).
export default function HeroContent(_props: { sectionIndex: number }) {
  return (
    <>
      <Text
        position={[0, 1.25, 0]}
        fontSize={0.09}
        letterSpacing={0.25}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        CONSULTORIA ONLINE — ALTO RENDIMENTO
      </Text>
      <Text
        position={[0, 0.35, 0]}
        fontSize={0.48}
        lineHeight={1.05}
        maxWidth={5.2}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        TREINE COMO QUEM{"\n"}JÁ CHEGOU NO TOPO.
      </Text>
      <Text
        position={[0, -0.85, 0]}
        fontSize={0.085}
        lineHeight={1.4}
        maxWidth={3.8}
        textAlign="center"
        color="#bdb6a8"
        anchorX="center"
        anchorY="middle"
      >
        Preparação física online para atletas competitivos, guiada por um
        campeão mundial de powerlifting.
      </Text>
    </>
  );
}
