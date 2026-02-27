import { Pool } from 'pg'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
})

export async function saveChunk({
  episodeId,
  content,
  embedding,
}: {
  episodeId: string
  content: string
  embedding: number[]
}) {
  const vectorStr = `[${embedding.join(',')}]`
  await pool.query(
    `INSERT INTO chunks (episode_id, content, embedding)
     VALUES ($1, $2, $3::vector)`,
    [episodeId, content, vectorStr]
  )
}

export async function retrieveChunks(
  queryEmbedding: number[],
  topK: number = 8,
  threshold: number = 0.3
): Promise<{ content: string; episodeId: string; similarity: number }[]> {
  const vectorStr = `[${queryEmbedding.join(',')}]`

  const { rows } = await pool.query(
    `SELECT
       content,
       episode_id,
       1 - (embedding <=> $1::vector) AS similarity
     FROM chunks
     WHERE 1 - (embedding <=> $1::vector) > $3
     ORDER BY embedding <=> $1::vector
     LIMIT $2`,
    [vectorStr, topK, threshold]
  )

  return rows.map(r => ({
    content: r.content,
    episodeId: r.episode_id,
    similarity: r.similarity,
  }))
}

export async function getMessages(userId: string) {
  const { rows } = await pool.query(
    `SELECT role, content FROM messages
     WHERE user_id = $1
     ORDER BY created_at ASC
     LIMIT 20`,
    [userId]
  )  
  return rows
}