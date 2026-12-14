require('./config/load-env.js')
const path = require('path')
const root = __dirname
const { app, server } = require('./app/index.js')
const next = require('next')
const dev = process.env.NODE_ENV !== 'production'
const port = Number(process.env.PORT || 3000)
const nextApp = next({ dev, dir: root })
const handle = nextApp.getRequestHandler()

nextApp.prepare().then(() => {
  app.use((req, res) => handle(req, res))
  server.listen(port, '0.0.0.0', () => console.log(`Cihuy Store ready on http://localhost:${port}`))
}).catch((error) => {
  console.error('Unable to start Cihuy Store', error.message)
  process.exitCode = 1
})
