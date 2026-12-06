import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { CircuitBoard3D } from "./CircuitBoard3D";
import { OscilloscopeWidget } from "./OscilloscopeWidget";
import { WebGLGuard } from "./WebGLGuard";

function StaircaseLampScene({ s1, s2 }) {
  const lampOn = s1 === s2;
  return (
    <group rotation={[0.35, -0.3, 0]}>
      {/* Trainer Board */}
      <mesh>
        <boxGeometry args={[3.2, 0.14, 1.8]} />
        <meshStandardMaterial color="#0f2342" metalness={0.25} roughness={0.5} />
      </mesh>
      {/* Switch 1 */}
      <group position={[-0.95, 0.16, 0.2]}>
        <mesh>
          <boxGeometry args={[0.36, 0.18, 0.5]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[s1 ? 0.35 : -0.35, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.24, 12]} />
          <meshStandardMaterial color="#c81d25" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
      {/* Switch 2 */}
      <group position={[0, 0.16, 0.2]}>
        <mesh>
          <boxGeometry args={[0.36, 0.18, 0.5]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.16, 0]} rotation={[s2 ? 0.35 : -0.35, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.24, 12]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
      {/* Traveler Wires */}
      {[-0.25, -0.45].map((z, i) => (
        <mesh key={i} position={[-0.45, 0.1, z]}>
          <boxGeometry args={[1.1, 0.03, 0.03]} />
          <meshStandardMaterial color={i === 0 ? "#dc2626" : "#38bdf8"} />
        </mesh>
      ))}
      {/* Lamp Socket & Bulb */}
      <group position={[1.0, 0.22, 0]}>
        <mesh>
          <cylinderGeometry args={[0.2, 0.24, 0.26, 20]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.32, 0]}>
          <sphereGeometry args={[0.28, 24, 24]} />
          <meshStandardMaterial
            color={lampOn ? "#fef08a" : "#64748b"}
            emissive={lampOn ? "#f59e0b" : "#000000"}
            emissiveIntensity={lampOn ? 1.8 : 0}
            roughness={0.2}
          />
        </mesh>
        {lampOn && <pointLight position={[0, 0.45, 0]} intensity={3.2} distance={5} color="#fde047" />}
      </group>
    </group>
  );
}

function CeilingFanScene({ running }) {
  const rotorRef = useRef(null);
  useFrame((_, delta) => {
    if (rotorRef.current && running) {
      rotorRef.current.rotation.y += delta * 5.2;
    }
  });

  return (
    <group rotation={[0.28, 0, 0]}>
      {/* Mounting Rod */}
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.1, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.2} />
      </mesh>
      {/* Copper Stator Ring */}
      <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.12, 16, 40]} />
        <meshStandardMaterial color="#b45309" metalness={0.82} roughness={0.26} />
      </mesh>
      {/* Run Capacitor */}
      <mesh position={[0.62, 0.35, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.34, 18]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Rotor Hub + 3 Aluminum Blades */}
      <group ref={rotorRef} position={[0, 0.05, 0]}>
        <mesh>
          <cylinderGeometry args={[0.56, 0.56, 0.16, 28]} />
          <meshStandardMaterial color="#1e3a8a" metalness={0.7} roughness={0.28} />
        </mesh>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, i) => (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[1.15, 0, 0]} rotation={[0.14, 0, 0]}>
              <boxGeometry args={[1.35, 0.025, 0.28]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

export function ProjectHardware3D({ slug }) {
  const [s1, setS1] = useState(true);
  const [s2, setS2] = useState(true);
  const [fanOn, setFanOn] = useState(true);

  if (slug === "analog-oscilloscope") {
    return <OscilloscopeWidget compact />;
  }

  if (slug === "staircase-lamp") {
    return (
      <div className="glass-card" style={{ padding: "0.9rem" }}>
        <WebGLGuard fallback={<div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>3D preview requires WebGL.</div>}>
          <div style={{ height: 240, borderRadius: 10, overflow: "hidden", background: "#050b18" }}>
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.6, 3.6], fov: 42 }}>
              <ambientLight intensity={0.75} />
              <directionalLight position={[3, 4, 4]} intensity={1.8} />
              <StaircaseLampScene s1={s1} s2={s2} />
              <OrbitControls enableZoom={false} enablePan={false} />
            </Canvas>
          </div>
        </WebGLGuard>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.6rem", marginTop: "0.75rem" }}>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setS1((v) => !v)}>
              Toggle Switch 1 ({s1 ? "UP" : "DOWN"})
            </button>
            <button type="button" className="btn btn-outline-blue btn-sm" onClick={() => setS2((v) => !v)}>
              Toggle Switch 2 ({s2 ? "UP" : "DOWN"})
            </button>
          </div>
          <span className="tech-tag" style={{ color: s1 === s2 ? "#fde047" : "var(--text-muted)" }}>
            Lamp Status: {s1 === s2 ? "ON (Circuit Closed)" : "OFF (Circuit Open)"}
          </span>
        </div>
      </div>
    );
  }

  if (slug === "ceiling-fan-demonstration-model") {
    return (
      <div className="glass-card" style={{ padding: "0.9rem" }}>
        <WebGLGuard fallback={<div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>3D preview requires WebGL.</div>}>
          <div style={{ height: 240, borderRadius: 10, overflow: "hidden", background: "#050b18" }}>
            <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.4, 3.8], fov: 42 }}>
              <ambientLight intensity={0.8} />
              <directionalLight position={[4, 5, 4]} intensity={2.0} />
              <pointLight position={[-3, 2, 2]} intensity={1} color="#38bdf8" />
              <CeilingFanScene running={fanOn} />
              <OrbitControls enableZoom={false} enablePan={false} />
            </Canvas>
          </div>
        </WebGLGuard>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "0.75rem" }}>
          <span style={{ fontSize: "0.84rem", color: "var(--text-silver)" }}>
            Single-phase capacitor-split rotating magnetic field model
          </span>
          <button type="button" className="btn btn-outline-blue btn-sm" onClick={() => setFanOn((v) => !v)}>
            {fanOn ? "Pause AC Supply" : "Energize AC Supply"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <WebGLGuard fallback={<div style={{ padding: "1.5rem", textAlign: "center", color: "var(--text-muted)" }}>3D hardware view requires WebGL.</div>}>
      <CircuitBoard3D height={240} />
    </WebGLGuard>
  );
}
