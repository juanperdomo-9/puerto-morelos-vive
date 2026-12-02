"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { createPassportTextures } from "./textures";

const BOOK_W = 2;
const BOOK_H = 2.8;
const COVER_T = 0.035;
const PAGES_T = 0.14;

export type PassportInput = {
  /** Pointer position, -0.5…0.5 on each axis */
  pointer: { x: number; y: number };
  /** 0 = closed, 1 = fully open (driven by scroll) */
  open: number;
};

const damp = THREE.MathUtils.damp;

function Book({ input, lite }: { input: React.RefObject<PassportInput>; lite: boolean }) {
  const root = useRef<THREE.Group>(null);
  const hinge = useRef<THREE.Group>(null);
  const tex = useMemo(() => createPassportTextures(lite), [lite]);

  // Free GPU memory when the canvas goes away
  useEffect(() => () => Object.values(tex).forEach((t) => t.dispose()), [tex]);

  useFrame((state, dt) => {
    const g = root.current;
    const h = hinge.current;
    if (!g || !h) return;
    const { pointer, open } = input.current;
    const t = state.clock.elapsedTime;

    // Tilt toward the pointer, ease the cover open as the page scrolls
    g.rotation.y = damp(g.rotation.y, -0.35 + pointer.x * 0.7 + open * 0.55, 4, dt);
    g.rotation.x = damp(g.rotation.x, 0.12 + pointer.y * 0.45 - open * 0.15, 4, dt);
    g.rotation.z = damp(g.rotation.z, -0.08 + pointer.x * 0.1, 4, dt);
    g.position.y = Math.sin(t * 0.9) * 0.06;
    g.position.x = damp(g.position.x, open * 0.55, 4, dt);
    h.rotation.y = damp(h.rotation.y, -open * Math.PI * 0.86, 5, dt);
  });

  const paper = new THREE.Color("#f5efe3");
  return (
    <group ref={root} rotation={[0.12, -0.35, -0.08]}>
      {/* Back cover */}
      <RoundedBox args={[BOOK_W, BOOK_H, COVER_T]} radius={0.012} smoothness={lite ? 2 : 4} position={[0, 0, -PAGES_T / 2 - COVER_T / 2]}>
        <meshStandardMaterial color="#14213d" roughness={0.75} />
      </RoundedBox>

      {/* Page block with the first page printed on top */}
      <mesh>
        <boxGeometry args={[BOOK_W - 0.06, BOOK_H - 0.06, PAGES_T]} />
        <meshStandardMaterial color={paper} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0, PAGES_T / 2 + 0.001]}>
        <planeGeometry args={[BOOK_W - 0.06, BOOK_H - 0.06]} />
        <meshStandardMaterial map={tex.page} roughness={0.9} />
      </mesh>

      {/* Front cover hinged on the spine (left edge) */}
      <group ref={hinge} position={[-BOOK_W / 2, 0, PAGES_T / 2 + COVER_T / 2]}>
        <group position={[BOOK_W / 2, 0, 0]}>
          <RoundedBox args={[BOOK_W, BOOK_H, COVER_T]} radius={0.012} smoothness={lite ? 2 : 4}>
            <meshStandardMaterial color="#14213d" roughness={0.75} />
          </RoundedBox>
          <mesh position={[0, 0, COVER_T / 2 + 0.001]}>
            <planeGeometry args={[BOOK_W, BOOK_H]} />
            <meshStandardMaterial
              map={tex.cover}
              metalnessMap={tex.coverMetal}
              metalness={1}
              roughness={0.55}
              roughnessMap={tex.coverMetal}
            />
          </mesh>
          <mesh position={[0, 0, -COVER_T / 2 - 0.001]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[BOOK_W, BOOK_H]} />
            <meshStandardMaterial map={tex.endpaper} roughness={0.95} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * The hero's 3D passport. Reports `onReady` after the first frame so the
 * static poster underneath can fade out without a blank flash.
 */
export default function Passport3D({
  input,
  lite,
  onReady,
}: {
  input: React.RefObject<PassportInput>;
  lite: boolean;
  onReady: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Stop rendering entirely while the hero is off screen
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={lite ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 0, 7.4], fov: 30 }}
        gl={{ antialias: !lite, alpha: true, powerPreference: lite ? "low-power" : "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          requestAnimationFrame(() => requestAnimationFrame(onReady));
        }}
        style={{ pointerEvents: "none" }}
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 4, 5]} intensity={1.6} />
        {/* Studio lighting built in code: no HDR file to download */}
        <Environment resolution={lite ? 32 : 128}>
          <Lightformer intensity={2.5} position={[0, 3, 4]} scale={[6, 1.2, 1]} />
          <Lightformer intensity={1.4} position={[-4, 0, 2]} rotation-y={Math.PI / 2} scale={[4, 2, 1]} color="#fbe7a6" />
          <Lightformer intensity={0.8} position={[4, -1, 2]} rotation-y={-Math.PI / 2} scale={[4, 2, 1]} color="#1e9aa0" />
        </Environment>
        <Book input={input} lite={lite} />
        {!lite && <ContactShadows position={[0, -1.75, 0]} opacity={0.35} scale={6} blur={2.6} far={3} resolution={256} color="#14213d" />}
      </Canvas>
    </div>
  );
}
