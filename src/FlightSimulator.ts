export class FlightSimulator {
  animating: boolean
  lastTime: number | null
  vectorPath: VectorPath

  constructor(vectorPatрh: VectorPath) {
    this.vectorPath = this.vectorPath
    this.animating = false
    this.lastTime = null
  }
  start(): void {
    this.animating = true
    this.lastTime = Date.now()
    this.vectorLayer.on('postrender', moveFeature)
    this.geoMarker.setGeometry(null)
  }

  stop(): void {
    this.animating = false
    this.lastTime = null
  }
}
