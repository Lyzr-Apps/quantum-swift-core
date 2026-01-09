import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, Loader2, Bot, User, FileText, Lightbulb } from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'

// Agent ID from workflow
const AGENT_ID = "6961743dc57d451439d4d3a2"

// TypeScript interfaces based on REAL test response structure
interface DocumentChatResult {
  answer: string
  sources: string[]
  confidence: number
  related_topics: string[]
}

interface DocumentChatResponse extends NormalizedAgentResponse {
  result: DocumentChatResult
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  // Assistant-specific fields
  sources?: string[]
  confidence?: number
  related_topics?: string[]
}

// Sample questions for initial UI
const SAMPLE_QUESTIONS = [
  "What are the main differences?",
  "Can you summarize the key points?",
  "What are the benefits mentioned?",
  "How does it compare to alternatives?"
]

// Inline components
function WelcomeCard({ onQuestionClick }: { onQuestionClick: (q: string) => void }) {
  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div>
            <CardTitle className="text-2xl">Document Assistant</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Ask me anything about your documents
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground mb-4">
          I can help you understand and analyze document content. Try asking one of these questions:
        </p>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_QUESTIONS.map((question, i) => (
            <Button
              key={i}
              variant="outline"
              size="sm"
              onClick={() => onQuestionClick(question)}
              className="text-sm"
            >
              {question}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function UserMessage({ message }: { message: Message }) {
  return (
    <div className="flex justify-end gap-3 mb-4">
      <div className="max-w-[80%]">
        <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-3">
          <p className="text-sm leading-relaxed">{message.content}</p>
        </div>
        <p className="text-xs text-muted-foreground mt-1 text-right">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
        <User className="h-4 w-4 text-primary-foreground" />
      </div>
    </div>
  )
}

function AssistantMessage({ message }: { message: Message }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
        <Bot className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="max-w-[80%]">
        <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Confidence indicator */}
        {message.confidence !== undefined && (
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Confidence</span>
              <span className="font-medium">{Math.round(message.confidence * 100)}%</span>
            </div>
            <Progress value={message.confidence * 100} className="h-1.5" />
          </div>
        )}

        {/* Source citations */}
        {message.sources && message.sources.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-1.5">Sources:</p>
            <div className="flex flex-wrap gap-1.5">
              {message.sources.map((source, i) => (
                <Badge key={i} variant="secondary" className="text-xs font-normal">
                  <FileText className="h-3 w-3 mr-1" />
                  {source}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Related topics */}
        {message.related_topics && message.related_topics.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
              <Lightbulb className="h-3 w-3" />
              Related Topics:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {message.related_topics.map((topic, i) => (
                <Badge key={i} variant="outline" className="text-xs font-normal">
                  {topic}
                </Badge>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground mt-2">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  )
}

function LoadingMessage() {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
        <Bot className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="bg-muted rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Thinking...</span>
        </div>
      </div>
    </div>
  )
}

function ErrorMessage({ error }: { error: string }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center">
        <Bot className="h-4 w-4 text-destructive" />
      </div>
      <div className="max-w-[80%]">
        <div className="bg-destructive/10 border border-destructive/20 rounded-2xl rounded-tl-sm px-4 py-3">
          <p className="text-sm text-destructive">{error}</p>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return

    const trimmedInput = text.trim()
    setInput('')
    setError(null)

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmedInput,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])

    // Call agent
    setLoading(true)
    try {
      const result = await callAIAgent(trimmedInput, AGENT_ID)

      if (result.success && result.response.status === 'success') {
        const response = result.response as DocumentChatResponse

        // Add assistant message with all fields from response
        const assistantMessage: Message = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: response.result.answer || 'No answer provided',
          timestamp: new Date(),
          sources: response.result.sources || [],
          confidence: response.result.confidence,
          related_topics: response.result.related_topics || []
        }
        setMessages(prev => [...prev, assistantMessage])
      } else {
        // Handle error response
        const errorMsg = result.response.message || result.error || 'Failed to get response'
        setError(errorMsg)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const handleQuestionClick = (question: string) => {
    sendMessage(question)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Document Assistant</h1>
              <p className="text-sm text-muted-foreground">AI-powered document analysis</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main chat container */}
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="flex flex-col h-[calc(100vh-12rem)]">
          {/* Messages area */}
          <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <WelcomeCard onQuestionClick={handleQuestionClick} />
              )}

              {messages.map(message => (
                message.role === 'user' ? (
                  <UserMessage key={message.id} message={message} />
                ) : (
                  <AssistantMessage key={message.id} message={message} />
                )
              ))}

              {loading && <LoadingMessage />}
              {error && <ErrorMessage error={error} />}
            </div>
          </ScrollArea>

          {/* Input section */}
          <div className="pt-4 border-t bg-background">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about the document..."
                disabled={loading}
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={!input.trim() || loading}
                size="icon"
                className="flex-shrink-0"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Press Enter to send
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
