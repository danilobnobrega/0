"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ScrollControls, useScroll } from "@react-three/drei";
import {
  EffectComposer,
  Vignette,
  Noise,
  Bloom,
  ChromaticAberration,
  wrapEffect,
} from "@react-three/postprocessing";
import { BlendFunction, Effect, type ChromaticAberrationEffect } from "postprocessing";
import * as THREE from "three";
import PlateParticles from "./PlateParticles";
import HeroBarbell from "./HeroBarbell";
import { SECTIONS, SECTION_COUNT } from "./sections";
import {
  TimelineContext,
  sectionFocus,
  useTimeline,
  type TimelineState,
} from "./timeline";
import HeroContent from "./content/HeroContent";
import MetodoContent from "./content/MetodoContent";
import ComoFuncionaContent from "./content/ComoFuncionaContent";
import DepoimentosContent from "./content/DepoimentosContent";
import PlanosContent from "./content/PlanosContent";
import CtaContent from "./content/CtaContent";

// Ordem 1:1 com SECTIONS — cada entrada e o conteudo 3D daquele beat da
// timeline. Mapear por indice (nao por id) mantem a montagem simples; se
// no futuro uma secao precisar de mais de um "keyframe" de camera, isso
// muda pra um mapa id->componente.
const SECTION_CONTENT = [
  HeroContent,
  MetodoContent,
  ComoFuncionaContent,
  DepoimentosContent,
  PlanosContent,
  CtaContent,
];

// Efeito de distorção customizado: em vez de reamostrar a cena com um
// deslocamento fixo, a função "mainUv" (nome reconhecido pelo pipeline da
// lib postprocessing) empurra a coordenada de UV usada para amostrar a
// cena, na direção radial a partir do mouse — isso "arrasta" visualmente
// o que está por baixo, como se o cursor pressionasse a tela.
const distortionFragmentShader = /* glsl */ `
  uniform vec2 uMouse;
  uniform float uStrength;
  uniform float uTime;
  uniform float uAspect;
  uniform float uZoneTop;
  uniform float uZoneBottom;
  uniform float uZoneFade;

  void mainUv(inout vec2 uv) {
    // Máscara por posição real de tela: nenhum pixel fora da faixa
    // vertical [uZoneBottom, uZoneTop] pode ser distorcido, mesmo que a
    // queda de raio do cursor geometricamente alcance até ali — garante
    // que o parágrafo de leitura nunca é afetado, não importa a distância.
    float zoneMask = smoothstep(uZoneBottom - uZoneFade, uZoneBottom + uZoneFade, uv.y)
      * (1.0 - smoothstep(uZoneTop - uZoneFade, uZoneTop + uZoneFade, uv.y));

    vec2 aspectUv = vec2((uv.x - uMouse.x) * uAspect, uv.y - uMouse.y);
    float dist = length(aspectUv);
    float falloff = smoothstep(0.42, 0.0, dist);
    vec2 dir = normalize(aspectUv + 1e-5);
    float ripple = sin(dist * 28.0 - uTime * 3.0) * 0.5 + 0.5;
    uv += dir * falloff * zoneMask * uStrength * ripple;
  }
`;

class CursorDistortionEffect extends Effect {
  constructor({ strength = 0.05 }: { strength?: number } = {}) {
    super("CursorDistortionEffect", distortionFragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uMouse", new THREE.Uniform(new THREE.Vector2(0.5, 0.5))],
        ["uStrength", new THREE.Uniform(strength)],
        ["uTime", new THREE.Uniform(0)],
        ["uAspect", new THREE.Uniform(1)],
        ["uZoneTop", new THREE.Uniform(1)],
        ["uZoneBottom", new THREE.Uniform(0)],
        ["uZoneFade", new THREE.Uniform(0.05)],
      ]),
    });
  }

  update(_renderer: THREE.WebGLRenderer, _inputBuffer: unknown, deltaTime: number) {
    const time = this.uniforms.get("uTime")!;
    time.value += deltaTime;
  }
}

const CursorDistortion = wrapEffect(CursorDistortionEffect);

// Regra combinada: a distorção só existe sobre elementos curtos e
// decorativos (eyebrow + título) — nunca sobre o parágrafo de leitura.
// A faixa vertical real ocupada por esses dois textos é projetada pra
// espaço de tela a cada quadro e mandada pro shader via uZoneTop/
// uZoneBottom — é o shader (não a posição do mouse) que decide se um
// pixel pode ser distorcido, então nem a queda de raio do efeito
// consegue vazar geometricamente pro parágrafo.
const HOT_ZONE_TOP_WORLD_Y = 1.35;
const HOT_ZONE_BOTTOM_WORLD_Y = -0.15;

// Rastreia o mouse em coordenadas normalizadas de tela (0 a 1, origem no
// topo-esquerdo) e escreve direto no uniform do efeito via ref — sem
// useState, pra não causar re-render do componente React a cada movimento.
function MouseDrivenDistortion() {
  const effectRef = useRef<CursorDistortionEffect>(null);
  const { size, camera } = useThree();

  useEffect(() => {
    function handleMove(e: PointerEvent) {
      if (!effectRef.current) return;
      const x = e.clientX / window.innerWidth;
      const y = 1 - e.clientY / window.innerHeight;
      const mouseUniform = effectRef.current.uniforms.get("uMouse")!;
      (mouseUniform.value as THREE.Vector2).set(x, y);
    }
    window.addEventListener("pointermove", handleMove);
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  useFrame(() => {
    const effect = effectRef.current;
    if (!effect) return;
    const aspectUniform = effect.uniforms.get("uAspect")!;
    aspectUniform.value = size.width / size.height;

    const topNdc = new THREE.Vector3(0, HOT_ZONE_TOP_WORLD_Y, camera.position.z - 7)
      .project(camera).y;
    const bottomNdc = new THREE.Vector3(0, HOT_ZONE_BOTTOM_WORLD_Y, camera.position.z - 7)
      .project(camera).y;
    // Clamp + garante top >= bottom: conforme a câmera se afasta da Hero
    // (rolando pra próxima cena), a projeção pode inverter ou sair muito
    // da faixa -1..1 — smoothstep com edge0 > edge1 é comportamento
    // indefinido no shader, então nunca deixamos isso acontecer.
    const top = THREE.MathUtils.clamp((topNdc + 1) / 2, -0.5, 1.5);
    const bottom = THREE.MathUtils.clamp((bottomNdc + 1) / 2, -0.5, 1.5);
    effect.uniforms.get("uZoneTop")!.value = Math.max(top, bottom);
    effect.uniforms.get("uZoneBottom")!.value = Math.min(top, bottom);
  });

  return <CursorDistortion ref={effectRef} strength={0.045} />;
}

// Efeito de "puxão" de scroll: diferente da distorção do cursor (radial,
// só sobre a hero), este estica a tela inteira pra fora do centro,
// proporcional à velocidade do scroll — é o que dá a sensação de a cena
// anterior sendo "arrastada" pra fora conforme a próxima entra, em vez de
// um corte seco entre seções.
const scrollPullFragmentShader = /* glsl */ `
  uniform float uVelocity;

  void mainUv(inout vec2 uv) {
    uv.y += uVelocity * (uv.y - 0.5);
  }
`;

class ScrollPullEffect extends Effect {
  constructor() {
    super("ScrollPullEffect", scrollPullFragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([["uVelocity", new THREE.Uniform(0)]]),
    });
  }
}

const ScrollPull = wrapEffect(ScrollPullEffect);

// Le a velocidade calculada em ScrollDrivenCamera e alimenta dois efeitos
// ao mesmo tempo: o puxão radial acima e a aberração cromática da lib
// (separação de canais RGB), ambos crescendo com scroll rápido e
// relaxando a zero em repouso — nenhum dos dois é uma distorção
// permanente, só aparece durante o movimento.
function ScrollVelocityFX({ timelineRef }: { timelineRef: RefObject<TimelineState> }) {
  const pullRef = useRef<ScrollPullEffect>(null);
  const chromaRef = useRef<ChromaticAberrationEffect>(null);

  useFrame(() => {
    const velocity = timelineRef.current.velocity;
    if (pullRef.current) {
      const pull = THREE.MathUtils.clamp(velocity * 0.55, -0.35, 0.35);
      pullRef.current.uniforms.get("uVelocity")!.value = pull;
    }
    if (chromaRef.current) {
      // radialModulation (mais forte nas bordas, quase nula no centro) so
      // precisa ser ligado uma vez — a prop JSX pra isso tem um typing
      // quebrado no pacote instalado, setar direto na instancia funciona.
      chromaRef.current.radialModulation = true;
      chromaRef.current.modulationOffset = 0.3;
      const mag = THREE.MathUtils.clamp(Math.abs(velocity) * 0.012, 0, 0.01);
      chromaRef.current.offset.set(mag, mag * 0.6);
    }
  });

  return (
    <>
      <ScrollPull ref={pullRef} />
      <ChromaticAberration ref={chromaRef} />
    </>
  );
}

// Percorre a curva de câmera definida por SECTIONS conforme o progresso de
// scroll virtual (0 a 1, fornecido pelo ScrollControls). Cada seção tem seu
// próprio keyframe de posição/lookAt/fov; a posição é amostrada de uma
// CatmullRomCurve3 (não um lerp reto entre pontos), então quando seções
// futuras tiverem enquadramentos fora do eixo Y puro, a câmera já percorre
// uma trajetória suave em vez de virar direção bruscamente no keyframe.
// O progresso também é escrito em timelineRef a cada frame, pra qualquer
// outra seção da cena saber "o quanto estou em foco agora" sem precisar
// escutar o scroll de novo.
function ScrollDrivenCamera({
  timelineRef,
  focusPoint,
}: {
  timelineRef: RefObject<TimelineState>;
  focusPoint: THREE.Vector3;
}) {
  const scroll = useScroll();
  const { camera } = useThree();
  const perspectiveCamera = camera as THREE.PerspectiveCamera;
  const prevGlobal = useRef(0);

  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        SECTIONS.map((section) => section.camera.position),
        false,
        "catmullrom",
        0.5,
      ),
    [],
  );

  useFrame((_, delta) => {
    const global = scroll.offset;
    const segment = global * (SECTION_COUNT - 1);
    const index = THREE.MathUtils.clamp(Math.floor(segment), 0, SECTION_COUNT - 2);
    const localT = segment - index;

    timelineRef.current.global = global;
    timelineRef.current.segment = segment;

    // Derivada crua de global (unidades/segundo), suavizada por damp —
    // sem o damp, um unico frame com delta pequeno faz a velocidade
    // saltar pra um numero absurdo e o efeito de puxao pisca.
    const rawVelocity = delta > 0 ? (global - prevGlobal.current) / delta : 0;
    prevGlobal.current = global;
    timelineRef.current.velocity = THREE.MathUtils.damp(
      timelineRef.current.velocity,
      rawVelocity,
      6,
      delta,
    );

    const u = SECTION_COUNT > 1 ? segment / (SECTION_COUNT - 1) : 0;
    camera.position.copy(curve.getPoint(THREE.MathUtils.clamp(u, 0, 1)));

    const from = SECTIONS[index].camera;
    const to = SECTIONS[index + 1].camera;
    // focusPoint fica no LabScene (nao local a este componente) porque
    // outros efeitos ja precisaram do ponto de interesse da camera no
    // passado — mutar em vez de trocar a referencia evita re-wiring.
    focusPoint.lerpVectors(from.lookAt, to.lookAt, localT);
    camera.lookAt(focusPoint);

    perspectiveCamera.fov = THREE.MathUtils.lerp(from.fov, to.fov, localT);
    perspectiveCamera.updateProjectionMatrix();
  });

  return null;
}

// Envolve o conteúdo de uma seção e anima sua entrada/saída (escala +
// leve deslocamento vertical) conforme o progresso local dela na timeline
// — em vez de simplesmente existir estática no mundo, a seção "chega" e
// "sai" de cena, o tipo de detalhe que separa scrollytelling coreografado
// de texto que só passa reto na frente da câmera.
function SectionReveal({ index, children }: { index: number; children: ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const timelineRef = useTimeline();
  const baseY = SECTIONS[index].camera.lookAt.y;

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;
    const rawFocus = sectionFocus(timelineRef.current.segment, index);
    const focus = THREE.MathUtils.smoothstep(rawFocus, 0, 1);
    group.scale.setScalar(THREE.MathUtils.lerp(0.85, 1, focus));
    group.position.y = baseY + (1 - focus) * 0.4;
  });

  return <group ref={groupRef}>{children}</group>;
}

function LabScene() {
  const timelineRef = useRef<TimelineState>({ global: 0, segment: 0, velocity: 0 });
  const focusPoint = useMemo(() => new THREE.Vector3(), []);
  const comoFuncionaY = SECTIONS[2].camera.lookAt.y;

  return (
    <TimelineContext.Provider value={timelineRef}>
      <ScrollDrivenCamera timelineRef={timelineRef} focusPoint={focusPoint} />

      {/* Tres camadas de profundidade real: cada uma segue a altura da
          camera numa fracao diferente (depthMultiplier), entao a de fundo
          "atrasa" e parece mais longe, a da frente "adianta" — nao e so
          decoracao no mesmo plano, e parallax de verdade. */}
      <PlateParticles count={55} depthMultiplier={0.5} zOffset={-6.5} scaleMultiplier={1.9} />
      <PlateParticles count={140} />
      <PlateParticles count={22} depthMultiplier={1.3} zOffset={1.6} scaleMultiplier={0.55} />

      <HeroBarbell sectionIndex={2} worldY={comoFuncionaY} />

      {SECTIONS.map((section, i) => {
        const Content = SECTION_CONTENT[i];
        return (
          <SectionReveal key={section.id} index={i}>
            <Content sectionIndex={i} />
          </SectionReveal>
        );
      })}

      <EffectComposer>
        <MouseDrivenDistortion />
        <ScrollVelocityFX timelineRef={timelineRef} />
        <Bloom
          luminanceThreshold={0.32}
          luminanceSmoothing={0.25}
          intensity={0.55}
          mipmapBlur
          radius={0.65}
        />
        <Vignette eskil={false} offset={0.25} darkness={0.9} />
        <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.12} />
      </EffectComposer>
    </TimelineContext.Provider>
  );
}

export default function CinematicHero() {
  return (
    <div className="relative h-screen w-full bg-carbon">
      <Canvas
        dpr={[1, 2]}
        gl={{ antialias: true }}
        camera={{ position: [0, 0, 7], fov: 30 }}
      >
        <color attach="background" args={["#151310"]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 3, 4]} intensity={1.2} color="#fff3e0" />
        <pointLight position={[-2, -1.5, 1]} intensity={0.6} color="#d98a52" />
        <ScrollControls pages={SECTION_COUNT} damping={0.2}>
          <LabScene />
        </ScrollControls>
      </Canvas>

      {/* Espelho invisível pra SEO/acessibilidade — mesmo conteúdo do
          texto 3D acima, lido por leitores de tela e indexado por buscadores,
          já que o texto renderizado em WebGL não existe como DOM real. */}
      <div className="sr-only">
        <span>CONSULTORIA ONLINE — ALTO RENDIMENTO</span>
        <h1>Treine como quem já chegou no topo.</h1>
        <p>
          Preparação física online para atletas competitivos, guiada por um
          campeão mundial de powerlifting.
        </p>

        <span>O MÉTODO</span>
        <h2>Raiz é sobre fundamento, não atalho.</h2>
        <p>
          Nasceu da experiência de Vinicius Gonçalves, campeão mundial de
          powerlifting — construído sobre peso livre, biomecânica individual
          e periodização real, nunca um template pronto.
        </p>

        <span>COMO FUNCIONA</span>
        <h2>Do diagnóstico ao pódio</h2>
        <ol>
          <li>Avaliação inicial — diagnóstico biomecânico e histórico de treino.</li>
          <li>
            Periodização personalizada — blocos de treino desenhados pro seu
            pico de forma.
          </li>
          <li>
            Acompanhamento semanal — ajustes de carga e volume a distância,
            toda semana.
          </li>
          <li>
            Análise técnica por vídeo — correção de execução focada em
            performance e segurança.
          </li>
        </ol>

        <span>PROVA SOCIAL</span>
        <h2>Resultado de quem compete</h2>
        <ul>
          <li>
            &ldquo;Bati meu recorde pessoal no total depois de 6 meses de
            acompanhamento.&rdquo; — Powerlifter, -83kg
          </li>
          <li>
            &ldquo;Os ajustes semanais evitaram uma lesão que já tinha me
            tirado de duas temporadas.&rdquo; — Levantamento olímpico
          </li>
          <li>
            &ldquo;A análise de vídeo corrigiu um erro técnico que eu
            carregava há anos.&rdquo; — Powerlifter, -93kg
          </li>
        </ul>

        <span>PLANOS</span>
        <h2>Vagas limitadas por ciclo</h2>
        <p>Consultoria Individual — periodização e acompanhamento semanal completo.</p>
        <p>
          Consultoria + Vídeo — tudo do plano individual, com correção
          técnica por vídeo.
        </p>

        <span>MÉTODO RAIZ — VINICIUS GONÇALVES</span>
        <h2>Seu próximo recorde começa aqui.</h2>
        <p>Aplicar para a consultoria</p>
      </div>
    </div>
  );
}
