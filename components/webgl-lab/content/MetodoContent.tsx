import { Text } from "@react-three/drei";

export default function MetodoContent(_props: { sectionIndex: number }) {
  return (
    <>
      <Text
        position={[0, 1.1, 0]}
        fontSize={0.09}
        letterSpacing={0.25}
        color="#c98a4b"
        anchorX="center"
        anchorY="middle"
      >
        O MÉTODO
      </Text>
      <Text
        position={[0, 0.4, 0]}
        fontSize={0.4}
        lineHeight={1.05}
        maxWidth={5.4}
        textAlign="center"
        color="#f2ede2"
        anchorX="center"
        anchorY="middle"
        font="/fonts/big-shoulders-800.woff"
      >
        RAIZ É SOBRE{"\n"}FUNDAMENTO, NÃO ATALHO.
      </Text>
      <Text
        position={[0, -0.65, 0]}
        fontSize={0.08}
        lineHeight={1.4}
        maxWidth={4.2}
        textAlign="center"
        color="#bdb6a8"
        anchorX="center"
        anchorY="middle"
      >
        Nasceu da experiência de Vinicius Gonçalves, campeão mundial de
        powerlifting — construído sobre peso livre, biomecânica individual e
        periodização real, nunca um template pronto.
      </Text>
    </>
  );
}
