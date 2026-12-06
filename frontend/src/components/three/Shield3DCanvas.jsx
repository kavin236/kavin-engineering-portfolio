import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Capacitor3D, Microcontroller3D, Resistor3D } from "./ElectronicParts3D";

function createStarGeometry() {
  const shape = new THREE.Shape();
  const outerR = 0.72;
  const innerR = 0.29;
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(angle) * r;
    const y = -Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  geom.center();
  return geom;
}

function createShieldDishGeometry(innerR, outerR, zCenter, curveDepth = 0.18) {
  const points = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = THREE.MathUtils.lerp(innerR, outerR, t);
    const z = zCenter - Math.pow(r / 2.15, 2) * curveDepth;
    points.push(new THREE.Vector2(r, z));
  }
  const geom = new THREE.LatheGeometry(points, 80);
  geom.rotateX(Math.PI / 2);
  return geom;
}

function MetallicShield({ pointerRef }) {
  const shieldRef = useRef(null);
  const outerGimbalRef = useRef(null);
  const innerGimbalRef = useRef(null);

  const starGeo = useMemo(() => createStarGeometry(), []);
  const outerRedGeo = useMemo(() => createShieldDishGeometry(1.63, 2.08, 0.28, 0.28), []);
  const silverRingGeo = useMemo(() => createShieldDishGeometry(1.25, 1.64, 0.31, 0.26), []);
  const innerRedGeo = useMemo(() => createShieldDishGeometry(0.91, 1.26, 0.33, 0.24), []);
  const centerDomeGeo = useMemo(() => createShieldDishGeometry(0.0, 0.92, 0.35, 0.2), []);

  const tickAngles = useMemo(
    () => Array.from({ length: 12 }, (_, idx) => (idx * Math.PI * 2) / 12),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();

    if (shieldRef.current) {
      // Smooth continuous showcase spin + gentle 3D tilt + mouse pointer tracking
      shieldRef.current.rotation.y += delta * 0.52;
      const targetTiltX = -pointerRef.current.y * 0.3 + Math.sin(t * 0.7) * 0.14;
      const targetTiltZ = pointerRef.current.x * 0.14 + Math.cos(t * 0.5) * 0.06;
      shieldRef.current.rotation.x = THREE.MathUtils.lerp(
        shieldRef.current.rotation.x,
        targetTiltX,
        Math.min(delta * 4, 1)
      );
      shieldRef.current.rotation.z = THREE.MathUtils.lerp(
        shieldRef.current.rotation.z,
        targetTiltZ,
        Math.min(delta * 4, 1)
      );
    }

    if (outerGimbalRef.current) {
      outerGimbalRef.current.rotation.z += delta * 0.34;
      outerGimbalRef.current.rotation.x = 0.28 + Math.sin(t * 0.45) * 0.08;
    }

    if (innerGimbalRef.current) {
      innerGimbalRef.current.rotation.z -= delta * 0.48;
      innerGimbalRef.current.rotation.y += delta * 0.22;
    }
  });

  return (
    <group scale={0.96}>
      {/* Counter-rotating Outer Engineering Telemetry Ring */}
      <group ref={outerGimbalRef}>
        <mesh>
          <torusGeometry args={[2.32, 0.018, 12, 96]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.65}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
        {tickAngles.map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 2.32, Math.sin(angle) * 2.32, 0]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[0.1, 0.025, 0.025]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
        ))}
      </group>

      {/* Secondary Tilted Silver Orbital Ring */}
      <group ref={innerGimbalRef} rotation={[0.42, -0.35, 0]}>
        <mesh>
          <torusGeometry args={[2.18, 0.012, 12, 84]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} transparent opacity={0.78} />
        </mesh>
      </group>

      {/* Main Curved Metallic 3D Shield */}
      <group ref={shieldRef}>
        {/* Back Brushed Steel Rim & Rear Plate */}
        <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.06, 2.02, 0.08, 72]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.25} />
        </mesh>

        {/* Outer Bevel Trim */}
        <mesh position={[0, 0, 0.07]}>
          <torusGeometry args={[2.06, 0.045, 20, 84]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
        </mesh>

        {/* Outer Crimson Anodized Curved Band */}
        <mesh geometry={outerRedGeo}>
          <meshStandardMaterial
            color="#b91c24"
            metalness={0.82}
            roughness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Metallic Brushed Silver Curved Band */}
        <mesh geometry={silverRingGeo}>
          <meshStandardMaterial
            color="#e2e8f0"
            metalness={0.94}
            roughness={0.15}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Inner Crimson Curved Band */}
        <mesh geometry={innerRedGeo}>
          <meshStandardMaterial
            color="#b91c24"
            metalness={0.82}
            roughness={0.2}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Deep Metallic Navy Dome Core */}
        <mesh geometry={centerDomeGeo}>
          <meshStandardMaterial
            color="#0e2c5c"
            metalness={0.78}
            roughness={0.22}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Precision Electric-Blue Core Ring */}
        <mesh position={[0, 0, 0.31]}>
          <torusGeometry args={[0.88, 0.016, 14, 72]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.75}
            metalness={0.85}
            roughness={0.18}
          />
        </mesh>

        {/* Front Beveled 3D Metallic Star */}
        <mesh geometry={starGeo} position={[0, 0, 0.36]} rotation={[0, 0, Math.PI]}>
          <meshStandardMaterial color="#f8fafc" metalness={0.96} roughness={0.12} />
        </mesh>

        {/* Rear Mirror Emblem Detail (visible during 360-degree spin) */}
        <mesh position={[0, 0, -0.02]}>
          <torusGeometry args={[1.45, 0.03, 14, 64]} />
          <meshStandardMaterial color="#38bdf8" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh geometry={starGeo} position={[0, 0, -0.04]} rotation={[0, Math.PI, Math.PI]} scale={0.75}>
          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

function OrbitingComponents() {
  const orbitRef = useRef(null);

  useFrame((state, delta) => {
    if (!orbitRef.current) return;
    orbitRef.current.rotation.y += delta * 0.28;
    orbitRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 0.4) * 0.14;
  });

  return (
    <group ref={orbitRef}>
      <Float speed={2.1} rotationIntensity={0.65} floatIntensity={0.28}>
        <Resistor3D position={[-2.0, 1.35, 0.55]} rotation={[0.45, 0.3, -0.5]} scale={0.7} />
      </Float>
      <Float speed={1.7} rotationIntensity={0.55} floatIntensity={0.28}>
        <Capacitor3D position={[2.05, 1.2, -0.4]} rotation={[0.25, -0.5, 0.3]} scale={0.76} />
      </Float>
      <Float speed={1.9} rotationIntensity={0.5} floatIntensity={0.26}>
        <Microcontroller3D position={[2.0, -1.4, 0.55]} rotation={[0.6, -0.4, 0.25]} scale={0.8} />
      </Float>
    </group>
  );
}

function DynamicRimLight() {
  const lightRef = useRef(null);
  useFrame((state) => {
    if (!lightRef.current) return;
    const t = state.clock.getElapsedTime() * 0.85;
    lightRef.current.position.set(Math.cos(t) * 4.5, Math.sin(t * 0.7) * 2.5, 3.8);
  });
  return <pointLight ref={lightRef} intensity={2.2} color="#e0f2fe" />;
}

function SubtleParticles() {
  const pointsRef = useRef(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(160 * 3);
    for (let i = 0; i < 160; i++) {
      const r = 2.9 + ((i * 37) % 100) / 38;
      const theta = i * 2.39996;
      const y = (((i * 53) % 100) / 100 - 0.5) * 5.2;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = y;
      arr[i * 3 + 2] = Math.sin(theta) * r - 1.2;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y -= delta * 0.06;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={160} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.045} color="#38bdf8" transparent opacity={0.58} sizeAttenuation />
    </points>
  );
}

export function Shield3DCanvas() {
  const pointerRef = useRef({ x: 0, y: 0 });

  return (
    <div style={{ width: "100%", maxWidth: "100%", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        className="hero__canvas-3d"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          pointerRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          pointerRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        }}
        onPointerLeave={() => {
          pointerRef.current.x = 0;
          pointerRef.current.y = 0;
        }}
        aria-label="Interactive 3D shield-inspired metallic emblem — drag to rotate"
      >
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.05, 6.45], fov: 46 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <ambientLight intensity={0.9} />
          <directionalLight position={[4, 5, 6]} intensity={2.8} color="#f8fafc" />
          <directionalLight position={[-5, -3, 4]} intensity={1.4} color="#38bdf8" />
          <directionalLight position={[0, -4, -5]} intensity={1.2} color="#cbd5e1" />
          <pointLight position={[-3.5, 2, -2.5]} intensity={1.2} color="#dc2626" />
          <DynamicRimLight />

          <MetallicShield pointerRef={pointerRef} />
          <OrbitingComponents />
          <SubtleParticles />

          <OrbitControls
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.07}
            rotateSpeed={0.75}
          />
        </Canvas>
      </div>

      <div className="hero__3d-hint">
        Drag to spin 360° · Interactive 3D Metallic Shield
      </div>
    </div>
  );
}
