#!/usr/bin/env node
import { Ignitor } from '@adonisjs/core'

const APP_ROOT = new URL('./', import.meta.url)

const IMPORTER = (filePath) => {
  if (filePath.startsWith('./') || filePath.startsWith('../')) {
    return import(new URL(filePath, APP_ROOT).href)
  }
  return import(filePath)
}

process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION:', err)
  console.error('Stack:', err?.stack)
  process.exit(1)
})

process.on('unhandledRejection', (reason) => {
  console.error('UNHANDLED REJECTION:', reason)
  if (reason && typeof reason === 'object' && reason.stack) {
    console.error('Stack:', reason.stack)
  }
  process.exit(1)
})

new Ignitor(APP_ROOT, { importer: IMPORTER })
  .tap((app) => {
    app.booting(async () => {
      await import('#start/env')
    })
    app.listen('SIGTERM', () => app.terminate())
    app.listenIf(app.managedByPm2, 'SIGINT', () => app.terminate())
  })
  .ace()
  .handle(process.argv.splice(2))
  .catch((err) => {
    console.error('ACE ERROR:', err)
    process.exit(1)
  })
