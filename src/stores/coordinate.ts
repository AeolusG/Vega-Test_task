import { ref } from 'vue'
import { defineStore } from 'pinia'
import router from '@/api/Api.js'

import { fromLonLat } from 'ol/proj.js'

export const useCoordinateStore = defineStore('coordinateStore', () => {
  const coordinates = ref<number[] | null>(null)

  async function getCoordinates() {
    const newApi = router

    const routeWithCoordinates = await newApi.getRoute()

    coordinates.value = routeWithCoordinates
      .map((coordinate) => {
        const coordinateDegrees = Object.values(coordinate).reverse()
        return coordinateDegrees
      })
      .map((degree) => fromLonLat(degree))
    console.log(coordinates.value)
  }

  return { coordinates, getCoordinates }
})
