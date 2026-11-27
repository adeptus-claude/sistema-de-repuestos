import { PrismaClient } from '@prisma/client'

// En un servidor normal este módulo se evalúa una sola vez, pero en entornos
// serverless (Vercel) y con `node --watch` se puede reevaluar muchas veces, y
// cada PrismaClient nuevo abre su propio pool: se agotan las conexiones de la
// base. Guardarlo en globalThis hace que se reutilice el mismo cliente mientras
// la instancia siga viva.
const global_ = globalThis

export const prisma = global_.__prisma ?? new PrismaClient()

if (!global_.__prisma) global_.__prisma = prisma
