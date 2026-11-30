import browserSync from 'browser-sync'

import { loadEnv } from './loadEnv.js'

loadEnv('development')

const bs = browserSync.create()

const host = process.env.HOST || 'localhost'
const appPort = process.env.PORT || 3000

const bsPort = process.env.BROWSERSYNC_PORT || 3001
const bsUiPort = process.env.BROWSERSYNC_UI_PORT || 3002

bs.init({
    proxy: `http://${host}:${appPort}`,
    files: ['src/public/**/*', 'dist/**/*'],
    open: false,
    listen: 'localhost',
    port: bsPort,
    ui: {
        port: bsUiPort,
    },
})
