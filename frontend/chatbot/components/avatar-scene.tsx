"use client"

import { Canvas } from "@react-three/fiber"
import { OrbitControls, PerspectiveCamera } from "@react-three/drei"
import AvatarModel from "./avatar-model"
import type { ChatRole } from "@/types/chat"

interface AvatarSceneProps {
  state: "idle" | "talking" | "thinking"
  role: ChatRole
}

export default function AvatarScene({ state, role }: AvatarSceneProps) {
  return (
    <Canvas className="w-full h-full">
      <PerspectiveCamera makeDefault position={[0, 0, 3]} />
      <ambientLight intensity={0.8} />
      <pointLight position={[5, 5, 5]} intensity={1} />
      <pointLight position={[-5, -5, 5]} intensity={0.5} />

      <AvatarModel state={state} role={role} />

      <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={3} />
    </Canvas>
  )
}
