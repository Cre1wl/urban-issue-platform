<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import View from 'ol/View'
import Point from 'ol/geom/Point'
import { createEmpty, extendCoordinate } from 'ol/extent'
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj'
import Icon from 'ol/style/Icon'
import Style from 'ol/style/Style'
import { createBasemapLayer, createPointLayer } from '../../map/layers'
import { locationMarkerSource } from '../../map/markers'
import { CITY_BOUNDS, CITY_CENTER, type Point as GeoPoint } from '../../core/constants/city'
import type { AnnouncementLocationPayload } from '../../core/models/Announcement'

const props = defineProps<{
  points: AnnouncementLocationPayload[]
}>()

const emit = defineEmits<{
  add: [point: GeoPoint]
  select: [index: number]
}>()

const target = useTemplateRef<HTMLElement>('map')
let map: Map | null = null
const layer = createPointLayer()
const source = layer.getSource()!

function sync() {
  source.clear()
  props.points.forEach((point, index) => {
    const feature = new Feature({
      geometry: new Point(fromLonLat([point.lng, point.lat])),
      index,
    })
    const marker = locationMarkerSource(index)
    feature.setStyle(
      new Style({
        image: new Icon({
          src: marker.src,
          anchor: marker.anchor,
          anchorXUnits: 'pixels',
          anchorYUnits: 'pixels',
        }),
        zIndex: 10 + index,
      }),
    )
    source.addFeature(feature)
  })
}

function fitPoints() {
  if (!map || !props.points.length) return
  const extent = createEmpty()
  for (const point of props.points) extendCoordinate(extent, fromLonLat([point.lng, point.lat]))
  map.getView().fit(extent, { padding: [36, 36, 36, 36], maxZoom: 15, duration: 260 })
}

onMounted(() => {
  if (!target.value) return
  map = new Map({
    target: target.value,
    layers: [createBasemapLayer(), layer],
    view: new View({
      center: fromLonLat(CITY_CENTER),
      zoom: 13,
      minZoom: 12,
      extent: transformExtent(
        [CITY_BOUNDS.minLng, CITY_BOUNDS.minLat, CITY_BOUNDS.maxLng, CITY_BOUNDS.maxLat],
        'EPSG:4326',
        'EPSG:3857',
      ),
    }),
  })

  map.on('singleclick', (event) => {
    const feature = map!.forEachFeatureAtPixel(event.pixel, (item) => item, { hitTolerance: 8 })
    if (feature) {
      emit('select', Number(feature.get('index')))
      return
    }
    const ll = toLonLat(event.coordinate)
    emit('add', { lat: ll[1], lng: ll[0] })
  })

  sync()
  fitPoints()
})

watch(
  () => props.points.map((point) => `${point.lat},${point.lng}`).join('|'),
  () => {
    sync()
    if (props.points.length === 0) {
      map?.getView().animate({ center: fromLonLat(CITY_CENTER), zoom: 13, duration: 200 })
    } else if (props.points.length === 1) {
      map?.getView().animate({
        center: fromLonLat([props.points[0].lng, props.points[0].lat]),
        zoom: 14,
        duration: 220,
      })
    }
  },
)

onBeforeUnmount(() => {
  map?.setTarget(undefined)
  map = null
})
</script>

<template>
  <div class="picker">
    <div ref="map" class="picker__map"></div>
    <div class="picker__hint">Кликните по карте, чтобы добавить точку</div>
    <button v-if="points.length" class="picker__fit" type="button" @click="fitPoints">
      Показать все
    </button>
  </div>
</template>

<style scoped>
.picker {
  position: relative;
  height: 260px;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
  background: var(--bg);
}

.picker__map {
  width: 100%;
  height: 100%;
}

.picker__map :deep(.ol-layer:first-child > canvas) {
  filter: brightness(1.3) saturate(1.4) contrast(1.1);
}

.picker__map :deep(.ol-zoom) {
  top: 10px;
  left: 10px;
  background: transparent;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border: 1px solid var(--border);
  border-radius: 6px;
  overflow: hidden;
}

.picker__map :deep(.ol-zoom button) {
  width: 28px;
  height: 28px;
  background: var(--surface);
  color: var(--text-dim);
  border: none;
  border-radius: 0;
}

.picker__map :deep(.ol-zoom button:hover) {
  background: var(--surface-3);
  color: var(--accent);
}

.picker__map :deep(.ol-attribution) {
  background: rgba(21, 21, 26, 0.8);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 1px 5px;
}

.picker__map :deep(.ol-attribution ul) {
  font-size: 9.5px;
  color: var(--text-muted);
}

.picker__map :deep(.ol-attribution a) {
  color: var(--text-dim);
  text-decoration: none;
}

.picker__hint {
  position: absolute;
  left: 10px;
  bottom: 10px;
  padding: 4px 9px;
  border-radius: 999px;
  background: rgba(21, 21, 26, 0.86);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 11px;
  pointer-events: none;
}

.picker__fit {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 5px 9px;
  border-radius: 6px;
  background: rgba(21, 21, 26, 0.9);
  border: 1px solid var(--border);
  color: var(--text-dim);
  font-size: 11px;
}

.picker__fit:hover {
  color: var(--accent);
  border-color: var(--border-strong);
}
</style>
