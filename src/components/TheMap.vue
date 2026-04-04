<script setup lang="ts">
import Map from 'ol/Map'
import OSM from 'ol/source/OSM.js'
import TileLayer from 'ol/layer/Tile.js'
import View from 'ol/View.js'
import Feature from 'ol/Feature'
import LineString from 'ol/geom/LineString'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { Stroke, Style } from 'ol/style'
import Point from 'ol/geom/Point'
import Fill from 'ol/style/Fill'
import Icon from 'ol/style/Icon'
import CircleStyle from 'ol/style/Circle'

import 'ol/ol.css'

import { fromLonLat } from 'ol/proj.js'

import { onMounted, ref, useTemplateRef } from 'vue'

import { useCoordinateStore } from '@/stores/coordinate'
import { storeToRefs } from 'pinia'
import { Speed } from '@/enums/flight'

const mapContainer = useTemplateRef('mapContainer')
const coordinateStore = useCoordinateStore()
const { coordinates } = storeToRefs(coordinateStore)
const iconUrl = new URL('../assets/plane.png', import.meta.url).href
const speedOptions = Object.values(Speed)

const newMap = ref()

const lineFeature = null
// let markerFeature = null
let animationFrameId = null
let animationStartTime = 0
const duration = 5000

const isAnimating = ref(false)
const fraction = ref(0)

// function updateMarkerPosition(fractionValue) {
//   if (!lineFeature || !markerFeature.value) return
//   const geometry = lineFeature.getGeometry()
//   const coord = geometry.getCoordinateAt(fractionValue)
//   markerFeature.value.getGeometry().setCoordinates(coord)
// }

function animate(currentTime) {
  if (!isAnimating.value) return

  const elapsed = currentTime - animationStartTime
  const newFraction = Math.min(1, elapsed / duration)

  if (newFraction >= 1) {
    fraction.value = 1
    updateMarkerPosition(1)
    stopAnimation()
    return
  }

  fraction.value = newFraction
  updateMarkerPosition(newFraction)

  animationFrameId = requestAnimationFrame(animate)
}

function startAnimation() {
  console.log('START')

  if (isAnimating.value) return
  if (fraction.value >= 1) {
    resetAnimation()
  }
  isAnimating.value = true
  animationStartTime = performance.now() - fraction.value * duration
  animationFrameId = requestAnimationFrame(animate)
}

function stopAnimation() {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
  isAnimating.value = false
}

function resetAnimation() {
  stopAnimation()
  fraction.value = 0
  updateMarkerPosition(0)
}

async function init() {
  await coordinateStore.getCoordinates()

  const lineFeature = new Feature({
    geometry: new LineString(coordinates.value),
  })

  const pointFeatures = coordinates.value.map((coord) => {
    return new Feature({
      geometry: new Point(coord),
    })
  })

  const pointStyle = new Style({
    image: new CircleStyle({
      radius: 6,
      fill: new Fill({ color: '#2196f3' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 }),
    }),
  })
  console.log('AKSLAKSLAKSLAKSLAKSLAKSLAKSLAKSLAKSL', coordinates.value)

  const markerFeature = new Feature({
    geometry: new Point(coordinates.value[0]),
  })
  const dx = coordinates.value[1][0] - coordinates.value[0][0]
  const dy = coordinates.value[0][1] - coordinates.value[1][1]
  const rotation = Math.atan2(dx, -dy)
  markerFeature.setStyle(
    new Style({
      image: new Icon({
        src: iconUrl,
        anchor: [0.4, 0.6],
        scale: 0.6,
        rotation: rotation,
        anchorXUnits: 'fraction',
        anchorYUnits: 'fraction',
      }),
    }),
  )

  pointFeatures.forEach((point) => point.setStyle(pointStyle))

  pointFeatures.forEach((point) => point.setStyle(pointStyle))
  const strokeStyle = new Style({
    stroke: new Stroke({
      color: '#2196f3',
      width: 4,
    }),
  })
  lineFeature.setStyle(strokeStyle)

  const vectorSource = new VectorSource({
    features: [lineFeature, markerFeature, ...pointFeatures],
  })

  const vectorLayer = new VectorLayer({
    source: vectorSource,
  })
  if (mapContainer.value) {
    newMap.value = new Map({
      target: mapContainer.value,
      layers: [
        new TileLayer({
          source: new OSM(),
        }),
        vectorLayer,
      ],
      view: new View({
        center: fromLonLat([30.3158, 59.9391]),
        maxZoom: 15,
        zoom: 11,
      }),
    })
  }
}

onMounted(() => {
  init()
})
</script>

<template>
  <div class="speed-info">
    <div @click="coordinateStore.getCoordinates" class="btns">Скорость</div>
    <input type="text" class="speed-input" />
    <select class="speed-select">
      <option class="option" v-for="speed in speedOptions" :key="speed" :value="speed">
        {{ speed }}
      </option>
    </select>
    <button @click="stopAnimation" class="btns">
      <svg
        width="20px"
        height="20px"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M20 20L4 4.00003M20 4L4.00002 20"
          stroke="#ffffff"
          stroke-width="2"
          stroke-linecap="round"
        />
      </svg>
    </button>
    <button class="btns" @click="startAnimation">
      <svg
        width="20px"
        height="20px"
        viewBox="0 0 48 48"
        version="1"
        xmlns="http://www.w3.org/2000/svg"
        enable-background="new 0 0 48 48"
      >
        <polygon fill="#ffffff" points="40.6,12.1 17,35.7 7.4,26.1 4.6,29 17,41.3 43.4,14.9" />
      </svg>
    </button>
    <button>
      <img src="../assets/plane.png" alt="Reset" width="20px" height="20px" />
    </button>
  </div>
  <div ref="mapContainer" class="map-container"></div>
</template>

<style>
.speed-info {
  position: absolute;
  z-index: 1;
  top: 10px;
  left: 50px;
  display: flex;
  background: black;
}
.btns {
  padding: 5px 10px;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  background: none;
}

.option {
  background: black;
}
.speed-input {
  border: none;
  background-image: none;
  background-color: transparent;
  -webkit-box-shadow: none;
  -moz-box-shadow: none;
  box-shadow: none;
  outline: none;
  padding: 0;
  margin: 0;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  width: 50px;
  input {
    border-bottom: solid 1px white;
  }
}
.speed-input:focus-visible {
  background: none;
  color: white;
  border-bottom: solid 1px white;
  border-style: none;
}

.speed-select {
  background: transparent;
  color: white;
  border: none;
  outline: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
}

.map-container {
  width: 100vw;
  height: 100vh;
}

.ol-control button {
  background-color: black;
  opacity: 0.2;
  width: 25px;
  height: 25px;
  cursor: pointer;
}
.ol-zoom-in {
  color: white;
  font-size: 20px;
  line-height: 1.5em;
}

.ol-zoom-out {
  color: white;
  font-size: 20px;
  line-height: 1.5em;
}
</style>
