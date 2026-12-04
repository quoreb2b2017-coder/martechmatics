import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

/**
 * The pages and components live in ../backend. When only this app is
 * installed (on Vercel), packages they import must still resolve, so the
 * repository root gets a node_modules link to ours. Locally ../backend has
 * its own node_modules and nothing changes.
 */
const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const root = path.dirname(frontend)
const link = path.join(root, 'node_modules')

if (fs.existsSync(path.join(root, 'backend', 'node_modules')) || fs.existsSync(link)) {
  console.log('link-modules: nothing to do')
} else {
  fs.symlinkSync(path.join(frontend, 'node_modules'), link, 'junction')
  console.log('link-modules: linked ../node_modules to frontend/node_modules')
}
