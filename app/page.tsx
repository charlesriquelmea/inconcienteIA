'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import { ArrowUp, Bot, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

type Message = { role: 'user' | 'assistant'; content: string }

function getUserId(): string {
  let userId = localStorage.getItem('tor_user_id')
  if (!userId) {
    userId = crypto.randomUUID()
    localStorage.setItem('tor_user_id', userId)
  }
  return userId
}

export default function Chat() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mensajes, setMensajes] = useState<Message[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [userId, setUserId] = useState<string>('')

  useEffect(() => {
    const id = getUserId()
    setUserId(id)

    // Cargar historial desde Supabase
    fetch(`/api/history?userId=${id}`)
      .then(r => r.json())
      .then(data => {
        if (data.messages?.length > 0) {
          setMensajes(data.messages)
        }
      })

  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { role: 'user', content: input }
    const updatedMessages = [...mensajes, userMessage]
    setMensajes(updatedMessages)
    setInput('');
    setIsLoading(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensajes: updatedMessages, userId }),
      })

      const reader = response.body!.getReader()
      const decoder = new TextDecoder()
      let assistantContent = ''

      // Agregar mensaje vacío del asistente para ir llenando
      setMensajes(prev => [...prev, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter(l => l.trim())

        for (const line of lines) {
          // El Vercel AI SDK envía chunks con formato: 0:"texto"
          const rawLine = line.startsWith('data: ') ? line.slice(6) : line
          try {
            const parsed = JSON.parse(rawLine)
            if (parsed.type === 'text-delta' && parsed.delta) {
              assistantContent += parsed.delta
              setMensajes(prev => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                  role: 'assistant',
                  content: assistantContent
                }
                return updated
              })
            }
          } catch { }
        }
      }
    
    } catch (error) {
    console.error('Error:', error)
  } finally {
    setIsLoading(false)
  }
};

const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSubmit();
  }
};

return (
  <TooltipProvider>
    <div className="flex flex-col h-screen bg-background">

      {/* Header */}
      <header className="flex items-center justify-between px-4 h-14 border-b shrink-0">
        <div className="flex items-center gap-2">
          <Bot className="size-5" />
          <span className="font-semibold text-sm">AI Chatbot</span>
          <Badge variant="secondary" className="text-xs">Beta</Badge>
          <p className='text-sm text-muted-foreground'>Agente TOR-Prosperidad: by Podcast Jean Guillaume Salles</p>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {mensajes.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
            {mensajes.map((message, i) => (
              <div key={i} className="flex gap-3 group">

                <Avatar className="size-7 mt-0.5 shrink-0">
                  <AvatarFallback
                    className={cn(
                      'text-xs font-medium',
                      message.role === 'assistant'
                        ? 'bg-foreground text-background'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {message.role === 'user' ? 'U' : <Bot className="size-3.5" />}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {message.role === 'user' ? 'Tu' : 'Asistente'}
                  </p>
                  <div className="text-sm leading-relaxed text-foreground">
                    <p>{message.content}</p>
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3">
                <Avatar className="size-7 mt-0.5 shrink-0">
                  <AvatarFallback className="bg-foreground text-background text-xs">
                    <Bot className="size-3.5" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex items-center gap-1 pt-1">
                  {[0, 1, 2].map(i => (
                    <span
                      key={i}
                      className="size-1.5 rounded-full bg-muted-foreground/50 animate-bounce"
                      style={{ animationDelay: `${i * 150}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="shrink-0 border-t bg-background p-4">
        <form onSubmit={handleSubmit}
          className="max-w-3xl mx-auto space-y-2">
          <div className="relative flex items-end gap-2 rounded-xl 
            border bg-background shadow-sm px-4 py-3 focus-within:ring-1 focus-within:ring-ring">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Envia un mensaje..."
              rows={1}
              className="flex-1 resize-none border-0 p-0 shadow-none
                focus-visible:ring-0 text-sm min-h-6 max-h-50 leading-6"
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="submit"
                  size="icon"
                  disabled={!input.trim() || isLoading}
                  className="size-8 shrink-0 rounded-lg"
                >
                  <ArrowUp className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Send message</TooltipContent>
            </Tooltip>
          </div>
          <p className="text-xs text-center text-muted-foreground">
            Enter para enviar · Shift+Enter nueva linea
          </p>
        </form>
      </div>

    </div>
  </TooltipProvider>
);
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center
     min-h-[calc(100vh-14rem)] px-4 text-center">
      <div className="size-12 rounded-full bg-foreground text-background flex items-center justify-center mb-4">
        <Sparkles className="size-5" />
      </div>
      <h1 className="text-2xl font-semibold mb-2">Agente TOR-Prosperidad: by Podcast Jean Guillaume Salles</h1>
      <p className="text-sm text-muted-foreground mb-2">Acompañamiento terapéutico para detección de patrones inconscientes</p>
      <p className="text-sm text-muted-foreground mb-8">Estoy aqui para ayudar</p>

      <Separator className="mb-6 max-w-xs w-full" />
    </div>
  );
}