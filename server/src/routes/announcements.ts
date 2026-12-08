import { Router } from 'express'
import type { PoolClient } from 'pg'
import pool from '../../db/pool'
import auth from '../middleware/auth'
import optionalAuth from '../middleware/optionalAuth'
import requireRole from '../middleware/roles'
import { ANNOUNCEMENT_SELECT, toAnnouncement, type AnnouncementQueryRow } from '../lib/mappers'
import { isInCity, int, text } from '../lib/validation'
import type { AnnouncementLocationRow, CategoryRow } from '../domain'
import type { Request } from 'express'

const router = Router()
const moderator = [auth, requireRole('moderator')]

interface LocationInput {
  address: string
  lat: number
  lng: number
}

function isStaff(req: Request): boolean {
  return req.user?.role === 'admin' || req.user?.role === 'moderator'
}

function parseDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null
  const date = new Date(String(value))
  return Number.isNaN(date.getTime()) ? null : date
}

function parseLocations(raw: unknown): LocationInput[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 50) return null

  const locations: LocationInput[] = []
  for (const item of raw) {
    const record = item as Record<string, unknown>
    const address = text(record.address, 300)
    const lat = Number(record.lat)
    const lng = Number(record.lng)
    if (address.length < 2 || !isInCity(lat, lng)) return null
    locations.push({ address, lat, lng })
  }
  return locations
}

async function loadLocations(ids: number[]): Promise<Map<number, AnnouncementLocationRow[]>> {
  const grouped = new Map<number, AnnouncementLocationRow[]>()
  if (!ids.length) return grouped

  const { rows } = await pool.query(
    'SELECT * FROM announcement_locations WHERE announcement_id = ANY($1::int[]) ORDER BY id',
    [ids],
  )
  for (const row of rows as AnnouncementLocationRow[]) {
    const list = grouped.get(row.announcement_id) ?? []
    list.push(row)
    grouped.set(row.announcement_id, list)
  }
  return grouped
}

async function loadAnnouncement(id: number) {
  const { rows } = await pool.query(`${ANNOUNCEMENT_SELECT} WHERE a.id = $1`, [id])
  const row = rows[0] as AnnouncementQueryRow | undefined
  if (!row) return null
  const locations = await loadLocations([id])
  return toAnnouncement(row, locations.get(id) ?? [])
}

async function saveLocations(
  client: PoolClient,
  announcementId: number,
  locations: LocationInput[],
) {
  await client.query('DELETE FROM announcement_locations WHERE announcement_id = $1', [announcementId])
  for (const location of locations) {
    await client.query(
      `INSERT INTO announcement_locations (announcement_id, address, latitude, longitude)
       VALUES ($1, $2, $3, $4)`,
      [announcementId, location.address, location.lat, location.lng],
    )
  }
}

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const includeInactive = isStaff(req) && String(req.query.includeInactive) === '1'
    const search = text(req.query.search, 100)
    const categoryId = int(req.query.categoryId)
    const params: unknown[] = []
    const where: string[] = []

    if (!includeInactive) where.push('a.is_active = true')

    if (categoryId) {
      params.push(categoryId)
      where.push(`a.category_id = $${params.length}`)
    }

    if (search) {
      params.push(`%${search}%`)
      const index = params.length
      where.push(`(
        a.title ILIKE $${index} OR a.description ILIKE $${index} OR a.affected_areas ILIKE $${index}
        OR EXISTS (
          SELECT 1 FROM announcement_locations al
          WHERE al.announcement_id = a.id AND al.address ILIKE $${index}
        )
      )`)
    }

    const filter = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const { rows } = await pool.query(
      `${ANNOUNCEMENT_SELECT} ${filter} ORDER BY a.starts_at DESC, a.id DESC`,
      params,
    )
    const list = rows as AnnouncementQueryRow[]
    const locations = await loadLocations(list.map((row) => row.id))
    res.json(list.map((row) => toAnnouncement(row, locations.get(row.id) ?? [])))
  } catch (err) {
    next(err)
  }
})

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const id = int(req.params.id)
    if (!id) return res.status(400).json({ error: 'Неверный идентификатор' })

    const announcement = await loadAnnouncement(id)
    if (!announcement) return res.status(404).json({ error: 'Объявление не найдено' })
    if (!announcement.isActive && !isStaff(req)) {
      return res.status(404).json({ error: 'Объявление не найдено' })
    }
    res.json(announcement)
  } catch (err) {
    next(err)
  }
})

router.post('/', ...moderator, async (req, res, next) => {
  try {
    const categoryId = int(req.body.categoryId)
    const title = text(req.body.title, 120)
    const description = text(req.body.description, 2000)
    const affectedAreas = text(req.body.affectedAreas, 500)
    const startsAt = parseDate(req.body.startsAt)
    const endsAt = parseDate(req.body.endsAt)
    const locations = parseLocations(req.body.locations)

    if (!categoryId) return res.status(400).json({ error: 'Выберите категорию' })
    if (title.length < 3) return res.status(400).json({ error: 'Заголовок от 3 символов' })
    if (description.length < 3) return res.status(400).json({ error: 'Текст объявления от 3 символов' })
    if (!startsAt) return res.status(400).json({ error: 'Укажите дату и время начала' })
    if (endsAt && endsAt <= startsAt) {
      return res.status(400).json({ error: 'Окончание должно быть позже начала' })
    }
    if (!locations) {
      return res.status(400).json({ error: 'Добавьте хотя бы одну точку с корректным адресом' })
    }

    const category = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId])
    const found = category.rows[0] as CategoryRow | undefined
    if (!found || found.scope !== 'announcement' || !found.is_active) {
      return res.status(400).json({ error: 'Категория объявлений недоступна' })
    }

    const client = await pool.connect()
    let id = 0
    try {
      await client.query('BEGIN')
      const inserted = await client.query(
        `INSERT INTO announcements
          (category_id, title, description, affected_areas, starts_at, ends_at, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [categoryId, title, description, affectedAreas, startsAt, endsAt, req.user!.id],
      )
      id = inserted.rows[0].id as number
      await saveLocations(client, id, locations)
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }

    const created = await loadAnnouncement(id)
    res.status(201).json(created)
  } catch (err) {
    next(err)
  }
})

router.patch('/:id', ...moderator, async (req, res, next) => {
  try {
    const id = int(req.params.id)
    if (!id) return res.status(400).json({ error: 'Неверный идентификатор' })

    const current = await loadAnnouncement(id)
    if (!current) return res.status(404).json({ error: 'Объявление не найдено' })

    const categoryId = req.body.categoryId !== undefined ? int(req.body.categoryId) : current.category.id
    const title = req.body.title !== undefined ? text(req.body.title, 120) : current.title
    const description =
      req.body.description !== undefined ? text(req.body.description, 2000) : current.description
    const affectedAreas =
      req.body.affectedAreas !== undefined ? text(req.body.affectedAreas, 500) : current.affectedAreas
    const startsAt =
      req.body.startsAt !== undefined ? parseDate(req.body.startsAt) : new Date(current.startsAt)
    const endsAt =
      req.body.endsAt !== undefined ? parseDate(req.body.endsAt) : current.endsAt ? new Date(current.endsAt) : null
    const locations =
      req.body.locations !== undefined
        ? parseLocations(req.body.locations)
        : current.locations.map((item) => ({ address: item.address, lat: item.lat, lng: item.lng }))

    if (!categoryId) return res.status(400).json({ error: 'Выберите категорию' })
    if (title.length < 3) return res.status(400).json({ error: 'Заголовок от 3 символов' })
    if (description.length < 3) return res.status(400).json({ error: 'Текст объявления от 3 символов' })
    if (!startsAt) return res.status(400).json({ error: 'Укажите дату и время начала' })
    if (endsAt && endsAt <= startsAt) {
      return res.status(400).json({ error: 'Окончание должно быть позже начала' })
    }
    if (!locations) {
      return res.status(400).json({ error: 'Добавьте хотя бы одну точку с корректным адресом' })
    }

    const category = await pool.query('SELECT * FROM categories WHERE id = $1', [categoryId])
    const found = category.rows[0] as CategoryRow | undefined
    if (!found || found.scope !== 'announcement' || !found.is_active) {
      return res.status(400).json({ error: 'Категория объявлений недоступна' })
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query(
        `UPDATE announcements
         SET category_id = $1, title = $2, description = $3, affected_areas = $4,
             starts_at = $5, ends_at = $6, updated_at = now()
         WHERE id = $7`,
        [categoryId, title, description, affectedAreas, startsAt, endsAt, id],
      )
      await saveLocations(client, id, locations)
      await client.query('COMMIT')
    } catch (err) {
      await client.query('ROLLBACK')
      throw err
    } finally {
      client.release()
    }

    const updated = await loadAnnouncement(id)
    res.json(updated)
  } catch (err) {
    next(err)
  }
})

router.post('/:id/activate', ...moderator, (req, res, next) => setActive(req, res, next, true))
router.post('/:id/deactivate', ...moderator, (req, res, next) => setActive(req, res, next, false))

async function setActive(req: any, res: any, next: any, active: boolean) {
  try {
    const id = int(req.params.id)
    if (!id) return res.status(400).json({ error: 'Неверный идентификатор' })

    const updated = await pool.query(
      'UPDATE announcements SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING id',
      [active, id],
    )
    if (!updated.rowCount) return res.status(404).json({ error: 'Объявление не найдено' })

    const announcement = await loadAnnouncement(id)
    res.json(announcement)
  } catch (err) {
    next(err)
  }
}

router.delete('/:id', ...moderator, async (req, res, next) => {
  try {
    const id = int(req.params.id)
    if (!id) return res.status(400).json({ error: 'Неверный идентификатор' })

    const deleted = await pool.query('DELETE FROM announcements WHERE id = $1', [id])
    if (!deleted.rowCount) return res.status(404).json({ error: 'Объявление не найдено' })
    res.status(204).end()
  } catch (err) {
    next(err)
  }
})

export default router
