import 'dotenv/config'
import './lib/verificarEnv.js'
import { app } from './app.js'

const port = process.env.PORT || 4000

app.listen(port, () => {
  console.log(`API escuchando en http://localhost:${port}`)
})
