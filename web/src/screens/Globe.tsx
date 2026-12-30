// The world as a globe. Asia rises from it: height shows one score, colour can show another.
import { Line } from "@react-three/drei/core/Line";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, MeshStandardMaterial,
  Object3D, SRGBColorSpace, Vector3, type Group, type PerspectiveCamera,
} from "three";
import { around, clamp, eye, home, LENS, toward, type View } from "../lib/camera";
import { colourOf } from "../lib/colour";
import { countries, lift, onSphere, outline, rest, solid, type CountryShape, type Point } from "../lib/globe";
import { still } from "../lib/motion";
import { arrange, Names, type MapName } from "../Names";

export interface Mark { height: number | null; colour: number | null }
export type Move = "in" | "out" | "left" | "right" | "reset";
export interface GlobeProps {
  marks: Map<string, Mark>;
  /** Fly to these countries and dim the others. */
  focus?: string[];
  hovered?: string | null;
  names?: MapName[];
  onPick?: (iso3: string) => void;
  onHover?: (iso3: string | null) => void;
  onReady?: (move: (m: Move) => void) => void;
  onLost: () => void;
  /** Pixels to move the globe to the right, to leave room for the text and card on a wide screen. */
  shift?: number;
}

const SEA = "#093D52";
const LAND = "#3A6672";
const PEG = 0.007;
const ignore = () => null; // lines must never catch a click: they would steal it from the country beneath

function build(shape: CountryShape) {
  const { positions, normals, shade } = solid(shape.polygons);
  const body = new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(positions, 3))
    .setAttribute("normal", new Float32BufferAttribute(normals, 3))
    .setAttribute("color", new Float32BufferAttribute(shade, 3));
  const line = outline(shape.polygons).map((n) => n * 1.0006);
  const edge = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(line, 3));
  const points: [number, number, number][] = [];
  for (let i = 0; i < line.length; i += 3) points.push([line[i], line[i + 1], line[i + 2]]);
  return { body, edge, points };
}
const built = new Map<string, ReturnType<typeof build>>(); // kept, so the next globe opens at once
const parts = (shape: CountryShape) => {
  if (!built.has(shape.iso3)) built.set(shape.iso3, build(shape));
  return built.get(shape.iso3)!;
};

/** The sea, a faint grid, the rest of the world, and a soft shadow under Asia, painted once. */
function paint(width: number) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [width, width / 2];
  const g = canvas.getContext("2d")!;
  const unit = width / 360;
  const trace = (ring: Point[]) => ring.forEach(([lon, lat], i) => g[i ? "lineTo" : "moveTo"]((lon + 180) * unit, (90 - lat) * unit));
  const fill = (polygon: Point[][]) => { g.beginPath(); polygon.forEach(trace); g.closePath(); g.fill("evenodd"); };
  g.fillStyle = SEA;
  g.fillRect(0, 0, width, width / 2);
  g.strokeStyle = "rgba(143,190,196,.10)";
  g.lineWidth = width / 2700;
  g.beginPath();
  for (let lon = -180; lon <= 180; lon += 10) { g.moveTo((lon + 180) * unit, 10 * unit); g.lineTo((lon + 180) * unit, 170 * unit); }
  for (let lat = -80; lat <= 80; lat += 10) { g.moveTo(0, (90 - lat) * unit); g.lineTo(width, (90 - lat) * unit); }
  g.stroke();
  g.fillStyle = LAND;
  g.shadowColor = "rgba(110,190,196,.35)";
  g.shadowBlur = width / 290;
  rest.forEach(fill);
  g.shadowBlur = 0;
  g.strokeStyle = "#0F2E3A";
  g.lineWidth = width / 3400;
  for (const polygon of rest) { fill(polygon); g.stroke(); }
  g.fillStyle = "#0A2029";
  g.shadowColor = "rgba(2,10,14,.9)";
  g.shadowBlur = width / 157;
  for (const { polygons } of countries.values()) polygons.forEach(fill);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function Country({ shape, mark, lit, dim, onPick, onHover }: {
  shape: CountryShape; mark: Mark; lit: boolean; dim: boolean;
  onPick?: (iso3: string) => void; onHover?: (iso3: string | null) => void;
}) {
  const group = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const { body, edge, points } = useMemo(() => parts(shape), [shape]);
  const material = useMemo(() => new MeshStandardMaterial({ vertexColors: !shape.tiny, roughness: 0.8 }), [shape]);
  useEffect(() => () => material.dispose(), [material]);
  const goal = lift(mark.height);
  const colour = useMemo(() => new Color(colourOf(mark.colour)).multiplyScalar(dim ? 0.5 : 1), [mark.colour, dim]);
  useEffect(() => invalidate(), [goal, colour, lit, invalidate]);
  useFrame((_, seconds) => {
    const now = group.current!.scale;
    const share = still() ? 1 : 1 - Math.exp(-7 * Math.min(seconds, 0.1));
    const gap = goal - now.x;
    const paint = material.color;
    const far = Math.abs(paint.r - colour.r) + Math.abs(paint.g - colour.g) + Math.abs(paint.b - colour.b);
    if (gap === 0 && far === 0 && !lit === !material.emissiveIntensity) return;
    now.setScalar(Math.abs(gap) < 0.0002 ? goal : now.x + gap * share);
    if (far < 0.01) paint.copy(colour); else paint.lerp(colour, share);
    material.emissive.copy(paint);
    material.emissiveIntensity = lit ? 0.25 : 0;
    invalidate();
  });
  const handlers = onPick && {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      if (event.delta < 6) onPick(shape.iso3); // a longer move is a turn, not a tap
    },
    onPointerMove: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      if (event.pointerType === "mouse") onHover?.(shape.iso3);
    },
    onPointerOut: () => onHover?.(null),
  };
  const spot = useMemo(() => onSphere(...shape.centre), [shape]);
  const upright = useMemo(() => {
    const o = new Object3D();
    o.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...spot));
    return o.quaternion;
  }, [spot]);
  return (
    <group ref={group} scale={1} {...handlers}>
      {shape.tiny ? (
        // Too small to see: a peg marks the place, with a wider area to tap.
        <group position={spot} quaternion={upright}>
          <mesh material={material} position={[0, -0.03, 0]}>
            <cylinderGeometry args={[PEG * (lit ? 1.5 : 1), PEG * (lit ? 1.5 : 1), 0.06, 24]} />
          </mesh>
          {onPick && <mesh><sphereGeometry args={[PEG * 2.4, 12, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>}
        </group>
      ) : (
        <>
          <mesh geometry={body} material={material} />
          {lit
            ? <Line points={points} segments color="#ffffff" lineWidth={2.2} raycast={ignore} />
            : <lineSegments geometry={edge} raycast={ignore}><lineBasicMaterial color="#081820" transparent opacity={0.55} /></lineSegments>}
        </>
      )}
    </group>
  );
}

/** Drag, wheel, buttons and flights all set a goal; the view glides to it. */
function Rig({ focus, shift, onReady }: { focus: string; shift: number; onReady?: GlobeProps["onReady"] }) {
  const { camera, gl, invalidate, size } = useThree();
  const aspect = size.width / size.height;
  const now = useRef<View | null>(null);
  const goal = useRef<View>(home(aspect));
  const speed = useRef(2.6);
  const shape = useRef(0);
  const lamp = useRef<Group>(null);
  const aim = useMemo(() => new Object3D(), []);

  const look = (view: View) => {
    now.current = view;
    const { position, target, up } = eye(view);
    camera.position.set(...position);
    camera.up.set(...up);
    camera.lookAt(...target);
    lamp.current?.position.copy(camera.position);
    lamp.current?.quaternion.copy(camera.quaternion);
  };
  const go = (view: View, pace: number) => {
    goal.current = clamp(view);
    speed.current = pace;
    invalidate();
  };

  useLayoutEffect(() => {
    (camera as PerspectiveCamera).setViewOffset(size.width, size.height, -shift, 0, size.width, size.height);
    invalidate();
  }, [camera, invalidate, shift, size]);

  useLayoutEffect(() => {
    const turned = shape.current !== aspect; // the first look, or the screen changed shape
    shape.current = aspect;
    if (!focus && !turned) return; // a country was closed: stay where the reader is
    const wanted = focus ? around(focus.split(","), aspect) : home(aspect);
    if (!now.current) look(still() ? wanted : { lon: wanted.lon - 50, lat: wanted.lat - 6, far: wanted.far + 1.6 });
    go(wanted, 2.6);
  }, [aspect, focus]);

  useEffect(() => {
    onReady?.((move) => {
      const g = goal.current;
      if (move === "reset") go(home(aspect), 4);
      else if (move === "in" || move === "out") go({ ...g, far: g.far * (move === "in" ? 0.72 : 1.4) }, 6);
      else go({ ...g, lon: g.lon + (move === "left" ? -1 : 1) * (8 + 9 * g.far) }, 5);
    });
  }, [aspect, onReady]);

  useEffect(() => {
    const el = gl.domElement;
    let from: { x: number; y: number; view: View } | null = null;
    let touched = false; // the wheel zooms only after a click, so scrolling the page is never trapped
    const down = (e: PointerEvent) => { from = { x: e.clientX, y: e.clientY, view: now.current! }; touched = true; };
    const drag = (e: PointerEvent) => {
      if (!from) return;
      const step = (LENS * 1.75 * from.view.far) / el.clientHeight; // the place under the pointer stays under it
      const { lon, lat, far } = from.view;
      go({ lon: lon - ((e.clientX - from.x) * step) / Math.max(0.35, Math.cos((lat * Math.PI) / 180)), lat: lat + (e.clientY - from.y) * step, far }, 16);
    };
    const up = () => { from = null; };
    const leave = () => { touched = false; };
    const wheel = (e: WheelEvent) => {
      if (!touched) return;
      e.preventDefault();
      go({ ...goal.current, far: goal.current.far * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.003) }, 9);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [gl]);

  useFrame((_, seconds) => {
    const [a, b] = [now.current!, goal.current];
    if (a.lon === b.lon && a.lat === b.lat && a.far === b.far) return;
    look(toward(a, b, still() ? 1 : 1 - Math.exp(-speed.current * Math.min(seconds, 0.1))));
    invalidate();
  });

  return (
    <group ref={lamp}>
      <primitive object={aim} position={[0, 0, -3]} />
      <directionalLight color="#FFF1DC" intensity={2.15} position={[-2.2, 2.4, 1.2]} target={aim} />
      <directionalLight color="#6FD0DA" intensity={0.9} position={[3, -1, -4.5]} target={aim} />
    </group>
  );
}

/** Keeps the names over their countries while the globe turns. */
function Follow({ layer, names, marks }: { layer: RefObject<HTMLDivElement | null>; names: MapName[]; marks: GlobeProps["marks"] }) {
  const { invalidate } = useThree();
  const spot = useMemo(() => new Vector3(), []);
  useEffect(() => invalidate(), [names, marks, invalidate]);
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld();
    arrange(layer.current!, names, (iso3) => {
      const { centre, tiny } = countries.get(iso3)!;
      spot.set(...onSphere(...centre, lift(marks.get(iso3)?.height ?? null)));
      if (spot.dot(camera.position) - spot.lengthSq() < 0.25) return null; // turned out of sight
      spot.project(camera);
      return [((spot.x + 1) / 2) * size.width, ((1 - spot.y) / 2) * size.height - (tiny ? 16 : 0)];
    });
  });
  return null;
}

const HALO = {
  vertexShader: "varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}",
  fragmentShader: "uniform vec3 c;varying vec3 n;varying vec3 v;void main(){float d=max(dot(normalize(n),normalize(v)),0.);float a=pow(smoothstep(0.,.48,d),3.0)*.5;gl_FragColor=vec4(c*a,a);\n#include <colorspace_fragment>\n}",
};
const EMPTY: Mark = { height: null, colour: null };
const NONE: MapName[] = [];

export default function Globe({ marks, focus = [], hovered = null, names = NONE, onPick, onHover, onReady, onLost, shift = 0 }: GlobeProps) {
  const texture = useMemo(() => paint(2048), []); // at 4096 Firefox and WebKit drew a black sea on an Intel graphics chip
  useEffect(() => () => texture.dispose(), [texture]);
  const layer = useRef<HTMLDivElement>(null);
  const glow = useMemo(() => ({ c: { value: new Color("#5FC3CE") } }), []);
  const sea = onPick && {
    onClick: (e: ThreeEvent<MouseEvent>) => e.stopPropagation(), // blocks the far side of the globe
    onPointerMove: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover?.(null); },
  };
  return (
    <div className="stage">
      <Canvas
        flat
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: LENS, near: 0.05, far: 20 }}
        onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => {
          if (gl.domElement.isConnected) onLost(); // a globe that was closed on purpose also loses its context
        })}
      >
        <color attach="background" args={["#081820"]} />
        <hemisphereLight args={["#CFE9EC", "#0B2630", 1.9]} />
        <mesh rotation={[0, -Math.PI / 2, 0]} {...sea}>
          <sphereGeometry args={[1, 96, 64]} />
          <meshLambertMaterial map={texture} />
        </mesh>
        <mesh raycast={ignore}>
          <sphereGeometry args={[1.12, 96, 64]} />
          <shaderMaterial args={[{ ...HALO, uniforms: glow, side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending }]} />
        </mesh>
        <group dispose={null}>
          {[...countries.values()].map((shape) => {
            const chosen = focus.includes(shape.iso3);
            return (
              <Country
                key={shape.iso3}
                shape={shape}
                mark={marks.get(shape.iso3) ?? EMPTY}
                lit={chosen || hovered === shape.iso3}
                dim={focus.length > 0 && !chosen && hovered !== shape.iso3}
                onPick={onPick}
                onHover={onHover}
              />
            );
          })}
        </group>
        <Rig focus={focus.join(",")} shift={shift} onReady={onReady} />
        {names.length > 0 && <Follow layer={layer} names={names} marks={marks} />}
      </Canvas>
      <Names list={names} ref={layer} />
    </div>
  );
}
