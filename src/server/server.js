import app from './app.js'
import { loadEnv } from '../../loadEnv.js'

loadEnv(process.argv.includes('--prod') ? 'production' : 'development')

const PORT = process.env.PORT || 3000
const HOST = process.env.HOST || 'localhost'

app.listen(PORT, HOST, () => {
    console.log(`Server running on http://${HOST}:${PORT}`)
})
