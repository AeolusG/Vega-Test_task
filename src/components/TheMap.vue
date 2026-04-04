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

import 'ol/ol.css'

import { fromLonLat } from 'ol/proj.js'

import { onMounted, ref, useTemplateRef } from 'vue'

import { useCoordinateStore } from '@/stores/coordinate'
import { storeToRefs } from 'pinia'
import { Speed } from '@/enums/flight'

const mapContainer = useTemplateRef('mapContainer')
const coordinateStore = useCoordinateStore()
const { coordinates } = storeToRefs(coordinateStore)

const speedOptions = Object.values(Speed)

const newMap = ref()

// вынести в стор

async function init() {
  await coordinateStore.getCoordinates()

  const lineFeature = new Feature({
    geometry: new LineString(coordinates.value),
  })

  const strokeStyle = new Style({
    stroke: new Stroke({
      color: '#2196f3',
      width: 4,
    }),
  })
  lineFeature.setStyle(strokeStyle)

  const vectorSource = new VectorSource({
    features: [lineFeature],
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
    <button class="btns">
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
    <button class="btns">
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
  </div>
  {{ coordinates }}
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
