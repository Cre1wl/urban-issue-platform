import pool from '../../db/pool'

// Уведомление не создаётся, если получатель сам инициировал событие
export async function createNotification(
  userId: number,
  issueId: number | null,
  type: string,
  message: string,
  actorId: number | null = null,
): Promise<void> {
  if (!userId || userId === actorId) return
  await pool.query(
    `INSERT INTO notifications (user_id, issue_id, actor_id, type, message)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, issueId, actorId, type, message],
  )
}

export async function actorNickname(userId: number): Promise<string> {
  const { rows } = await pool.query('SELECT nickname FROM users WHERE id = $1', [userId])
  return (rows[0]?.nickname as string | undefined) ?? 'Пользователь'
}

// Голос можно отозвать — вместе с ним убирается и уведомление об этом голосе
export async function removeVoteNotification(
  userId: number,
  issueId: number,
  actorId: number,
): Promise<void> {
  await pool.query(
    `DELETE FROM notifications
     WHERE user_id = $1 AND issue_id = $2 AND actor_id = $3 AND type = 'vote'`,
    [userId, issueId, actorId],
  )
}
