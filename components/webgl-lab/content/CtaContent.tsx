import { Text } from "@react-three/drei";

export default function CtaContent(_props: { sectionIndex: number }) {
  return (
    <>
      <Text
        position={[0, 0.75, 0]}
        fontSize={0.08}
        letterSpacing={0.2}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        MÉTODO RAIZ — VINICIUS GONÇALVES
      </Text>
      <Text
        position={[0, 0.05, 0]}
        fontSize={0.4}
        lineHeight={1.05}
        maxWidth={5.4}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        SEU PRÓXIMO RECORDE{"\n"}COMEÇA AQUI.
      </Text>
      <Text
        position={[0, -0.85, 0]}
        fontSize={0.09}
        letterSpacing={0.1}
        color="#e0a262"
        anchorX="center"
        anchorY="middle"
      >
        APLICAR PARA A CONSULTORIA →
      </Text>
    </>
  );
}
