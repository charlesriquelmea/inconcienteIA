import { getMessages } from "@/lib/vectordb"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const userId = searchParams.get('userId')

  if (!userId) {
    return Response.json({ messages: [] })
  }

  const messages = await getMessages(userId)
  return Response.json({ messages })
}