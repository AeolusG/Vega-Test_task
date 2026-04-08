import { along, length, lineString, bearing } from '@turf/turf'

type PositionUpdateCallback = (position: [number, number]) => void
type AngleChangeCallback = (bearing: number) => void

export type FlightSimulatorOptions = {
  speedKmh?: number
}

export class FlightSimulator {
  private route: [number, number][]
  private routeLine: ReturnType<typeof lineString>
  private speedKmh: number
  private totalKilometers: number
  private traveledKilometers: number
  private lastTimestamp: number | null
  private onPositionUpdate: PositionUpdateCallback | null
  private onAngleChange: AngleChangeCallback | null
  private animationFrameId: number | null

  constructor(route: [number, number][], options: FlightSimulatorOptions = {}) {
    this.route = route
    this.routeLine = lineString(this.route)
    this.speedKmh = options.speedKmh ?? 300
    this.totalKilometers = length(this.routeLine, { units: 'kilometers' })

    this.traveledKilometers = 0
    this.animationFrameId = null
    this.lastTimestamp = null
    this.onPositionUpdate = null
    this.onAngleChange = null
  }
    private animation(timestamp: number): void {
    const deltaMs = Math.max(0, timestamp - (this.lastTimestamp || timestamp))
    const deltaSeconds = deltaMs / 1000
    const distanceKm = (this.speedKmh / 3600) * deltaSeconds

    this.lastTimestamp = timestamp
    this.traveledKilometers = Math.min(this.totalKilometers, this.traveledKilometers + distanceKm)

    const pointFeature = along(this.routeLine, this.traveledKilometers, { units: 'kilometers' })
    const coordinates = pointFeature.geometry?.coordinates as [number, number]

    const markerDirection = this.getMarkerDirection()

    if (this.traveledKilometers >= this.totalKilometers) {
      this.traveledKilometers = this.totalKilometers
      this.stop()
      return
    }

    this.animationFrameId = requestAnimationFrame(this.animation.bind(this))

    this.trackСallbacks(coordinates, markerDirection)

  }

  subscribeOnAnimation(callback: PositionUpdateCallback): void {
    this.onPositionUpdate = callback
  }

  subscribeOnAngleChange(callback: AngleChangeCallback): void {
    this.onAngleChange = callback
  }

  trackСallbacks(position: [number, number], bearing: number) {
    if (this.onPositionUpdate) {
      this.onPositionUpdate(position)
    }
    if (this.onAngleChange) {
      this.onAngleChange(bearing)
    }
  }

  start(): void {
    if (this.animationFrameId !== null) {
      return
    }

    this.lastTimestamp = Date.now()
    this.animationFrameId = requestAnimationFrame(this.animation.bind(this))
  }

  stop(): void {    
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId)
      this.animationFrameId = null
    }
    this.lastTimestamp = null
  }

  getTraveledDistance(): number {
    return this.traveledKilometers
  }

  getMarkerDirection(): number {
     const point1 = along(this.routeLine, Math.max(0, this.traveledKilometers - 0.01), {
      units: 'kilometers',
    })

    const point2 = along(
      this.routeLine,
      Math.min(this.totalKilometers, this.traveledKilometers + 0.01),
      {
        units: 'kilometers', 
      },
    )

    const from = point1.geometry.coordinates
    const to = point2.geometry.coordinates

    const getMarkerDirection = bearing(from, to)
    return getMarkerDirection
  }

}
