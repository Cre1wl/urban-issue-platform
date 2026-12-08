import type { Category } from './Catalog'

export interface AnnouncementLocation {
  id: number
  address: string
  lat: number
  lng: number
}

export interface AnnouncementAuthor {
  id: number
  nickname: string | null
  avatar: string | null
}

export interface Announcement {
  id: number
  title: string
  description: string
  affectedAreas: string
  startsAt: string
  endsAt: string | null
  isActive: boolean
  category: Category
  locations: AnnouncementLocation[]
  author: AnnouncementAuthor | null
  createdAt: string
  updatedAt: string
}

export interface AnnouncementFilters {
  search: string
  categoryId: number | null
}

export interface AnnouncementLocationPayload {
  address: string
  lat: number
  lng: number
}

export interface AnnouncementPayload {
  categoryId: number
  title: string
  description: string
  affectedAreas: string
  startsAt: string
  endsAt: string | null
  locations: AnnouncementLocationPayload[]
}

export interface AnnouncementQuery extends AnnouncementFilters {
  includeInactive?: boolean
}
