// Renders the link preview image (public/og.png, 1200x630) shown when the site is shared.
// Run with: node scripts/og-image.mjs
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const name = 'Anton Gilchrist';
const role = 'AI and Data Science Engineer';
const line = 'Researcher · Builder · Chennai, India';
const skills = ['Python', 'PyTorch', 'Computer vision', 'NLP', 'RAG', 'LLMs', 'Reinforcement learning'];

// The ground, drawn in blocks like the site.
const B = 30;
let blocks = '';
for (let i = 0; i < 40; i++) {
  blocks += `<rect x="${i * B}" y="510" width="${B}" height="${B}" fill="${i % 3 ? '#5fae3c' : '#6cbf45'}" stroke="#00000022"/>`;
  for (let j = 1; j < 4; j++) blocks += `<rect x="${i * B}" y="${510 + j * B}" width="${B}" height="${B}" fill="${(i + j) % 2 ? '#7a4c2c' : '#8b5a36'}" stroke="#00000022"/>`;
}

// The mascot, from the site's own drawing, scaled up.
// The mascot, standing on the grass at his side.
const pet = `<g transform="translate(64 420) scale(1.4)">
  <rect x="14" y="58" width="7" height="6" fill="#1e1f26"/><rect x="27" y="58" width="7" height="6" fill="#1e1f26"/>
  <rect x="5" y="42" width="5" height="10" fill="#23252e"/><rect x="38" y="42" width="5" height="10" fill="#23252e"/>
  <rect x="10" y="40" width="28" height="18" fill="#23252e"/><polygon points="19,40 29,40 24,47" fill="#f4f1ea"/>
  <rect x="22.5" y="41" width="3" height="10" fill="#1d9e75"/><rect x="4" y="18" width="40" height="22" fill="#f1c9a5"/>
  <rect x="4" y="8" width="40" height="10" fill="#f2c94c"/><rect x="4" y="16" width="40" height="2" fill="#d9a92e"/>
  <rect x="4" y="18" width="22" height="10" fill="#f2c94c"/><rect x="32" y="26" width="5" height="7" fill="#1e1f26"/>
  <rect x="28" y="35" width="6" height="2" fill="#8a4b3a"/></g>`;

let x = 70;
const chips = skills
  .map((s) => {
    const w = s.length * 11.5 + 30;
    if (x + w > 720) return '';
    const chip = `<rect x="${x}" y="380" width="${w}" height="40" rx="6" fill="#ffffff14" stroke="#ffffff33"/><text x="${x + w / 2}" y="406" font-size="19" fill="#eef0f7" text-anchor="middle">${s}</text>`;
    x += w + 10;
    return chip;
  })
  .join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Segoe UI, Helvetica, Arial, sans-serif">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16163d"/><stop offset="0.6" stop-color="#a3477a"/><stop offset="1" stop-color="#ff9f5a"/></linearGradient>
    <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#sky)"/>
  <circle cx="900" cy="250" r="220" fill="url(#sun)"/>
  <rect x="872" y="222" width="56" height="56" fill="#ffe2a8"/>
  ${blocks}
  <rect x="40" y="90" width="700" height="360" rx="10" fill="#0c0e18cc" stroke="#ffffff22"/>
  <text x="70" y="160" font-size="22" fill="#ffc93c" letter-spacing="3" font-weight="600">PORTFOLIO</text>
  <text x="70" y="240" font-size="76" fill="#ffffff" font-weight="700" letter-spacing="-2">${name}</text>
  <text x="70" y="295" font-size="34" fill="#7fe3c4" font-weight="600">${role}</text>
  <text x="70" y="342" font-size="24" fill="#c9cede">${line}</text>
  ${chips}
  ${pet}
</svg>`;

// His photo stands on the right, in front of the mountain, cut off at the bottom edge.
const photo = await sharp(fileURLToPath(new URL('../public/anton.webp', import.meta.url))).resize({ height: 590 }).toBuffer();
const { width: photoWidth } = await sharp(photo).metadata();
await sharp(Buffer.from(svg))
  .composite([{ input: photo, left: Math.round(1200 - photoWidth - 30), top: 40 }])
  .png({ compressionLevel: 9 })
  .toFile(fileURLToPath(new URL('../public/og.png', import.meta.url)));
console.log('Wrote public/og.png');
