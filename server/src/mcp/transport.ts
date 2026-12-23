import express from 'express'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { bearer } from '../auth/bearer.ts'
import { tools } from './server.ts'
import type { services } from '../services/plans.ts'
export function transport(plans: ReturnType<typeof services>, origin: string, token: string) {
    const valid = bearer(token), router = express.Router()
    router.all('/', (req, res, next) => {
        res.set('Cache-Control', 'no-store')
        if (req.get('origin') && req.get('origin') !== origin) { res.sendStatus(403); return }
        if (!valid(req.get('authorization'))) { res.set('WWW-Authenticate', 'Bearer').sendStatus(401); return }
        if (req.method !== 'POST') { res.set('Allow', 'POST').sendStatus(405); return }
        next()
    }, express.json({ limit: '128kb' }), async (req, res) => {
        const server = tools(plans, origin)
        const channel = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
        res.once('close', () => { void server.close().catch(() => { }) })
        await server.connect(channel)
        await channel.handleRequest(req, res, req.body)
    })
    return router
}
