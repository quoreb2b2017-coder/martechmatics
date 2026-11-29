import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const srcRoot = path.resolve(frontend, '../backend/src/app/(frontend)')
const destRoot = path.resolve(frontend, 'src/app')

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const abs = path.join(dir, name)
    if (fs.statSync(abs).isDirectory()) walk(abs)
    else emit(abs)
  }
}

function emit(abs) {
  const dest = path.join(destRoot, path.relative(srcRoot, abs))
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const spec = path.relative(path.dirname(dest), abs).split(path.sep).join('/')
  const from = spec.startsWith('.') ? spec : `./${spec}`
  if (abs.endsWith('.css')) {
    fs.writeFileSync(dest, `@import "${from}";\n`)
    return
  }
  const source = fs.readFileSync(abs, 'utf8')
  const lines = [`export * from '${from}'`]
  if (/export default\b/.test(source)) lines.push(`export { default } from '${from}'`)
  fs.writeFileSync(dest, `${lines.join('\n')}\n`)
}

walk(srcRoot)
console.log('linked pages into', destRoot)
