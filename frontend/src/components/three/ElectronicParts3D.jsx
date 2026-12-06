/**
 * Reusable procedural 3D electronic component models for Three.js / React Three Fiber:
 * - Axial Resistor with ceramic body, color bands & tinned copper leads
 * - Radial Electrolytic Capacitor with metallic sleeve & negative stripe
 * - DIP/QFP Microcontroller package with silver pins & pin-1 indicator
 */

export function Resistor3D({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Tinned wire leads */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 1.45, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* Tan ceramic core */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.12, 0.12, 0.62, 20]} />
        <meshStandardMaterial color="#d8b98a" metalness={0.12} roughness={0.55} />
      </mesh>
      {/* End caps */}
      {[-0.28, 0.28].map((x, idx) => (
        <mesh key={idx} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.135, 0.135, 0.11, 20]} />
          <meshStandardMaterial color="#d8b98a" metalness={0.12} roughness={0.5} />
        </mesh>
      ))}
      {/* Color code bands (1 kOhm 5%: Brown, Black, Red, Gold) */}
      {[
        { x: -0.16, color: "#78350f" },
        { x: -0.06, color: "#111827" },
        { x: 0.04, color: "#c81d25" },
        { x: 0.16, color: "#eab308" },
      ].map((band, idx) => (
        <mesh key={idx} position={[band.x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.125, 0.125, 0.048, 20]} />
          <meshStandardMaterial color={band.color} metalness={0.25} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export function Capacitor3D({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Cylindrical electrolytic body */}
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.54, 24]} />
        <meshStandardMaterial color="#0f2d5e" metalness={0.45} roughness={0.32} />
      </mesh>
      {/* Aluminum top cap */}
      <mesh position={[0, 0.395, 0]}>
        <cylinderGeometry args={[0.18, 0.19, 0.03, 24]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.18} />
      </mesh>
      {/* Polarity silver stripe */}
      <mesh position={[0.18, 0.12, 0]}>
        <boxGeometry args={[0.045, 0.46, 0.09]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Dual wire leads */}
      {[-0.08, 0.08].map((x, idx) => (
        <mesh key={idx} position={[x, -0.27, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.32, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

export function Microcontroller3D({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1 }) {
  const pinOffsets = [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36];
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Epoxy package */}
      <mesh>
        <boxGeometry args={[0.96, 0.14, 0.56]} />
        <meshStandardMaterial color="#111827" metalness={0.22} roughness={0.55} />
      </mesh>
      {/* Brushed silver top marking die */}
      <mesh position={[0, 0.073, 0]}>
        <boxGeometry args={[0.56, 0.012, 0.32]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.28} />
      </mesh>
      {/* Pin-1 dot */}
      <mesh position={[-0.36, 0.075, 0.18]}>
        <cylinderGeometry args={[0.032, 0.032, 0.01, 14]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.45} />
      </mesh>
      {/* Metallic leads on both sides */}
      {pinOffsets.map((x, idx) => (
        <group key={idx}>
          <mesh position={[x, -0.04, 0.33]}>
            <boxGeometry args={[0.042, 0.09, 0.14]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
          </mesh>
          <mesh position={[x, -0.04, -0.33]}>
            <boxGeometry args={[0.042, 0.09, 0.14]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.16} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
