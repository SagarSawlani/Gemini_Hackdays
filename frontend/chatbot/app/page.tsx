"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send, Loader2 } from "lucide-react"
import RoleSelector from "@/components/role-selector"
import AvatarScene from "@/components/avatar-scene"
import type { Message, ChatRole } from "@/types/chat"

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! I'm excited to chat with you today.",
      sender: "bot",
      timestamp: new Date(),
    },
  ])
  const [inputValue, setInputValue] = useState("")
  const [role, setRole] = useState<ChatRole>("companion")
  const [isLoading, setIsLoading] = useState(false)
  const [avatarState, setAvatarState] = useState<"idle" | "talking" | "thinking">("idle")
  const scrollRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages])

  // Simulate bot response with avatar state changes
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim()) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInputValue("")
    setIsLoading(true)
    setAvatarState("thinking")

    // Simulate thinking delay
    await new Promise((resolve) => setTimeout(resolve, 1000))

    // Start "talking" animation
    setAvatarState("talking")

    // Generate bot response based on role
    const roleResponses: Record<ChatRole, { [key: string]: string }> = {
      teacher: {
        default: "That's an interesting question! Let me explain this concept to you. Think of it like...",
        greeting: "Welcome to class! I'm here to help you learn and understand new concepts.",
        farewell: "Great session today! Keep practicing and don't hesitate to ask questions.",
      },
      companion: {
        default: "I totally get what you mean! That sounds really interesting. Tell me more about it.",
        greeting: "Hey! I'm so glad you're here. How's your day going?",
        farewell: "It was awesome chatting with you! Let's talk again soon.",
      },
      assistant: {
        default: "I'm here to help you with that. Let me provide you with the information you need.",
        greeting: "Good day. I'm ready to assist you with any tasks or questions.",
        farewell: "Thank you for using my services. Have a productive day.",
      },
    }

    let response = roleResponses[role].default

    if (inputValue.toLowerCase().includes("hello") || inputValue.toLowerCase().includes("hi")) {
      response = roleResponses[role].greeting
    } else if (inputValue.toLowerCase().includes("bye") || inputValue.toLowerCase().includes("goodbye")) {
      response = roleResponses[role].farewell
    }

    // Simulate response delay
    await new Promise((resolve) => setTimeout(resolve, 1500))

    const botMessage: Message = {
      id: (Date.now() + 1).toString(),
      text: response,
      sender: "bot",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, botMessage])
    setIsLoading(false)
    setAvatarState("idle")
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar - Role Selector */}
      <RoleSelector role={role} onRoleChange={setRole} />

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col lg:flex-row gap-0">
        {/* Avatar Section */}
        <div className="hidden lg:flex lg:w-1/3 bg-gradient-to-b from-accent/10 to-primary/10 border-r border-border">
          <div className="w-full flex items-center justify-center p-6">
            <AvatarScene state={avatarState} role={role} />
          </div>
        </div>

        {/* Chat Section */}
        <div className="flex-1 flex flex-col bg-card">
          {/* Chat Header */}
          <div className="border-b border-border p-6 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-foreground capitalize">{role} Mode</h1>
              <p className="text-sm text-muted-foreground">
                {role === "teacher" && "Let me help you learn"}
                {role === "companion" && "Let's chat together"}
                {role === "assistant" && "How can I help?"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div
                className={`w-3 h-3 rounded-full ${avatarState === "talking" ? "bg-accent animate-pulse" : "bg-muted"}`}
              />
              <span className="text-xs text-muted-foreground capitalize">{avatarState}</span>
            </div>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-6 space-y-4">
            <div className="space-y-4 pb-4">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-2 rounded-lg ${
                      message.sender === "user"
                        ? "bg-primary text-primary-foreground rounded-br-none"
                        : "bg-secondary text-card-foreground rounded-bl-none"
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.text}</p>
                    <p className="text-xs mt-1 opacity-70">
                      {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          {/* Input Area */}
          <div className="border-t border-border p-4 lg:p-6 bg-card">
            <form onSubmit={handleSendMessage} className="flex gap-3">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your message..."
                disabled={isLoading}
                className="flex-1 bg-input text-foreground placeholder:text-muted-foreground border-border"
              />
              <Button
                type="submit"
                disabled={isLoading || !inputValue.trim()}
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="hidden sm:inline">Sending</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
