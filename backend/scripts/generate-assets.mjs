// Generates the default social image and the logo used in structured data.
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="100%" height="100%" fill="#14172a"/>
<g transform="translate(96 140)">
<rect x="0" y="0" width="300" height="46" rx="14" fill="#e0a84a"/>
<rect x="0" y="66" width="250" height="46" rx="14" fill="#f07aa3"/>
<rect x="0" y="132" width="300" height="46" rx="14" fill="#8c98ff"/>
<rect x="0" y="198" width="200" height="46" rx="14" fill="#4cc3c8"/>
</g>
<text x="96" y="500" font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-size="76" font-weight="700" fill="#f4f6fa">MartechMatics</text>
<text x="96" y="558" font-family="DejaVu Sans, Helvetica, Arial, sans-serif" font-size="30" fill="#c8cde0">The Intelligence Behind Modern Marketing</text>
</svg>`

writeFileSync('public/og-default.png', await sharp(Buffer.from(og)).png().toBuffer())
writeFileSync('public/logo.png', await sharp(readFileSync('src/app/icon.svg')).resize(512, 512).png().toBuffer())
console.log('Wrote public/og-default.png and public/logo.png')
