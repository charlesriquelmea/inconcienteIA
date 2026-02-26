import { Pool } from 'pg'

// Conexión reutilizable a PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false } // necesario para Supabase
})

// Guarda un chunk con su embedding en la base de datos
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

// Busca los chunks más similares a un vector dado
export async function retrieveChunks(
  queryEmbedding: number[],
  topK: number = 8
): Promise<{ content: string; episodeId: string; similarity: number }[]> {
  const vectorStr = `[${queryEmbedding.join(',')}]`

  const { rows } = await pool.query(
    `SELECT
       content,
       episode_id,
       1 - (embedding <=> $1::vector) AS similarity
     FROM chunks
     WHERE 1 - (embedding <=> $1::vector) > 0.3
     ORDER BY embedding <=> $1::vector
     LIMIT $2`,
    [vectorStr, topK]
  )

  return rows.map(r => ({
    content: r.content,
    episodeId: r.episode_id,
    similarity: r.similarity,
  }))
}
