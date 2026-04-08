import { ref } from 'vue'
import { defineStore } from 'pinia'
import router from '@/api/Api.js'
import { fromLonLat } from 'ol/proj.js'

import type { Coordinate } from 'ol/coordinate'

export const useCoordinatesStore = defineStore('coordinatesStore', () => {
  const routeInMeters = ref<Coordinate[]>([])
  const routeInDegrees = ref<Coordinate[]>([])

  async function getCoordinates() {
    try {
      const routeWithCoordinates = await router.getRoute()

      routeInDegrees.value = routeWithCoordinates.map((coordinate) => [
        coordinate.lon,
        coordinate.lat,
      ])

      routeInMeters.value = routeInDegrees.value.map((coordinate) => fromLonLat(coordinate))
    } catch (error) {
      console.error('Не удалось получить координаты:', error)
    }
  }

  return { routeInMeters, routeInDegrees, getCoordinates }
})
