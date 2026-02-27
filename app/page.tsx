/* 'use client';

import { useChat } from '@ai-sdk/react';
import { useState } from 'react';

export default function Chat() {
  const [input, setInput] = useState('');
  const { messages, sendMessage } = useChat();

  return (
    <div className="flex flex-col w-full max-w-md py-24 mx-auto stretch">
      {messages.map(message => (
        <div key={message.id} className="whitespace-pre-wrap">
          {message.role === 'user' ? 'User: ' : 'AI: '}
          {message.parts.map((part, i) => {
            switch (part.type) {
              case 'text':
                return <div key={`${message.id}-${i}`}>{part.text}</div>;
            }
          })}
        </div>
      ))}

      <form
        onSubmit={e => {
          e.preventDefault();
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input
          className="fixed dark:bg-zinc-900 bottom-0 w-full max-w-md
          p-2 mb-8 border border-zinc-300 dark:border-zinc-800 rounded shadow-xl"
          value={input}
          placeholder="Say something..."
          onChange={e => setInput(e.currentTarget.value)}
        />
      </form>
    </div>
  );
} */

'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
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

export default function Chat() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, status } = useChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isLoading = status === 'streaming' || status === 'submitted';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };
chatbot-nine-alpha-62.vercel.app
  const handleSuggestion = (text: string) => {
    sendMessage({ text });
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
          </div>
        </header>

        {/* Messages */}
        <ScrollArea className="flex-1">
          {messages.length === 0 ? (
            <EmptyState/>
          ) : (
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
              {messages.map(message => (
                <div key={message.id} className="flex gap-3 group">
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
                      {message.parts.map((part, i) => {
                        if (part.type === 'text') {
                          return (
                            <p key={`${message.id}-${i}`} className="whitespace-pre-wrap">
                              {part.text}
                            </p>
                          );
                        }
                        return null;
                      })}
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
        </ScrollArea>

        {/* Input */}
        <div className="shrink-0 border-t bg-background p-4">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-2">
            <div className="relative flex items-end gap-2 rounded-xl border bg-background shadow-sm px-4 py-3 focus-within:ring-1 focus-within:ring-ring">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Envia un mensaje..."
                rows={1}
                className="flex-1 resize-none border-0 p-0 shadow-none focus-visible:ring-0 text-sm min-h-[24px] max-h-[200px] leading-6"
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
      <h1 className="text-2xl font-semibold mb-2">¿Que temas personales quiere tratar hoy?</h1>
      <p className="text-sm text-muted-foreground mb-8">Estoy aqui para ayudar</p>

      <Separator className="mb-6 max-w-xs w-full" />
    </div>
  );
}