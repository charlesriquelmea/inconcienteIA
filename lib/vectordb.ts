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
     ORDER BY embedding <=> $1::vector > 0.3
     LIMIT $2`,
    [vectorStr, topK]
  )

  return rows.map(r => ({
    content: r.content,
    episodeId: r.episode_id,
    similarity: r.similarity,
  }))
}

// Guardar un mensaje
export async function saveMessage({
  userId, role, content
}: {
  userId: string
  role: string
  content: string
}) {
  await pool.query(
    `INSERT INTO messages (user_id, role, content) VALUES ($1, $2, $3)`,
    [userId, role, content]
  )
}

// Recuperar historial de un usuario (últimos 20 mensajes)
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

// Obtener o crear perfil del usuario
export async function getOrCreateProfile(userId: string) {
  const { rows } = await pool.query(
    `SELECT * FROM user_profiles WHERE user_id = $1`,
    [userId]
  )
  if (rows.length > 0) return rows[0]

  await pool.query(
    `INSERT INTO user_profiles (user_id) VALUES ($1)`,
    [userId]
  )
  return { user_id: userId, name: null, patterns_worked: [], notes: null }
}

// Actualizar perfil
export async function updateProfile(userId: string, updates: {
  name?: string
  patterns_worked?: string[]
  notes?: string
}) {
  await pool.query(
    `UPDATE user_profiles SET
      name = COALESCE($2, name),
      patterns_worked = COALESCE($3, patterns_worked),
      notes = COALESCE($4, notes),
      last_session = NOW()
     WHERE user_id = $1`,
    [userId, updates.name, updates.patterns_worked, updates.notes]
  )
}