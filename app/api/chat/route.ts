import { SYSTEM_PROMPT } from '@/lib/systemPrompt';
import { streamText, UIMessage, convertToModelMessages } from 'ai';
import { openai } from '@ai-sdk/openai'
import { retrieveChunks } from '@/lib/vectordb';
import { createEmbedding } from '@/lib/embeddings';

export async function POST(req: Request) {
    const { messages }: { messages: UIMessage[] } = await req.json();




    const result = streamText({
        model: openai('gpt-4.1-mini'),
        system: SYSTEM_PROMPT,
        messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
}