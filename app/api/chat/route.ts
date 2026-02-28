import { SYSTEM_PROMPT, buildOrchestratorPrompt } from '@/lib/systemPrompt';
import { streamText} from 'ai';
import { openai } from '@ai-sdk/openai';
import { retrieveChunks, saveMessage } from '@/lib/vectordb';

export async function POST(req: Request) {
  const body = await req.json();
  const { mensajes, userId }: { mensajes: { role: string, content: string }[], userId: string } = body;
  
  // 1. Obtener el último mensaje del usuario
  const lastUserMessage = mensajes
    ?.filter(m => m.role === 'user')
    .at(-1);  

  // 2. Guardar mensaje del usuario en Supabase
  if (userId && lastUserMessage) {
    try {
      await saveMessage({ userId, role: 'user', content: lastUserMessage.content });
    } catch (err) {
      console.error('[DB] ❌ Error guardando mensaje usuario:', err);
    }
  }

  let systemMessage = SYSTEM_PROMPT;

  if (lastUserMessage!.content!) {
    try {
      const embeddingResponse = await openai.embedding('text-embedding-3-small').doEmbed({
        values: [lastUserMessage!.content],
      });
      const queryEmbedding = embeddingResponse.embeddings[0];
      const chunks = await retrieveChunks(queryEmbedding, 8, 0.3);

      if (chunks.length > 0) {
        systemMessage = buildOrchestratorPrompt(chunks, lastUserMessage!.content!);
      }
    } catch (err) {
      console.error('[RAG] ❌ Error:', err);
    }
  }

  // Convert mensajes to the format streamText expects
  const formattedMessages = mensajes.map(m => ({
    role: m.role as 'user' | 'assistant',
    content: m.content,
  }));

  const result = streamText({
    model: openai('gpt-4.1-mini'),
    system: systemMessage,
    messages: formattedMessages,
    onFinish: async ({ text }) => {
      if (userId) {
        try {
          await saveMessage({ userId, role: 'assistant', content: text });
        } catch (err) {
          console.error('[DB] ❌ Error guardando respuesta asistente:', err);
        }
      }
    }
  });
  return result.toUIMessageStreamResponse();
}