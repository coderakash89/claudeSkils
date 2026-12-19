// SVG or page -> picture.  node tools/shot.mjs in.svg out.png [width height]
import { shot } from './chrome.mjs'; import fs from 'fs'; const [a, b, w, h] = process.argv.slice(2), t = fs.readFileSync(a, 'utf8').slice(0, 400), m = t.match(/width="(\d+)" height="(\d+)"/) || [0, 1280, 800]; await shot(a, b, +(w || m[1]), +(h || m[2])); console.log(b);
