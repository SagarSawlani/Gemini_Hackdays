"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import { Sphere, Torus } from "@react-three/drei/native"
import type { Group, Mesh } from "three"
import type { ChatRole } from "@/types/chat"

interface AvatarModelProps {
  state: "idle" | "talking" | "thinking"
  role: ChatRole
}

export default function AvatarModel({ state, role }: AvatarModelProps) {
  const groupRef = useRef<Group>(null)
  const headRef = useRef<Group>(null)
  const eyeLRef = useRef<Mesh>(null)
  const eyeRRef = useRef<Mesh>(null)

  // Role colors
  const roleColors: Record<ChatRole, string> = {
    teacher: "#8b5cf6", // Purple
    companion: "#ec4899", // Pink
    assistant: "#3b82f6", // Blue
  }

  // Animation logic
  useFrame(() => {
    if (!groupRef.current || !headRef.current) return

    if (state === "talking") {
      headRef.current.position.y = Math.sin(Date.now() * 0.01) * 0.15
    } else if (state === "thinking") {
      headRef.current.rotation.z = Math.sin(Date.now() * 0.005) * 0.1
    } else {
      headRef.current.position.y = 0
      headRef.current.rotation.z = 0
    }

    // Eyes follow animation
    const time = Date.now() * 0.0005
    if (eyeLRef.current) eyeLRef.current.rotation.z = Math.sin(time) * 0.1
    if (eyeRRef.current) eyeRRef.current.rotation.z = Math.sin(time) * 0.1
  })

  return (
    <group ref={groupRef}>
      {/* Body */}
      <mesh position={[0, -0.3, 0]}>
        <Sphere args={[0.3, 32, 32]} />
        <meshPhongMaterial color={roleColors[role]} />
      </mesh>

      {/* Head */}
      <group ref={headRef}>
        <mesh position={[0, 0.8, 0]}>
          <Sphere args={[0.35, 32, 32]} />
          <meshPhongMaterial color={roleColors[role]} />
        </mesh>

        {/* Left Eye */}
        <mesh ref={eyeLRef} position={[-0.12, 0.95, 0.3]}>
          <Sphere args={[0.08, 16, 16]} />
          <meshPhongMaterial color="#ffffff" />
        </mesh>

        <mesh position={[-0.12, 0.95, 0.35]}>
          <Sphere args={[0.04, 16, 16]} />
          <meshPhongMaterial color="#000000" />
        </mesh>

        {/* Right Eye */}
        <mesh ref={eyeRRef} position={[0.12, 0.95, 0.3]}>
          <Sphere args={[0.08, 16, 16]} />
          <meshPhongMaterial color="#ffffff" />
        </mesh>

        <mesh position={[0.12, 0.95, 0.35]}>
          <Sphere args={[0.04, 16, 16]} />
          <meshPhongMaterial color="#000000" />
        </mesh>

        {/* Mouth */}
        <mesh position={[0, 0.65, 0.3]}>
          <Torus args={[0.1, 0.03, 8, 8, Math.PI]} />
          <meshPhongMaterial color="#000000" />
        </mesh>

        {/* Role indicator - glowing accent */}
        <mesh position={[0, 1.2, 0]}>
          <Sphere args={[0.15, 16, 16]} />
          <meshPhongMaterial
            color={roleColors[role]}
            emissive={roleColors[role]}
            emissiveIntensity={0.3}
            wireframe={true}
          />
        </mesh>
      </group>

      {/* Accent lights based on role */}
      <pointLight position={[0, 0.8, 0.5]} color={roleColors[role]} intensity={0.5} />
    </group>
  )
}
