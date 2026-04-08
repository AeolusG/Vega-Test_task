<script setup lang="ts">
import { onMounted, ref, useTemplateRef, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'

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
import type { Coordinate } from 'ol/coordinate'

import 'ol/ol.css'

import { fromLonLat } from 'ol/proj.js'

import { useCoordinatesStore } from '@/stores/coordinates'

import { Speed } from '@/enums/flight'
import {
  DEFAULT_SPEED_KMH,
  MAP_CENTER_IN_ST_PETERSBURG,
  INITIAL_ANGLE,
} from '@/constants/flightSimulator'
import { FlightSimulator } from '@/classes/FlightSimulator'

const mapContainer = useTemplateRef('mapContainer')
const coordinatesStore = useCoordinatesStore()
const { routeInMeters, routeInDegrees } = storeToRefs(coordinatesStore)

const iconUrl = new URL('../assets/plane.png', import.meta.url).href
const speedOptions = Object.values(Speed)

const newMap = ref<Map | null>(null)
const flightSimulator = ref<FlightSimulator | null>(null)
const speedInput = ref(null)
const updatedSpeed = ref(null)
const speedMeasurement = ref(Speed.KILOMETERS_PER_HOUR)

const planeConfig = {
  opacity: 0,
}

function setPlaneMarkerStyle(rotation: number = 0) {
  return new Style({
    image: new Icon({
      src: iconUrl,
      anchor: [0.4, 0.6],
      scale: 0.6,
      rotation: rotation,
      anchorXUnits: 'fraction',
      anchorYUnits: 'fraction',
      opacity: planeConfig.opacity,
    }),
  })
}

async function initializeMap() {
  await coordinatesStore.getCoordinates()

  const initialCoordinate = routeInMeters.value[0] as Coordinate

  const pointFeatures = routeInMeters.value.map(
    (coord) => new Feature({ geometry: new Point(coord) }),
  )

  const pointStyle = new Style({
    image: new CircleStyle({
      radius: 6,
      fill: new Fill({ color: '#2196f3' }),
      stroke: new Stroke({ color: '#ffffff', width: 2 }),
    }),
  })
  const mainLine = new Feature({
    geometry: new LineString(routeInMeters.value),
  })

  mainLine.setStyle(
    new Style({
      stroke: new Stroke({
        color: '#2196f3',
        width: 2,
      }),
    }),
  )

  const planeMarker = new Feature({
    geometry: new Point(initialCoordinate),
  })

  planeMarker.setStyle(setPlaneMarkerStyle())

  pointFeatures.forEach((point) => point.setStyle(pointStyle))

  const vectorSource = new VectorSource({
    features: [mainLine, planeMarker, ...pointFeatures],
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
        center: fromLonLat(MAP_CENTER_IN_ST_PETERSBURG),
        maxZoom: 15,
        zoom: 11,
      }),
    })
  }

  const simulator = new FlightSimulator(
    routeInDegrees.value.map((coord) => [coord[0], coord[1]] as [number, number]),
    { speedKmh: DEFAULT_SPEED_KMH },
  )

  simulator.subscribeOnAnimation((position: Coordinate) => {
    const projected = fromLonLat(position)
    const geometry = planeMarker.getGeometry()

    mainLine.setStyle(
      new Style({
        stroke: new Stroke({
          color: '#0d497d',
          width: 2,
          lineDash: [10, 10],
        }),
      }),
    )

    planeConfig.opacity = 1

    if (geometry instanceof Point) {
      geometry.setCoordinates(projected)
    }
  })

  simulator.subscribeOnAngleChange((planeDirection: number) => {
    const angle = planeDirection - INITIAL_ANGLE

    const correctedAngle = ((angle % 360) + 360) % 360

    const rotation = (correctedAngle * Math.PI) / 180

    planeMarker.setStyle(setPlaneMarkerStyle(rotation))
  })

  flightSimulator.value = simulator
}

function startAnimation() {
  flightSimulator.value?.start()
}

function stopAnimation() {
  flightSimulator.value?.stop()
}

function updateSpeed() {
  updatedSpeed.value = speedInput.value
  if (updatedSpeed.value) {
    flightSimulator.value?.speedChange(updatedSpeed.value)
  }
}

onMounted(() => {
  initializeMap()
})

onUnmounted(() => {
  flightSimulator.value?.destroy()
})
</script>

<template>
  <div class="speed-info">
    <div class="btns">Скорость: {{ updatedSpeed }}{{ speedMeasurement }}</div>
    <input v-model.number="speedInput" @keyup.enter="updateSpeed" type="text" class="speed-input" />
    <select v-model="speedMeasurement" class="speed-select">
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
