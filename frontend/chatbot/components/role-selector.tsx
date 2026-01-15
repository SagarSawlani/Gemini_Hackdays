"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Lightbulb, Users, Zap } from "lucide-react"
import type { ChatRole } from "@/types/chat"

const ROLES: { id: ChatRole; label: string; description: string; icon: React.ReactNode }[] = [
  {
    id: "teacher",
    label: "Teacher",
    description: "Educational and explanatory",
    icon: <Lightbulb className="w-5 h-5" />,
  },
  {
    id: "companion",
    label: "Companion",
    description: "Friendly and conversational",
    icon: <Users className="w-5 h-5" />,
  },
  {
    id: "assistant",
    label: "Assistant",
    description: "Professional and efficient",
    icon: <Zap className="w-5 h-5" />,
  },
]

interface RoleSelectorProps {
  role: ChatRole
  onRoleChange: (role: ChatRole) => void
}

export default function RoleSelector({ role, onRoleChange }: RoleSelectorProps) {
  return (
    <div className="w-full lg:w-64 bg-sidebar border-r border-sidebar-border p-4 flex flex-col gap-4">
      {/* Mobile Avatar Preview - only shown on mobile */}
      <div className="lg:hidden">
        <Card className="p-4 bg-card text-center">
          <div className="text-4xl mb-2">🤖</div>
          <p className="text-xs text-muted-foreground">Avatar visible on larger screens</p>
        </Card>
      </div>

      {/* Role Selection */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-sidebar-foreground uppercase tracking-wide">Select Mode</p>
        {ROLES.map((roleOption) => (
          <Button
            key={roleOption.id}
            onClick={() => onRoleChange(roleOption.id)}
            variant={role === roleOption.id ? "default" : "outline"}
            className={`w-full justify-start gap-3 h-auto py-3 ${
              role === roleOption.id
                ? "bg-sidebar-primary text-sidebar-primary-foreground"
                : "border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent"
            }`}
          >
            <span className="text-lg">{roleOption.icon}</span>
            <div className="text-left">
              <p className="text-sm font-medium">{roleOption.label}</p>
              <p className="text-xs opacity-70">{roleOption.description}</p>
            </div>
          </Button>
        ))}
      </div>

      {/* Info Section */}
      <div className="mt-auto pt-4 border-t border-sidebar-border">
        <div className="space-y-2 text-xs text-sidebar-foreground">
          <p className="font-medium">Current Mode</p>
          <p className="opacity-75">Your messages will be answered in the {role} style. Switch modes anytime!</p>
        </div>
      </div>
    </div>
  )
}
