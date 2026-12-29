// Asia as blocks: the taller the block, the higher the score.
import { OrbitControls } from "@react-three/drei/core/OrbitControls";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape, Vector2, Vector3, type Group } from "three";
import { blocks, height, NO_DATA, step, type Block, type Point } from "../lib/shapes";

const FROM = new Vector3(0, 0.82, 0.57); // looking down from the south
const CENTRE = new Vector3(0, 0.3, 0.1);
const TURN = Math.PI / 8;
const NEAREST = 4;
const FARTHEST = 40;
const UP = new Vector3(0, 1, 0);

export type Move = "in" | "out" | "left" | "right" | "reset";
/** Far enough back for the whole map, also on a tall narrow phone. */
const start = (aspect: number) => CENTRE.clone().addScaledVector(FROM, 11.5 * Math.max(1, 1.45 / aspect));

type Controls = { target: Vector3; update: () => void };

const points = (ring: Point[]) => ring.map(([x, y]) => new Vector2(x, y));

/** A block one unit high (stretched to its score later) and the white line around its top. */
function build(block: Block) {
  const outlines = block.polygons.map((rings) => {
    const shape = new Shape(points(rings[0]));
    shape.holes.push(...rings.slice(1).map((hole) => new Path(points(hole))));
    return shape;
  });
  const solid = new ExtrudeGeometry(outlines, { depth: 1, bevelEnabled: false });
  const line = block.polygons.flat().flatMap((ring) =>
    ring.slice(1).flatMap(([x, y], i) => [ring[i][0], ring[i][1], 1, x, y, 1]),
  );
  const edge = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(line, 3));
  return { solid, edge };
}

const darker = (hex: string) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, "0")).join("")}`;

function Country({ block, score, active, still, onPick, onHover }: {
  block: Block; score: number | null; active: boolean; still: boolean;
  onPick: (iso3: string) => void; onHover: (iso3: string | null) => void;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { solid, edge } = useMemo(() => build(block), [block]);
  useEffect(() => () => { solid.dispose(); edge.dispose(); }, [solid, edge]);
  const goal = height(score);
  useEffect(() => invalidate(), [goal, active, invalidate]);
  useFrame((_, seconds) => {
    const now = group.current!.scale;
    if (now.z === goal) return;
    const gap = goal - now.z;
    now.z = still || Math.abs(gap) < 0.002 ? goal : now.z + gap * Math.min(1, seconds * 8);
    invalidate();
  });
  const color = active ? "#e8590c" : score === null ? NO_DATA : step(score);
  const pick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (event.delta < 6) onPick(block.iso3); // a longer move is a turn, not a tap
  };
  return (
    <group
      ref={group}
      scale={[1, 1, 0.001]}
      onClick={pick}
      onPointerMove={(e) => { if (e.pointerType === "mouse") { e.stopPropagation(); onHover(block.iso3); } }}
      onPointerOut={() => onHover(null)}
    >
      <mesh geometry={solid}>
        <meshBasicMaterial attach="material-0" color={color} />
        <meshBasicMaterial attach="material-1" color={darker(color)} />
      </mesh>
      <lineSegments geometry={edge}><lineBasicMaterial color="#ffffff" /></lineSegments>
      {block.column && (
        <mesh position={[block.centre[0], block.centre[1], 0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1, 16]} />
          <meshBasicMaterial attach="material-0" color={darker(color)} />
          <meshBasicMaterial attach="material-1" color={color} />
          <meshBasicMaterial attach="material-2" color={color} />
        </mesh>
      )}
    </group>
  );
}

function Camera({ controls, onReady }: { controls: RefObject<Controls | null>; onReady: (move: (m: Move) => void) => void }) {
  const { camera, invalidate, size } = useThree();
  const aspect = size.width / size.height;
  useEffect(() => {
    const run = (move: Move) => {
      const target = controls.current!.target;
      if (move === "reset") {
        target.copy(CENTRE);
        camera.position.copy(start(aspect));
      } else {
        const arm = camera.position.clone().sub(target);
        if (move === "left" || move === "right") arm.applyAxisAngle(UP, move === "left" ? TURN : -TURN);
        else arm.setLength(Math.min(FARTHEST, Math.max(NEAREST, arm.length() * (move === "in" ? 0.8 : 1.25))));
        camera.position.copy(target).add(arm);
      }
      controls.current!.update();
      invalidate();
    };
    run("reset"); // fits the map to the screen, and again when the phone is turned
    onReady(run);
  }, [aspect, camera, controls, invalidate, onReady]);
  return null;
}

export default function Map3D({ values, active, onPick, onHover, onReady, onLost }: {
  values: Map<string, number | null>; active: string | null;
  onPick: (iso3: string) => void; onHover: (iso3: string | null) => void;
  onReady: (move: (m: Move) => void) => void; onLost: () => void;
}) {
  const controls = useRef(null) as RefObject<Controls | null>;
  const [touched, setTouched] = useState(false);
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  return (
    // The wheel zooms only after a click, so scrolling down the page is never trapped.
    <div className="stage" onPointerDown={() => setTouched(true)} onPointerLeave={() => { setTouched(false); onHover(null); }}>
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ position: start(1.45), fov: 32, near: 0.1, far: 90 }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", onLost)}
      >
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[60, 60]} />
            <meshBasicMaterial color="#eef3f8" />
          </mesh>
          {blocks.map((block) => (
            <Country key={block.iso3} block={block} score={values.get(block.iso3) ?? null} active={block.iso3 === active} still={still} onPick={onPick} onHover={onHover} />
          ))}
        </group>
        <OrbitControls ref={controls as never} enableDamping={false} enableZoom={touched} minDistance={NEAREST} maxDistance={FARTHEST} maxPolarAngle={1.35} />
        <Camera controls={controls} onReady={onReady} />
      </Canvas>
    </div>
  );
}
