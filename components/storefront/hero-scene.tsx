"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { useMotionValue, type MotionValue } from "motion/react";
import { mokaState } from "./hero3d/pour";
import { cameraAt } from "./hero3d/shots";
import { lerp, smoothstep } from "./hero3d/math";
import { Stove } from "./hero3d/stove";
import {
  DESKTOP_QUALITY,
  MOBILE_QUALITY,
  QualityContext,
} from "./hero3d/quality";
import { BeansStation } from "./hero3d/beans";
import { CupStation } from "./hero3d/cup";
import { GrinderStation, GroundsFlow } from "./hero3d/grinder";
import { MokaStation } from "./hero3d/moka";
import { preloadModels } from "./hero3d/assets";
import { HeroLoader } from "./hero3d/loader";

/* ═══════════════════════════ CÁMARA ═══════════════════════════
   La cámara sigue el guion de hero3d/shots.ts (planos clave por scroll).   */

function CameraRig({ progress }: { progress: MotionValue<number> }) {
  const size = useThree((st) => st.size);
  const aspect = size.width / size.height;
  const portrait = aspect < 0.9;

  useFrame((state) => {
    const p = progress.get();
    const t = state.clock.elapsedTime;
    const shot = cameraAt(p);
    const cam = state.camera as THREE.PerspectiveCamera;

    // En vertical (móvil) hay poco ancho: se aleja y se abre el campo para que todo quepa.
    const fov = shot.fov + (portrait ? 5 : 0);
    // Ancho de escena que debe caber: el costal y el servido son anchos; el molino y la moka, angostos.
    const needW = lerp(3.4, 2.3, smoothstep(0.08, 0.3, p)) + smoothstep(0.6, 0.66, p) * 1.5 + smoothstep(0.7, 0.76, p) * 1.3;
    const fitDist = needW / aspect / (2 * Math.tan((fov * Math.PI) / 360));
    // En vertical, entre la molienda y el armado la cámara sigue a la moka real (que baja del molino a la hornilla).
    const follow = portrait && mokaState.centerY > -900 ? smoothstep(0.47, 0.51, p) * (1 - smoothstep(0.62, 0.68, p)) : 0;
    const focusY = lerp(shot.focusY, mokaState.centerY + 0.9, follow);
    // Durante la molienda caben a la vez la salida del molino, el chorro de café y el filtro (~4.4 u),
    // y solo se dispone de ~60 % de la altura (abajo va el texto).
    const needH = 5.0 * (smoothstep(0.4, 0.45, p) * (1 - smoothstep(0.5, 0.55, p)));
    const fitH = needH / 0.6 / (2 * Math.tan((fov * Math.PI) / 360));
    const baseDist = shot.dist * 1.35;
    const dist0 = portrait ? Math.max(baseDist, fitDist, fitH) : shot.dist;
    const dist = portrait ? lerp(dist0, Math.max(dist0, 10.5), follow) : dist0;
    // Durante la molienda se sube más el encuadre: la moka queda sobre la franja de texto y no debajo de ella.
    const grindLift = smoothstep(0.37, 0.42, p) * (1 - smoothstep(0.52, 0.58, p)) * 2.1;
    // La tolva del molino y la base de la moka no deben pisar el texto de la franja inferior (móvil).
    const hopperLift =
      0.9 * smoothstep(0.12, 0.18, p) * (1 - smoothstep(0.31, 0.37, p)) + 0.8 * smoothstep(0.14, 0.18, p) * (1 - smoothstep(0.22, 0.27, p));
    const mokaLift = 1.2 * smoothstep(0.58, 0.64, p) * (1 - smoothstep(0.74, 0.8, p));
    // El cierre lleva botón y su texto es más alto: la taza sube para no quedar encima del título.
    const cupLift = 0.9 * smoothstep(0.86, 0.95, p);
    const lift = portrait ? 1.45 * (dist / baseDist) + grindLift + hopperLift + mokaLift + cupLift : 0;
    cam.fov = fov;
    cam.updateProjectionMatrix();

    // Respiración de "cámara en mano": movimiento mínimo para dar vida.
    const sway = Math.sin(t * 0.35) * 0.012;
    const azim = shot.azim + sway;
    cam.position.set(Math.cos(azim) * dist, focusY + shot.elev + 0.25, Math.sin(azim) * dist);
    // En escritorio el texto va a la izquierda: se desplaza la escena hacia la derecha.
    // En vertical se sube la escena para dejar libre la franja inferior del texto.
    cam.lookAt(0, focusY - lerp(lift, 1.9, follow), portrait ? 0 : 0.88);
  });
  return null;
}

/**
 * Precalentamiento: three.js compila cada shader y sube cada textura la PRIMERA vez que algo se dibuja.
 * Como muchos objetos de la historia están ocultos hasta su turno (llama, café, taza, fondo de cafetería),
 * ese trabajo caía en pleno scroll y producía tirones de 70–150 ms. Aquí se hace una vez, al terminar de cargar:
 * se marcan todos visibles un instante, se compilan los programas y las texturas se suben una por una en pausas
 * cortas para no bloquear un solo cuadro.
 */
function Warmup({ onDone }: { onDone?: () => void }) {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const camera = useThree((st) => st.camera);
  const { active, progress } = useProgress();
  const started = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (active || progress < 100 || started.current) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled || started.current) return;
      started.current = true;
      const flags: [THREE.Object3D, boolean][] = [];
      const textures = new Set<THREE.Texture>();
      scene.traverse((o) => {
        flags.push([o, o.visible]);
        o.visible = true;
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => {
          Object.values(m).forEach((v) => {
            if (v && (v as THREE.Texture).isTexture) textures.add(v as THREE.Texture);
          });
        });
      });
      // Los programas se recogen de forma síncrona y se compilan en paralelo (no bloquea).
      const compiled = gl.compileAsync(scene, camera).catch(() => {});
      flags.forEach(([o, v]) => (o.visible = v));
      // Cuando los programas están listos se dibuja UN fotograma con todo visible: así la geometría de cada pieza
      // (taza, bizcochos, montículo, fondo) ya está en la GPU y no se sube a mitad del scroll.
      void compiled.then(() => {
        if (!alive.current) return;
        const saved: [THREE.Object3D, boolean][] = [];
        scene.traverse((o) => {
          saved.push([o, o.visible]);
          o.visible = true;
        });
        try {
          gl.render(scene, camera);
        } catch {}
        saved.forEach(([o, v]) => (o.visible = v));
        // El cuadro con todo visible ya pasó: a partir de aquí la escena puede mostrarse.
        onDone?.();
      });
      const queue = [...textures];
      const step = () => {
        const tex = queue.pop();
        if (!tex || !alive.current) return;
        try {
          gl.initTexture(tex);
        } catch {}
        window.setTimeout(step, 40);
      };
      step();
    }, 600);
    const again = window.setTimeout(() => {
      if (!alive.current) return;
      gl.compileAsync(scene, camera).catch(() => {});
      scene.traverse((o) => {
        const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) =>
          Object.values(m).forEach((v) => {
            if (v && (v as THREE.Texture).isTexture) {
              try {
                gl.initTexture(v as THREE.Texture);
              } catch {}
            }
          }),
        );
      });
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.clearTimeout(again);
    };
  }, [active, progress, gl, scene, camera, onDone]);

  return null;
}

/** Luces base. En la presentación final baja la luz cálida de relleno: sobre la mesa de nogal da un naranja saturado. */
function BaseLights({ progress }: { progress: MotionValue<number> }) {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  useFrame(() => {
    const k = smoothstep(0.78, 0.92, progress.get());
    if (hemi.current) hemi.current.intensity = lerp(0.55, 0.32, k);
    if (dir.current) dir.current.intensity = lerp(2.1, 1.4, k);
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={["#fff1de", "#3a2014", 0.55]} />
      <directionalLight ref={dir} position={[5, 8, 6]} intensity={2.1} color="#fff0dc" />
    </>
  );
}

/** Contraluz cálido que sigue a la cámara: separa los objetos del fondo (look de estudio). */
function RimLight({ progress }: { progress: MotionValue<number> }) {
  const light = useRef<THREE.SpotLight>(null);
  useFrame((state) => {
    const l = light.current;
    if (!l) return;
    const shot = cameraAt(progress.get());
    l.position.set(-4.5, shot.focusY + 3.2, -5.5);
    l.target.position.set(0, shot.focusY, 0);
    l.target.updateMatrixWorld();
    // al final (fondo crema) el contraluz baja para no lavar la taza
    l.intensity = 38 * (1 - smoothstep(0.82, 1, progress.get()) * 0.55);
    void state;
  });
  return <spotLight ref={light} color="#ffb070" angle={0.55} penumbra={0.9} distance={26} decay={1.6} />;
}

/**
 * Estado de carga + aviso de "lista". Vive en su propio componente para que el progreso de descarga
 * (que cambia muchas veces) no vuelva a renderizar el Canvas: la escena solo se entera una vez, al final.
 */
function LoadGate({
  ready,
  warm,
  onReady,
}: {
  ready: boolean;
  /** El precalentamiento ya dibujó su cuadro oculto con todo visible. */
  warm: boolean;
  onReady: () => void;
}) {
  const { active, progress, total } = useProgress();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (ready) return;
    if (active || (progress < 100 && total > 0)) return;
    // Con descargas, se espera a que el precalentamiento termine (compilar tarda lo que tarde la GPU):
    // así su cuadro con todas las piezas visibles nunca se ve durante el fundido.
    if (total > 0 && !warm) return;
    // `total === 0`: todo estaba ya en caché (se vuelve al inicio sin recargar); basta un respiro.
    const t = window.setTimeout(onReady, total === 0 ? 1000 : 150);
    return () => window.clearTimeout(t);
  }, [active, progress, total, ready, warm, onReady]);

  // Terminado el fundido, el indicador se desmonta: sus animaciones no deben seguir corriendo ocultas.
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => setGone(true), 900);
    return () => window.clearTimeout(t);
  }, [ready]);

  // Red de seguridad: si un recurso se cuelga, la escena entra igual con lo que haya. La pantalla de
  // carga tapa toda la página, así que no puede quedarse mucho tiempo.
  useEffect(() => {
    const t = window.setTimeout(onReady, 8000);
    return () => window.clearTimeout(t);
  }, [onReady]);

  if (gone) return null;
  return <HeroLoader progress={total > 0 ? progress : undefined} hidden={ready} />;
}

/* ═══════════════════════════ ESCENA ═══════════════════════════ */

export interface HeroSceneProps {
  scrollProgress?: MotionValue<number>;
}

export function HeroScene({ scrollProgress }: HeroSceneProps = {}) {
  const fallbackProgress = useMotionValue(0.88);
  const progress = scrollProgress ?? fallbackProgress;
  const wrapRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);
  const [warm, setWarm] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  const markWarm = useCallback(() => setWarm(true), []);
  const [mobile, setMobile] = useState(false);
  const [dpr, setDpr] = useState<[number, number]>([1, 1.5]);
  const quality = useMemo(() => (mobile ? MOBILE_QUALITY : DESKTOP_QUALITY), [mobile]);

  // Móvil = pantalla angosta o puntero táctil.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px), (pointer: coarse)");
    const update = () => setMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Ahorro de batería: no se dibuja nada mientras la escena no está en pantalla.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), {
      rootMargin: "100px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="relative w-full h-full">
      <LoadGate ready={ready} warm={warm} onReady={markReady} />
      {/* La escena entra con un fundido cuando todo está cargado, en vez de aparecer pieza por pieza. */}
      <div
        className="absolute inset-0"
        style={{ opacity: ready ? 1 : 0, transition: "opacity 1100ms ease" }}
      >
      <QualityContext.Provider value={quality}>
        <Canvas
          frameloop={active ? "always" : "never"}
          dpr={dpr}
          camera={{ position: [5, 1.5, 0], fov: 33, near: 0.1, far: 60 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
          onCreated={({ gl, scene }) => {
            gl.domElement.addEventListener("webglcontextlost", (e) => e.preventDefault(), false);
            if (process.env.NODE_ENV !== "production") {
              const w = window as unknown as { __heroGl?: THREE.WebGLRenderer; __heroScene?: THREE.Scene };
              w.__heroGl = gl;
              w.__heroScene = scene;
            }
          }}
        >
          {/* Si el dispositivo va justo de FPS, baja la resolución sola. */}
          <PerformanceMonitor flipflops={3} onDecline={() => setDpr([0.8, 1])} />

          {/* Luz base + una direccional. Sin sombras en tiempo real (caras en móvil). */}
          <BaseLights progress={progress} />
          

          {/* Entorno generado por código (sin descargar ningún HDR): tres "softboxes". */}
          <Environment resolution={256} frames={1} environmentIntensity={0.9}>
            {/* Fondo oscuro cálido + "tiras" de luz verticales alrededor: cada faceta de un
                objeto metálico refleja una tira distinta y se ve brillo/sombra alternados,
                como el aluminio real bajo luz de estudio. */}
            <color attach="background" args={["#1d140e"]} />
            <Lightformer form="rect" intensity={5} color="#fff4e4" position={[4, 5, 6]} scale={[5, 3, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3} color="#ffa564" position={[-6, 2, -4]} scale={[5, 9, 1]} target={[0, 0, 0]} />
            <Lightformer form="ring" intensity={2} color="#ffe2c0" position={[0, 7, -2]} scale={5} target={[0, 0, 0]} />
            {/* Gran softbox frontal (detrás de la cámara): las caras que miran al espectador nunca quedan negras. */}
            <Lightformer form="rect" intensity={0.9} color="#efe6da" position={[9, 1, 0]} scale={[10, 8, 1]} target={[0, 0, 0]} />
            {/* Luz de rebote desde la mesa/hornilla: sin ella las caras inferiores del metal salen negras */}
            <Lightformer form="rect" intensity={0.55} color="#a89684" position={[0, -6, 0]} scale={[14, 14, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.0} color="#e6d8c6" position={[-5, -3, 4]} scale={[3, 9, 1]} target={[0, 0, 0]} />
            {Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return (
                <Lightformer
                  key={i}
                  form="rect"
                  intensity={i % 2 === 0 ? 4.2 : 0.5}
                  color={i % 2 === 0 ? "#f3e8da" : "#cdbfb0"}
                  position={[Math.cos(a) * 9, 0.5, Math.sin(a) * 9]}
                  scale={[1.6, 9, 1]}
                  target={[0, 0, 0]}
                />
              );
            })}
          </Environment>

          <fog attach="fog" args={["#1c0d06", 14, 38]} />
          <RimLight progress={progress} />
          <CameraRig progress={progress} />
          <Warmup onDone={markWarm} />
          <Suspense fallback={null}>
            <BeansStation progress={progress} />
          </Suspense>
          <Suspense fallback={null}>
            <GrinderStation progress={progress} />
          </Suspense>
          <GroundsFlow progress={progress} />
          <Stove progress={progress} />
          <Suspense fallback={null}>
            <MokaStation progress={progress} />
          </Suspense>
          <Suspense fallback={null}>
            <CupStation progress={progress} />
          </Suspense>
        </Canvas>
      </QualityContext.Provider>
      </div>
    </div>
  );
}

preloadModels();
