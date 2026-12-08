import Feature from 'ol/Feature'
import Map from 'ol/Map'
import Overlay from 'ol/Overlay'
import View from 'ol/View'
import Point from 'ol/geom/Point'
import { createEmpty, extendCoordinate } from 'ol/extent'
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj'
import Icon from 'ol/style/Icon'
import Style from 'ol/style/Style'
import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { createAnnouncementsLayer, createBasemapLayer, createPointLayer } from '../map/layers'
import { announcementMarkerSource, focusedLocationMarkerSource } from '../map/markers'
import { CITY_BOUNDS, CITY_CENTER, formatPoint, type Point as GeoPoint } from '../core/constants/city'
import type { Announcement, AnnouncementLocation } from '../core/models/Announcement'

const INITIAL_ZOOM = 13
const MIN_ZOOM = 12
const HIT_TOLERANCE = 10

interface FocusedLocation {
  index: number
  address: string
  color: string
}

interface AnnouncementsMapOptions {
  target: Ref<HTMLElement | null>
  popupEl: Ref<HTMLElement | null>
  focusLabelEl: Ref<HTMLElement | null>
  announcements: Ref<Announcement[]>
  selectedId: Ref<number | null>
  onSelect: (id: number | null) => void
  onOpen: (announcement: Announcement, location: AnnouncementLocation) => void
  onFocusLocation: (location: FocusedLocation | null) => void
}

function createCityView(): View {
  return new View({
    center: fromLonLat(CITY_CENTER),
    zoom: INITIAL_ZOOM,
    minZoom: MIN_ZOOM,
    extent: transformExtent(
      [CITY_BOUNDS.minLng, CITY_BOUNDS.minLat, CITY_BOUNDS.maxLng, CITY_BOUNDS.maxLat],
      'EPSG:4326',
      'EPSG:3857',
    ),
  })
}

export function useAnnouncementsMap(options: AnnouncementsMapOptions) {
  const cursor = ref('')
  const hovered = ref(false)

  let map: Map | null = null
  let overlay: Overlay | null = null
  let focusOverlay: Overlay | null = null
  const layer = createAnnouncementsLayer()
  const focusLayer = createPointLayer()
  const pointLayer = createPointLayer()
  const source = layer.getSource()!
  const focusSource = focusLayer.getSource()!

  function featureStyle(feature: Feature): Style | undefined {
    const announcement = feature.get('announcement') as Announcement | undefined
    if (!announcement) return undefined
    const selected = announcement.id === options.selectedId.value
    const marker = announcementMarkerSource(announcement.category, selected)
    return new Style({
      image: new Icon({
        src: marker.src,
        anchor: marker.anchor,
        anchorXUnits: 'pixels',
        anchorYUnits: 'pixels',
      }),
      zIndex: selected ? 100 : 10,
    })
  }

  function syncAnnouncements() {
    source.clear()
    for (const announcement of options.announcements.value) {
      for (const location of announcement.locations) {
        const feature = new Feature({
          geometry: new Point(fromLonLat([location.lng, location.lat])),
          announcement,
          location,
        })
        feature.setId(`${announcement.id}:${location.id}`)
        source.addFeature(feature)
      }
    }
    layer.changed()
  }

  function refreshStyles() {
    layer.changed()
  }

  function focusSelected() {
    if (!map) return
    const id = options.selectedId.value
    const announcement = options.announcements.value.find((item) => item.id === id)
    if (!announcement || !announcement.locations.length) return

    const extent = createEmpty()
    for (const location of announcement.locations) {
      const coordinate = fromLonLat([location.lng, location.lat])
      if (!Number.isFinite(coordinate[0]) || !Number.isFinite(coordinate[1])) continue
      extendCoordinate(extent, coordinate)
    }
    if (!Number.isFinite(extent[0]) || !Number.isFinite(extent[1])) return

    map.getView().fit(extent, {
      padding: [90, 90, 90, 90],
      maxZoom: 15,
      duration: 320,
    })
  }

  function clearFocus() {
    focusSource.clear()
    focusOverlay?.setPosition(undefined)
    options.onFocusLocation(null)
  }

  function focusLocation(announcementId: number, index: number) {
    if (!map) return
    const announcement = options.announcements.value.find((item) => item.id === announcementId)
    const location = announcement?.locations[index]
    if (!announcement || !location) return

    const coordinate = fromLonLat([location.lng, location.lat])

    // Отдельная крупная метка поверх обычных ромбов: видно, какая именно точка выбрана
    focusSource.clear()
    const feature = new Feature({ geometry: new Point(coordinate) })
    const marker = focusedLocationMarkerSource(announcement.category, index)
    feature.setStyle(
      new Style({
        image: new Icon({
          src: marker.src,
          anchor: marker.anchor,
          anchorXUnits: 'pixels',
          anchorYUnits: 'pixels',
        }),
        zIndex: 300,
      }),
    )
    focusSource.addFeature(feature)
    focusOverlay?.setPosition(coordinate)
    options.onFocusLocation({
      index,
      address: location.address,
      color: announcement.category.color,
    })

    map.getView().animate({
      center: coordinate,
      zoom: 15.5,
      duration: 320,
    })
  }

  function hidePopup() {
    overlay?.setPosition(undefined)
  }

  function openPopup(feature: Feature) {
    const announcement = feature.get('announcement') as Announcement | undefined
    const location = feature.get('location') as AnnouncementLocation | undefined
    const geometry = feature.getGeometry() as Point | undefined
    if (!announcement || !location || !geometry || !overlay) return
    overlay.setPosition(geometry.getCoordinates())
    options.onOpen(announcement, location)
  }

  onMounted(() => {
    if (!options.target.value) return

    map = new Map({
      target: options.target.value,
      layers: [createBasemapLayer(), layer, focusLayer, pointLayer],
      view: createCityView(),
    })
    layer.setStyle((feature) => featureStyle(feature as Feature))

    if (options.popupEl.value) {
      overlay = new Overlay({
        element: options.popupEl.value,
        positioning: 'bottom-center',
        offset: [0, -16],
        stopEvent: true,
        autoPan: { animation: { duration: 180 }, margin: 24 },
      })
      map.addOverlay(overlay)
    }

    if (options.focusLabelEl.value) {
      focusOverlay = new Overlay({
        element: options.focusLabelEl.value,
        positioning: 'bottom-center',
        offset: [0, -28],
        stopEvent: false,
      })
      map.addOverlay(focusOverlay)
    }

    syncAnnouncements()

    map.on('pointermove', (event) => {
      if (event.dragging) return
      const ll = toLonLat(event.coordinate)
      cursor.value = formatPoint({ lat: ll[1], lng: ll[0] })
      const feature = map!.forEachFeatureAtPixel(event.pixel, (item) => item, {
        hitTolerance: HIT_TOLERANCE,
        layerFilter: (item) => item !== focusLayer,
      })
      hovered.value = Boolean(feature)
    })

    map.on('singleclick', (event) => {
      const feature = map!.forEachFeatureAtPixel(event.pixel, (item) => item, {
        hitTolerance: HIT_TOLERANCE,
        layerFilter: (item) => item !== focusLayer,
      })
      if (feature) {
        const announcement = feature.get('announcement') as Announcement | undefined
        if (announcement) options.onSelect(announcement.id)
        openPopup(feature as Feature)
      } else {
        hidePopup()
        options.onSelect(null)
      }
    })
  })

  watch(options.announcements, syncAnnouncements)
  watch(options.selectedId, () => {
    clearFocus()
    refreshStyles()
    focusSelected()
  })

  watch(
    [hovered],
    ([isHovered]) => {
      const element = map?.getTargetElement()
      if (element) element.style.cursor = isHovered ? 'pointer' : ''
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    hidePopup()
    focusSource.clear()
    map?.setTarget(undefined)
    map = null
    overlay = null
    focusOverlay = null
  })

  return { cursor, hidePopup, focusLocation, clearFocus }
}
