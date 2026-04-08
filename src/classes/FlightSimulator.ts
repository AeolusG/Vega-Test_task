import { along, length, lineString, bearing } from '@turf/turf'

type PositionUpdateCallback = (position: [number, number]) => void
type AngleChangeCallback = (bearing: number) => void

export type FlightSimulatorOptions = {
  speedKmh: number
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

  constructor(route: [number, number][], options: FlightSimulatorOptions = { speedKmh: 300 }) {
    this.route = route
    this.routeLine = lineString(this.route)
    this.speedKmh = options.speedKmh
    this.totalKilometers = length(this.routeLine, { units: 'kilometers' })

    this.traveledKilometers = 0
    this.animationFrameId = null
    this.lastTimestamp = null
    this.onPositionUpdate = null
    this.onAngleChange = null
  }

  private animation(animationStartTimeStamp: number): void {
    if (this.lastTimestamp === null) {
      this.lastTimestamp = animationStartTimeStamp
      this.animationFrameId = requestAnimationFrame(this.animation.bind(this))
      return
    }

    const timeDeltaBetweenFramesInMs = Math.max(
      0,
      animationStartTimeStamp - (this.lastTimestamp ?? animationStartTimeStamp),
    )
    const timeDeltaBetweenFramesInSeconds = timeDeltaBetweenFramesInMs / 1000
    const distancePerFrame = (this.speedKmh / 3600) * timeDeltaBetweenFramesInSeconds

    this.lastTimestamp = animationStartTimeStamp
    this.traveledKilometers = Math.min(
      this.totalKilometers,
      this.traveledKilometers + distancePerFrame,
    )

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

  speedChange(speed: number): void {
    this.speedKmh = speed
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

  destroy() {
    this.stop()
    this.onPositionUpdate = null
    this.onAngleChange = null

    this.traveledKilometers = 0
    this.animationFrameId = null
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
