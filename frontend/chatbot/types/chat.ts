export type ChatRole = "teacher" | "companion" | "assistant"

export interface Message {
  id: string
  text: string
  sender: "user" | "bot"
  timestamp: Date
}
