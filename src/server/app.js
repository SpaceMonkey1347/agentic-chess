import express from 'express'
import path from 'node:path'

import { checkConnection, requestMove } from './ai.js'

const app = express()
const __dirname = import.meta.dirname

app.use(express.static(path.join(__dirname, '../../dist')))
app.use(express.static(path.join(__dirname, '../public')))

app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.post('/api/move', async (req, res) => {
    const { endpoint, apiKey, model, prompt, moveTimeout } = req.body ?? {}
    if (!endpoint || !prompt) {
        return res
            .status(400)
            .json({ error: 'endpoint and prompt are required' })
    }
    try {
        const text = await requestMove({
            endpoint,
            apiKey,
            model,
            prompt,
            moveTimeout,
        })
        res.json({ text })
    } catch (err) {
        res.status(502).json({ error: err?.message ?? String(err) })
    }
})

app.post('/api/check', async (req, res) => {
    const { endpoint, apiKey, model } = req.body ?? {}
    res.json(await checkConnection({ endpoint, apiKey, model }))
})

export default app
