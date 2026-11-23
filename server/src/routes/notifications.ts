import { Router } from 'express'
import pool from '../../db/pool'
import auth from '../middleware/auth'
import { toNotification } from '../lib/mappers'
import { int } from '../lib/validation'
import type { NotificationRow } from '../domain'

const router = Router()
const LIMIT = 50

router.get('/', auth, async (req, res, next) => {
  try {
    const [list, counter] = await Promise.all([
      pool.query(
        `SELECT n.*, u.nickname AS actor_nickname, u.avatar AS actor_avatar
         FROM notifications n
         LEFT JOIN users u ON u.id = n.actor_id
         WHERE n.user_id = $1
         ORDER BY n.created_at DESC
         LIMIT $2`,
        [req.user!.id, LIMIT],
      ),
      pool.query(
        'SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND NOT is_read',
        [req.user!.id],
      ),
    ])

    res.json({
      items: list.rows.map((row) => toNotification(row as NotificationRow)),
      unread: counter.rows[0].unread as number,
    })
  } catch (err) {
    next(err)
  }
})

router.post('/read-all', auth, async (req, res, next) => {
  try {
    await pool.query('UPDATE notifications SET is_read = true WHERE user_id = $1 AND NOT is_read', [
      req.user!.id,
    ])
    res.json({ unread: 0 })
  } catch (err) {
    next(err)
  }
})

router.post('/:id/read', auth, async (req, res, next) => {
  try {
    const id = int(req.params.id)
    if (!id) return res.status(400).json({ error: 'Неверный идентификатор' })

    await pool.query('UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2', [
      id,
      req.user!.id,
    ])
    const counter = await pool.query(
      'SELECT COUNT(*)::int AS unread FROM notifications WHERE user_id = $1 AND NOT is_read',
      [req.user!.id],
    )
    res.json({ unread: counter.rows[0].unread as number })
  } catch (err) {
    next(err)
  }
})

export default router
