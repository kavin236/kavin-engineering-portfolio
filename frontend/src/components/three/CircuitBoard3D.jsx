import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Capacitor3D, Microcontroller3D, Resistor3D } from "./ElectronicParts3D";

function PCBAssembly() {
  const boardRef = useRef(null);

  useFrame((state) => {
    if (!boardRef.current) return;
    const t = state.clock.getElapsedTime();
    boardRef.current.position.y = Math.sin(t * 1.1) * 0.05;
  });

  const traceCoords = [
    { pos: [-0.85, 0.06, -0.25], size: [0.9, 0.01, 0.04] },
    { pos: [-0.85, 0.06, 0.05], size: [0.9, 0.01, 0.04] },
    { pos: [0.82, 0.06, -0.2], size: [0.85, 0.01, 0.04] },
    { pos: [0.82, 0.06, 0.2], size: [0.85, 0.01, 0.04] },
    { pos: [0, 0.06, 0.65], size: [2.1, 0.01, 0.035] },
  ];

  return (
    <group ref={boardRef} rotation={[0.38, -0.35, 0]}>
      {/* PCB Substrate */}
      <mesh>
        <boxGeometry args={[3.4, 0.1, 2.2]} />
        <meshStandardMaterial color="#0b2948" metalness={0.32} roughness={0.45} />
      </mesh>

      {/* Metallic Board Rim */}
      <mesh position={[0, -0.055, 0]}>
        <boxGeometry args={[3.44, 0.02, 2.24]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Copper / Electric Traces */}
      {traceCoords.map((tr, i) => (
        <mesh key={i} position={tr.pos}>
          <boxGeometry args={tr.size} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.28} metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Central Microcontroller */}
      <Microcontroller3D position={[0, 0.12, 0]} scale={1.1} />

      {/* Mounted Resistors */}
      <Resistor3D position={[-1.05, 0.14, -0.25]} scale={0.58} />
      <Resistor3D position={[-1.05, 0.14, 0.08]} scale={0.58} />

      {/* Decoupling Capacitors */}
      <Capacitor3D position={[1.05, 0.22, -0.45]} scale={0.68} />
      <Capacitor3D position={[1.05, 0.22, 0.42]} scale={0.68} />

      {/* Status LED */}
      <mesh position={[-1.32, 0.14, 0.68]}>
        <cylinderGeometry args={[0.075, 0.075, 0.14, 16]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.85} roughness={0.2} />
      </mesh>

      {/* Header Pins */}
      {[-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((x, idx) => (
        <mesh key={idx} position={[x, 0.18, 0.85]}>
          <cylinderGeometry args={[0.025, 0.025, 0.28, 10]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.92} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
}

export function CircuitBoard3D({ height = 270 }) {
  return (
    <div
      style={{
        width: "100%",
        height: `${height}px`,
        borderRadius: "var(--radius-md)",
        overflow: "hidden",
        border: "1px solid var(--border-subtle)",
        background: "radial-gradient(circle at center, rgba(16, 40, 82, 0.65), rgba(4, 8, 20, 0.92))",
      }}
      aria-label="Interactive 3D electronics PCB model — drag to rotate"
    >
      <Canvas dpr={[1, 1.75]} camera={{ position: [0, 2.2, 4.1], fov: 40 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[4, 6, 4]} intensity={2.1} color="#f8fafc" />
        <pointLight position={[-3, 2, -2]} intensity={1.1} color="#38bdf8" />
        <PCBAssembly />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1.1} />
      </Canvas>
    </div>
  );
}
