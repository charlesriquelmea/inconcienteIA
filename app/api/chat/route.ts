import { SYSTEM_PROMPT, buildOrchestratorPrompt } from '@/lib/systemPrompt';
import { streamText, UIMessage, convertToModelMessages } from 'ai';
import { openai } from '@ai-sdk/openai';
import { retrieveChunks } from '@/lib/vectordb';

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  // 1. Obtener el último mensaje del usuario
  const lastUserMessage = messages
    .filter(m => m.role === 'user')
    .at(-1);

  const userText =
    lastUserMessage?.parts
      ?.filter((p: any) => p.type === 'text')
      .map((p: any) => p.text)
      .join(' ') ?? '';

  let systemMessage = SYSTEM_PROMPT;

  if (userText) {
    try {

      const embeddingResponse = await openai.embedding('text-embedding-3-small').doEmbed({
        values: [userText],
      });
      const queryEmbedding = embeddingResponse.embeddings[0];

      const chunks = await retrieveChunks(queryEmbedding, 8, 0.3);
      

      if (chunks.length > 0) {
        /* console.log(chunks); Observar los chunks que recibe */
        systemMessage = buildOrchestratorPrompt(chunks, userText);
      }
    } catch (err) {
      console.error('[RAG] ❌ Error:', err);
    }
  }

  const result = streamText({
    model: openai('gpt-4.1-mini'),
    system: systemMessage,
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse();
}