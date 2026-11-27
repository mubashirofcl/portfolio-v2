/* eslint-disable */
// Draggable Cloth Print — Originkit
// Delivered by Originkit · stack: nextjs
"use client";

import * as React from "react"
import { useEffect, useRef } from "react"

const RenderTarget = {
  current: () => "preview",
  hasRestrictions: () => false,
  canvas: "canvas",
  export: "export",
  preview: "preview",
  thumbnail: "thumbnail",
};

const DEFAULT_IMAGE = { src: "/photo.jpg", alt: "Mubashir Palapadiyan" }

/** Tuning values. Stripped at publish; the tuned values are baked in here. */
const ADVANCED_DEFAULTS = {
    hover: 50,
    grain: 0,
    vignette: 0,
    panelColor: "#E9E5DD",
    backColor: "#ECE8E1",
    rimColor: "#D8D5D0",
    captionColor: "#6B6765",
    margin: 6,
    squareSize: 10,
    colPitch: 16,
    rowPitch: 12,
    gridTop: 23,
    stipple: 2,
    squareTilt: 4,
    seed: 7,
    airDrag: 30,
    friction: 10,
    iterations: 10,
    liftHeight: 14,
    carryHeight: 55,
    twist: 180,
    dragDistance: 15,
    cycleMs: 9000,
    restRotation: 0, // was -2: the print rests square to the frame, its edges level
    sheetX: 50,
    sheetY: 52,
    shadowOpacity: 30,
    shadowOffset: 10,
    shadowBlur: 5,
    liftBlur: 26,
    ambient: 55,
    specular: 25,
    sheen: 35,
    sheenWidth: 15,
    sheenX: 56,
    sheenY: 58,
    fov: 30,
    ringOpacity: 80,
}

// ── moved controls (builder) ──
/**
 * Controls moved in the builder: into Advanced, out of it, or into groups of
 * their own. The code reads each one where it was first written, so the props
 * are put back in that shape before anything reads them.
 */
const MOVED_CONTROLS: { into: Record<string, string>; out: Record<string, string> } = {"into":{},"out":{"hover":"advanced"}}
const GROUP_FALLBACKS: Record<string, any> = { advanced: ADVANCED_DEFAULTS }
function withMovedControls(props: any): any {
    const out = { ...props }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.into)) out[k] = props?.[g]?.[k] ?? GROUP_FALLBACKS[g]?.[k]
    for (const [k, g] of Object.entries(MOVED_CONTROLS.out)) {
        if (out[k] !== undefined) out[g] = { ...(out[g] ?? {}), [k]: out[k] }
    }
    return out
}
// ── /moved controls ──

// ── cloth grid ──
const NX = 22
const NY = 28
// Render-mesh subdivisions per sim cell. 3 keeps curled edges and fold silhouettes round
// rather than faceted (64×82 verts); 4 looked the same and cost far more to draw.
const SUB = 3
const RX = (NX - 1) * SUB + 1
const RY = (NY - 1) * SUB + 1
/** The sheet's shape (width ÷ height; 0.77 at the default 462 × 600) from Image Width and Image Height. */
const aspectOf = (live: any) => clamp((Number(live?.imageWidth) || 462) / (Number(live?.size) || 600), 0.25, 4)
// How far inside the frame edge the sheet stops when it's kept in frame, in sheet heights.
const EDGE = 0.01
// The print's long side: 2660 × 2048 at the default shape, so a large sheet on a 2× screen is never
// magnified from a smaller print. The short side follows the sheet's shape.
const TEX_LONG = 2660
const texSize = (asp: number) =>
    asp <= 1 ? [Math.round(TEX_LONG * asp), TEX_LONG] : [TEX_LONG, Math.round(TEX_LONG / asp)]
const STEP = 1 / 240
const CYCLE = 9 // nominal seconds of the ghost hand's cycle (clip: 8.92 s)

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const sm = (e0: number, e1: number, x: number) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)
}
function bezier(x1: number, y1: number, x2: number, y2: number) {
    const bx = (u: number) => 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u
    const by = (u: number) => 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u
    return (t: number) => {
        if (t <= 0) return 0
        if (t >= 1) return 1
        let lo = 0
        let hi = 1
        for (let i = 0; i < 24; i++) {
            const m = (lo + hi) / 2
            if (bx(m) < t) lo = m
            else hi = m
        }
        return by((lo + hi) / 2)
    }
}
// Measured bursts (Apple Vision flow on the reference)
const EZ_A = bezier(0.65, 0.3, 0, 0.2)
const EZ_B = bezier(0.25, 0.08, 0, 0.18)
const EZ_C = bezier(0.53, 0.28, 0.7, 0.9)
const EZ_D = bezier(1, 1, 0.53, 0.7)
const EZ_IO = bezier(0.45, 0, 0.25, 1)

/** "transparent" or a colour with zero alpha: the page shows through and only the shadow is drawn. */
function seeThrough(s: any): boolean {
    if (typeof s !== "string") return false
    const t = s.trim().toLowerCase()
    if (t === "transparent") return true
    const m = t.match(/rgba\(([^)]+)\)/)
    return !!m && parseFloat(m[1].split(",")[3]) === 0
}

function parseColor(s: any, fb: number[]): number[] {
    if (typeof s !== "string") return fb
    const t = s.trim()
    if (t[0] === "#") {
        let h = t.slice(1)
        if (h.length === 3 || h.length === 4)
            h = h
                .split("")
                .map((c) => c + c)
                .join("")
        const n = parseInt(h.slice(0, 6), 16)
        if (isNaN(n)) return fb
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
    }
    const m = t.match(/rgba?\(([^)]+)\)/)
    if (m) {
        const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat)
        if (p.length >= 3 && p.every((v) => !isNaN(v))) return [p[0] / 255, p[1] / 255, p[2] / 255]
    }
    return fb
}

function hash3(x: number, y: number, s: number) {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    h ^= h >>> 16
    return (h >>> 0) / 4294967296
}

// ── shaders ──
const VS_SHEET = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUV;
uniform vec2 uHalf;
uniform float uD;
out vec3 vW;
out vec3 vN;
out vec2 vUV;
void main(){
  float k = uD / max(uD - aPos.z, 0.2 * uD);
  vec2 s = aPos.xy * k;
  gl_Position = vec4(s.x / uHalf.x, -s.y / uHalf.y, clamp(0.5 - aPos.z * 0.4, -0.99, 0.99), 1.0);
  vW = vec3(s, aPos.z);
  vN = aNor;
  vUV = aUV;
}`

const FS_SHEET = `#version 300 es
precision highp float;
in vec3 vW;
in vec3 vN;
in vec2 vUV;
uniform sampler2D uTex;
uniform vec3 uBack;
uniform vec3 uRim;
uniform vec3 uLight;
uniform vec4 uShade;
uniform vec2 uSheenC;
uniform vec2 uRimPx;
uniform float uAlpha;
uniform float uPass;
out vec4 o;
void main(){
  // Edge coverage, in screen pixels in from the sheet's border: the outline is smoothed here, not
  // left to MSAA, which a browser may not give (or loses when the canvas is shown scaled down),
  // leaving a stair-stepped edge that reads as dashed and crawls as the sheet moves.
  vec2 gx = vec2(dFdx(vUV.x), dFdy(vUV.x));
  vec2 gy = vec2(dFdx(vUV.y), dFdy(vUV.y));
  float cov = clamp(min(min(vUV.x, 1.0 - vUV.x) / max(length(gx), 1e-6), min(vUV.y, 1.0 - vUV.y) / max(length(gy), 1e-6)), 0.0, 1.0);
  // Pass 0 draws the solid body and writes depth; pass 1 blends the 1px fringe over whatever lies beneath.
  if (uPass < 0.5 ? cov < 0.999 : cov >= 0.999) discard;
  vec3 n = normalize(vN + vec3(0.0, 0.0, 1e-4));
  vec3 base;
  if (gl_FrontFacing) {
    // -0.5 LOD bias: trilinear filtering otherwise settles on a half-res mip and reads as haze.
    base = texture(uTex, vUV, -0.5).rgb;
    float e = min(min(vUV.x, 1.0 - vUV.x) * uRimPx.x, min(vUV.y, 1.0 - vUV.y) * uRimPx.y);
    base = mix(uRim, base, smoothstep(0.0, 1.5, e) * 0.6 + 0.4);
  } else {
    n = -n;
    base = uBack;
  }
  float flatL = max(uLight.z, 1e-3);
  float d = dot(n, uLight);
  float shade = uShade.x + (1.0 - uShade.x) * clamp(d / flatL, 0.0, 1.3);
  vec3 h = normalize(uLight + vec3(0.0, 0.0, 1.0));
  float sp = max(pow(max(dot(n, h), 0.0), 12.0) - pow(h.z, 12.0), 0.0) * uShade.y;
  vec3 c = base * shade + vec3(sp);
  vec2 dir = vec2(0.70710678);
  float cc = dot(vW.xy - uSheenC + n.xy * 0.45, dir);
  float w = max(uShade.w, 1e-3);
  float band = exp(-(cc * cc) / (w * w));
  // Gloss catches where the paper bends; a sheet lying flat keeps only a faint trace of the band,
  // so the print is not washed by a white veil at rest.
  float bend = clamp(length(n.xy) * 2.5, 0.0, 1.0);
  c = mix(c, vec3(1.0), band * uShade.z * clamp(n.z, 0.0, 1.0) * mix(0.3, 1.0, bend));
  o = vec4(clamp(c, 0.0, 1.0), uAlpha * (uPass < 0.5 ? 1.0 : cov));
}`

const VS_SHADOW = `#version 300 es
layout(location=0) in vec3 aPos;
uniform vec2 uHalf;
uniform vec4 uOff;
out float vZ;
void main(){
  vec2 p = aPos.xy + uOff.xy + uOff.zw * aPos.z;
  gl_Position = vec4(p.x / uHalf.x, -p.y / uHalf.y, 0.0, 1.0);
  vZ = aPos.z;
}`

const FS_SHADOW = `#version 300 es
precision highp float;
in float vZ;
uniform float uFade;
out vec4 o;
void main(){
  float z = max(vZ, 0.0);
  float contact = 1.0 - smoothstep(0.0, 0.025, z);
  float lifted = (1.0 - contact) * (1.0 - smoothstep(0.0, max(uFade, 1e-3), z)) * 0.8;
  o = vec4(contact, lifted, 0.0, 1.0);
}`

const VS_FULL = `#version 300 es
out vec2 vUV;
void main(){
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUV = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`

const FS_BLUR = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uT;
uniform vec2 uStep;
uniform vec2 uR;
out vec4 o;
void main(){
  float r = 0.0;
  float g = 0.0;
  float ws = 0.0;
  for (int i = -6; i <= 6; i++) {
    float f = float(i) / 6.0;
    float w = exp(-f * f * 2.5);
    r += texture(uT, vUV + uStep * f * uR.x).r * w;
    g += texture(uT, vUV + uStep * f * uR.y).g * w;
    ws += w;
  }
  o = vec4(r / ws, g / ws, 0.0, 1.0);
}`

const FS_BG = `#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uS;
uniform vec3 uBg;
uniform float uOp;
uniform float uSee;
out vec4 o;
void main(){
  vec2 s = texture(uS, vUV).rg;
  float a = max(s.r, s.g) * uOp;
  // A see-through page keeps only the shadow, as black at its own strength.
  o = uSee > 0.5 ? vec4(0.0, 0.0, 0.0, a) : vec4(uBg * (1.0 - a), 1.0);
}`

const FS_OVER = `#version 300 es
precision highp float;
in vec2 vUV;
uniform vec2 uRes;
uniform float uVig;
uniform float uGrain;
uniform float uTime;
out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float asp = uRes.x / max(uRes.y, 1.0);
  vec2 q = vUV - 0.5; q.x *= asp;
  float r = length(q) / length(vec2(0.5 * asp, 0.5));
  float v = smoothstep(0.35, 1.0, r) * uVig;
  float n = hash(floor(gl_FragCoord.xy) + floor(uTime * 24.0) * 17.0);
  float ga = uGrain * 0.18;
  float a = ga + v * (1.0 - ga);
  vec3 col = vec3(n) * ga / max(a, 1e-4);
  o = vec4(col, a);
}`

function createProgram(gl: WebGL2RenderingContext, vs: string, fs: string) {
    const sh = (type: number, src: string) => {
        const s = gl.createShader(type)
        if (!s) throw new Error("createShader failed")
        gl.shaderSource(s, src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
            const log = gl.getShaderInfoLog(s)
            gl.deleteShader(s)
            throw new Error("Shader: " + log)
        }
        return s
    }
    const v = sh(gl.VERTEX_SHADER, vs)
    const f = sh(gl.FRAGMENT_SHADER, fs)
    const p = gl.createProgram()
    if (!p) throw new Error("createProgram failed")
    gl.attachShader(p, v)
    gl.attachShader(p, f)
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Link: " + gl.getProgramInfoLog(p))
    gl.deleteShader(v)
    gl.deleteShader(f)
    return p
}
function uniformsOf(gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]) {
    const out: Record<string, WebGLUniformLocation> = {}
    for (const n of names) {
        const l = gl.getUniformLocation(p, n)
        if (l === null) throw new Error("Missing uniform " + n)
        out[n] = l
    }
    return out
}

/**
 * The image's own picture area, inside any near-black scan border (film scans
 * often carry one). Covering the sheet with that area, not the whole file,
 * keeps a black frame from showing round the print. Capped so a dark photo
 * never loses more than a sliver.
 */
const scanCrop = new WeakMap<HTMLImageElement, { x: number; y: number; w: number; h: number }>()
function pictureArea(img: HTMLImageElement) {
    const iw = img.naturalWidth || 1
    const ih = img.naturalHeight || 1
    const known = scanCrop.get(img)
    if (known) return known
    let area = { x: 0, y: 0, w: iw, h: ih }
    try {
        const sw = 200
        const sh = Math.max(1, Math.round((sw * ih) / iw))
        const c = document.createElement("canvas")
        c.width = sw
        c.height = sh
        const ctx = c.getContext("2d", { willReadFrequently: true })
        if (ctx) {
            ctx.drawImage(img, 0, 0, sw, sh)
            const d = ctx.getImageData(0, 0, sw, sh).data
            const dark = (x: number, y: number) => {
                const k = (y * sw + x) * 4
                return d[k] + d[k + 1] + d[k + 2] < 3 * 40
            }
            // A line is border when most of it is near black. Dust and scratches lighten a scan's
            // frame in places: the default photo's right frame reads 81-85% dark, so a bar at 85%
            // stopped one line in and left a ragged black strip down that edge, which showed as a
            // dashed, broken edge on the sheet. Picture content at an edge stays far below 60%
            // (that photo's darkest edge, the shadowed flowers, is ~20%).
            const rowDark = (y: number) => {
                let n = 0
                for (let x = 0; x < sw; x++) n += dark(x, y) ? 1 : 0
                return n > sw * 0.6
            }
            const colDark = (x: number) => {
                let n = 0
                for (let y = 0; y < sh; y++) n += dark(x, y) ? 1 : 0
                return n > sh * 0.6
            }
            const maxX = Math.floor(sw * 0.12)
            const maxY = Math.floor(sh * 0.12)
            let l = 0, r = 0, t = 0, b = 0
            while (l < maxX && colDark(l)) l++
            while (r < maxX && colDark(sw - 1 - r)) r++
            while (t < maxY && rowDark(t)) t++
            while (b < maxY && rowDark(sh - 1 - b)) b++
            // One more line in from each trimmed side clears the soft edge of the border.
            const pad = (n: number) => (n > 0 ? n + 1 : 0)
            const k = iw / sw
            area = { x: pad(l) * k, y: pad(t) * k, w: iw - (pad(l) + pad(r)) * k, h: ih - (pad(t) + pad(b)) * k }
        }
    } catch (e) {
        /* a cross-origin image can't be read: use all of it */
    }
    scanCrop.set(img, area)
    return area
}

/** Caption Font row defaults: the print as drawn. Size is in px on a 600px-tall sheet and scales with it. */
const DEFAULT_CAPTION_FONT = {
    fontFamily: "IBM Plex Mono",
    fontWeight: 400,
    fontStyle: "normal",
    fontSize: 12.5,
    letterSpacing: "0em",
    textAlign: "left",
}
const CAPTION_FALLBACK = `ui-monospace, Menlo, monospace`

/** The caption's canvas font for a print `H` texture pixels tall. */
function captionFontOf(font: any, H: number) {
    const f = { ...DEFAULT_CAPTION_FONT, ...(font ?? {}) }
    // Texture pixels per CSS pixel on the reference 600px sheet.
    const k = H / 600
    const size = Math.max(1, Math.round((parseFloat(String(f.fontSize)) || DEFAULT_CAPTION_FONT.fontSize) * k))
    // Framer may hand over a bare family name or a whole CSS font list.
    const fam = String(f.fontFamily || "").trim()
    const family = !fam ? CAPTION_FALLBACK : fam.includes(",") ? `${fam}, ${CAPTION_FALLBACK}` : `"${fam.replace(/"/g, "")}", ${CAPTION_FALLBACK}`
    const ls = f.letterSpacing
    const lsNum = typeof ls === "number" ? ls : parseFloat(String(ls))
    const letterSpacing = isNaN(lsNum)
        ? "0px"
        : typeof ls === "string" && ls.trim().endsWith("em")
          ? `${lsNum}em`
          : `${lsNum * k}px`
    const align: CanvasTextAlign = f.textAlign === "center" || f.textAlign === "right" ? f.textAlign : "left"
    return {
        font: `${f.fontStyle === "italic" ? "italic " : ""}${Number(f.fontWeight) || 400} ${size}px ${family}`,
        letterSpacing,
        align,
    }
}

// ── the print (front texture) ──
function drawPrint(cv: HTMLCanvasElement, live: any, a: any, img: HTMLImageElement | null) {
    const ctx = cv.getContext("2d")
    if (!ctx) return
    const W = cv.width
    const H = cv.height
    ctx.clearRect(0, 0, W, H)
    // The caption sits along the bottom margin on every print, the user's own image included.
    const drawCaption = (color: string = a.captionColor) => {
        const cf = captionFontOf(live.captionFont, H)
        ctx.fillStyle = color
        ctx.font = cf.font
        ctx.textBaseline = "alphabetic"
        ctx.textAlign = cf.align
        ;(ctx as any).letterSpacing = cf.letterSpacing
        const x = cf.align === "center" ? W / 2 : cf.align === "right" ? W - 0.054 * W : 0.054 * W
        ctx.fillText(String(live.caption ?? ""), x, H - 0.05 * H)
        ;(ctx as any).letterSpacing = "0px"
        ctx.textAlign = "left"
    }
    if (img) {
        // Full bleed: the picture covers the whole sheet, no paper border or panel.
        const src = pictureArea(img)
        const sc = Math.max(W / src.w, H / src.h)
        const cw = W / sc
        const ch = H / sc
        try {
            // High-quality resampling: a large photo shrunk with the default filter aliases into
            // a soft, shimmering print once it is mipmapped and folded.
            ctx.imageSmoothingEnabled = true
            ctx.imageSmoothingQuality = "high"
            // Y Offset picks which band of a tall crop shows, as a share of the overflow: 0 is
            // centred, 250 the picture's top edge, -250 its bottom.
            const oy = Math.max(-250, Math.min(250, Number(live.imageOffsetY) || 0))
            ctx.drawImage(img, src.x + (src.w - cw) / 2, src.y + (src.h - ch) * (0.5 - (oy / 250) * 0.5), cw, ch, 0, 0, W, H)
            // The default caption grey is made for the paper and disappears on a photo, so while the
            // colour is left at its default it turns white or near-black, whichever reads against the
            // picture behind it. A colour the user picked is kept as is.
            if (String(a.captionColor).toUpperCase() === ADVANCED_DEFAULTS.captionColor) {
                const al = captionFontOf(live.captionFont, H).align
                const sx = al === "center" ? 0.35 * W : al === "right" ? 0.646 * W : 0.054 * W
                const d = ctx.getImageData(sx, H - 0.09 * H, 0.3 * W, 0.05 * H).data
                let l = 0
                for (let i = 0; i < d.length; i += 4) l += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
                drawCaption(l / (d.length / 4) > 150 ? "#0F0E0C" : "#FFFFFF")
            } else drawCaption()
            return
        } catch (e) {
            /* fall back to the paper */
        }
    }
    ctx.fillStyle = live.paperColor
    ctx.fillRect(0, 0, W, H)
    const m = (a.margin / 100) * W
    const px0 = m
    const py0 = m
    const pw = W - 2 * m
    const ph = H - m - 0.075 * H
    ctx.fillStyle = a.panelColor
    ctx.fillRect(px0, py0, pw, ph)
    const g = ctx.createRadialGradient(
        px0 + pw / 2,
        py0 + ph * 0.48,
        Math.min(pw, ph) * 0.2,
        px0 + pw / 2,
        py0 + ph * 0.48,
        Math.max(pw, ph) * 0.75
    )
    g.addColorStop(0, "rgba(255,255,255,0.10)")
    g.addColorStop(1, "rgba(120,110,98,0.10)")
    ctx.fillStyle = g
    ctx.fillRect(px0, py0, pw, ph)

    if (!img) {
        const ink = parseColor(live.inkColor, [0.06, 0.055, 0.047]).map((v) => Math.round(v * 255))
        const id = ctx.getImageData(0, 0, W, H)
        const d = id.data
        // The squares keep the default sheet's grid, centred, so a wider or taller sheet adds paper
        // round them instead of stretching or overlapping them. Exactly W × H at the default shape.
        const gw = Math.min(W, (H * 2048) / 2660)
        const gh = (gw * 2660) / 2048
        const gx = (W - gw) / 2
        const gy = (H - gh) / 2
        const half = ((a.squareSize / 100) * gw) / 2
        // Stipple is tuned in 1024-wide print pixels; scaling the cell keeps the same dot pattern.
        const cell = Math.max(1, Math.round(a.stipple)) * (gw / 1024)
        const seed = Math.round(a.seed)
        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 4; c++) {
                const idx = r * 4 + c
                const cx = gx + (0.5 + (c - 1.5) * (a.colPitch / 100)) * gw
                const cy = gy + (a.gridTop / 100 + r * (a.rowPitch / 100)) * gh
                const tilt = (hash3(idx, seed, 1) - 0.5) * 2 * ((a.squareTilt * Math.PI) / 180)
                const ang = hash3(idx, seed, 2) * Math.PI * 2
                const dxs = Math.cos(ang)
                const dys = Math.sin(ang)
                const norm = half * (Math.abs(dxs) + Math.abs(dys))
                const ct = Math.cos(tilt)
                const st = Math.sin(tilt)
                const ext = Math.ceil(half * 1.5)
                const x0 = Math.max(0, Math.floor(cx - ext))
                const x1 = Math.min(W - 1, Math.ceil(cx + ext))
                const y0 = Math.max(0, Math.floor(cy - ext))
                const y1 = Math.min(H - 1, Math.ceil(cy + ext))
                for (let y = y0; y <= y1; y++) {
                    for (let x = x0; x <= x1; x++) {
                        const rx = x + 0.5 - cx
                        const ry = y + 0.5 - cy
                        const lx = rx * ct + ry * st
                        const ly = -rx * st + ry * ct
                        if (Math.abs(lx) > half || Math.abs(ly) > half) continue
                        const t = ((lx * dxs + ly * dys) / norm + 1) / 2
                        const dens = Math.pow(1 - sm(0.02, 1.0, t), 1.25)
                        const hv = hash3(Math.floor(x / cell), Math.floor(y / cell), seed + idx * 31)
                        if (hv < dens) {
                            const o = (y * W + x) * 4
                            d[o] = ink[0]
                            d[o + 1] = ink[1]
                            d[o + 2] = ink[2]
                            d[o + 3] = 255
                        }
                    }
                }
            }
        }
        ctx.putImageData(id, 0, 0)
    }
    drawCaption()
}

/**
 * Draggable Cloth Print — a paper print simulated as Verlet cloth, picked up,
 * folded, carried, twisted and dropped by a ghost hand; grab it yourself.
 */
function __OriginkitBase_DraggableClothPrint(props: any) {
    props = withMovedControls(props)
    const {
        background = "transparent",
        paperColor = "#F4F2EE",
        inkColor = "#0F0E0C",
        caption = "Turn",
        captionFont = DEFAULT_CAPTION_FONT,
        size = 600,
        imageWidth = 462,
        speed = 23,
        stiffness = 40,
        weight = 50,
        image = DEFAULT_IMAGE,
        imageOffsetY = 0,
        keepInFrame = true,
        style,
    } = props
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const ringRef = useRef<HTMLDivElement>(null)
    const liveRef = useRef<any>(null)
    liveRef.current = {
        background,
        paperColor,
        inkColor,
        caption,
        captionFont,
        size,
        imageWidth,
        speed,
        stiffness,
        weight,
        imageSrc: typeof image === "string" ? image : image?.src || "",
        imageOffsetY,
        keepInFrame,
        advanced: props.advanced,
    }

    useEffect(() => {
        const root = rootRef.current
        const canvas = canvasRef.current
        const ring = ringRef.current
        if (!root || !canvas || !ring) return
        const rt = RenderTarget.current()
        const isStatic = rt === RenderTarget.thumbnail || rt === RenderTarget.export
        const gl = canvas.getContext("webgl2", {
            antialias: true,
            alpha: true,
            depth: true,
            premultipliedAlpha: true,
            // Kept only where Framer reads the canvas back (thumbnails, export): elsewhere it costs a
            // full-screen copy every frame.
            preserveDrawingBuffer: isStatic,
            powerPreference: "low-power",
        }) as WebGL2RenderingContext | null
        if (!gl) return

        const reduced =
            isStatic ||
            (typeof window !== "undefined" &&
                !!window.matchMedia &&
                window.matchMedia("(prefers-reduced-motion: reduce)").matches)

        let P: any
        try {
            const sheetP = createProgram(gl, VS_SHEET, FS_SHEET)
            const shadowP = createProgram(gl, VS_SHADOW, FS_SHADOW)
            const blurP = createProgram(gl, VS_FULL, FS_BLUR)
            const bgP = createProgram(gl, VS_FULL, FS_BG)
            const overP = createProgram(gl, VS_FULL, FS_OVER)
            P = {
                sheet: {
                    p: sheetP,
                    u: uniformsOf(gl, sheetP, [
                        "uHalf",
                        "uD",
                        "uTex",
                        "uBack",
                        "uRim",
                        "uLight",
                        "uShade",
                        "uSheenC",
                        "uRimPx",
                        "uAlpha",
                        "uPass",
                    ]),
                },
                shadow: { p: shadowP, u: uniformsOf(gl, shadowP, ["uHalf", "uOff", "uFade"]) },
                blur: { p: blurP, u: uniformsOf(gl, blurP, ["uT", "uStep", "uR"]) },
                bg: { p: bgP, u: uniformsOf(gl, bgP, ["uS", "uBg", "uOp", "uSee"]) },
                over: { p: overP, u: uniformsOf(gl, overP, ["uRes", "uVig", "uGrain", "uTime"]) },
            }
        } catch (err) {
            console.error(err)
            return
        }

        // ── cloth state ──
        const N = NX * NY
        const pos = new Float32Array(N * 3)
        const prev = new Float32Array(N * 3)
        const inv = new Float32Array(N).fill(1)
        const gi = new Int16Array(N)
        const gj = new Int16Array(N)
        for (let j = 0; j < NY; j++)
            for (let i = 0; i < NX; i++) {
                gi[j * NX + i] = i
                gj[j * NX + i] = j
            }
        // The sheet is 1 tall and ASP wide in sim units; Image Width / Image Height set ASP live.
        let ASP = aspectOf(liveRef.current)
        let DXS = ASP / (NX - 1)
        const DYS = 1 / (NY - 1)
        const ca: number[] = []
        const cb: number[] = []
        const crl: number[] = []
        const ckd: number[] = []
        const id = (i: number, j: number) => j * NX + i
        const addC = (a: number, b: number, kind: number) => {
            ca.push(a)
            cb.push(b)
            crl.push(Math.hypot((gi[b] - gi[a]) * DXS, (gj[b] - gj[a]) * DYS))
            ckd.push(kind)
        }
        for (let j = 0; j < NY; j++)
            for (let i = 0; i < NX; i++) {
                if (i + 1 < NX) addC(id(i, j), id(i + 1, j), 0)
                if (j + 1 < NY) addC(id(i, j), id(i, j + 1), 0)
                if (i + 1 < NX && j + 1 < NY) {
                    addC(id(i, j), id(i + 1, j + 1), 1)
                    addC(id(i + 1, j), id(i, j + 1), 1)
                }
                if (i + 2 < NX) addC(id(i, j), id(i + 2, j), 2)
                if (j + 2 < NY) addC(id(i, j), id(i, j + 2), 2)
            }
        const CA = Int32Array.from(ca)
        const CB = Int32Array.from(cb)
        const CR = Float32Array.from(crl)
        const CK = Uint8Array.from(ckd)
        const NC = CA.length

        // self-collision hash
        const HS = 4096
        const hStart = new Int32Array(HS + 1)
        const hFill = new Int32Array(HS)
        const hItems = new Int32Array(N)
        const hKey = new Int32Array(N)
        const hCell = new Int32Array(N * 3)
        // The own cell, then the 13 neighbours "ahead" of it (z, then y, then x).
        const FWD = new Int32Array(42)
        {
            let o = 3
            for (let dz = -1; dz <= 1; dz++)
                for (let dy = -1; dy <= 1; dy++)
                    for (let dx = -1; dx <= 1; dx++)
                        if (dz > 0 || (dz === 0 && (dy > 0 || (dy === 0 && dx > 0)))) {
                            FWD[o++] = dx
                            FWD[o++] = dy
                            FWD[o++] = dz
                        }
        }
        const hk = (x: number, y: number, z: number) =>
            ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0) & (HS - 1)
        let COL_R = 0.95 * Math.min(DXS, DYS)
        // Per-particle layer normals at the start of each step, for the side memory in selfCollide.
        const snr = new Float32Array(N * 3)
        let SIDE_EPS = 0.05 * COL_R
        let SIDE_GAP = 0.5 * COL_R
        const sideNormals = () => {
            for (let j = 0; j < NY; j++)
                for (let i = 0; i < NX; i++) {
                    const l = (j * NX + Math.max(0, i - 1)) * 3
                    const r = (j * NX + Math.min(NX - 1, i + 1)) * 3
                    const u = (Math.max(0, j - 1) * NX + i) * 3
                    const d = (Math.min(NY - 1, j + 1) * NX + i) * 3
                    const ax = prev[r] - prev[l]
                    const ay = prev[r + 1] - prev[l + 1]
                    const az = prev[r + 2] - prev[l + 2]
                    const bx = prev[d] - prev[u]
                    const by = prev[d + 1] - prev[u + 1]
                    const bz = prev[d + 2] - prev[u + 2]
                    const nx = ay * bz - az * by
                    const ny = az * bx - ax * bz
                    const nz = ax * by - ay * bx
                    const n = Math.hypot(nx, ny, nz) || 1
                    const o = (j * NX + i) * 3
                    snr[o] = nx / n
                    snr[o + 1] = ny / n
                    snr[o + 2] = nz / n
                }
        }

        // ── render mesh (cubic B-spline refined) ──
        // The sim grid is coarse (a point every ~22px on a 600px sheet), so a fold or a hanging
        // edge bends sharply between two points. Catmull-Rom passes through every point, so each
        // such bend showed as a corner in the edge and a crease in the light, a broken edge in
        // motion. The B-spline is curvature-continuous and rounds them, and its end points are
        // extrapolated (phantom = 2·P0 − P1), so the sheet's edges and corners stay where the sim
        // puts them and a flat sheet maps exactly as before.
        const bs4 = (t: number) => {
            const t2 = t * t
            const t3 = t2 * t
            const s = 1 - t
            return [(s * s * s) / 6, (3 * t3 - 6 * t2 + 4) / 6, (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, t3 / 6]
        }
        const fillWeights = (I: Int32Array, Wt: Float32Array, slot: number, u: number, n: number) => {
            const i = Math.min(Math.floor(u), n - 2)
            const b = bs4(u - i)
            const idx: number[] = []
            const wt: number[] = []
            const add = (k: number, w: number) => {
                const at = idx.indexOf(k)
                if (at >= 0) wt[at] += w
                else {
                    idx.push(k)
                    wt.push(w)
                }
            }
            for (let a = 0; a < 4; a++) {
                const k = i - 1 + a
                if (k < 0) {
                    add(0, 2 * b[a])
                    add(1, -b[a])
                } else if (k > n - 1) {
                    add(n - 1, 2 * b[a])
                    add(n - 2, -b[a])
                } else add(k, b[a])
            }
            for (let a = 0; a < 4; a++) {
                I[slot * 4 + a] = a < idx.length ? idx[a] : 0
                Wt[slot * 4 + a] = a < idx.length ? wt[a] : 0
            }
        }
        const colI = new Int32Array(RX * 4)
        const colW = new Float32Array(RX * 4)
        for (let c = 0; c < RX; c++) fillWeights(colI, colW, c, c / SUB, NX)
        const rowI = new Int32Array(RY * 4)
        const rowW = new Float32Array(RY * 4)
        for (let r = 0; r < RY; r++) fillWeights(rowI, rowW, r, r / SUB, NY)
        const RN = RX * RY
        const rpos = new Float32Array(RN * 3)
        const rnor = new Float32Array(RN * 3)
        const ruv = new Float32Array(RN * 2)
        for (let j = 0; j < RY; j++)
            for (let i = 0; i < RX; i++) {
                ruv[(j * RX + i) * 2] = i / (RX - 1)
                ruv[(j * RX + i) * 2 + 1] = j / (RY - 1)
            }
        const indices = new Uint16Array((RX - 1) * (RY - 1) * 6)
        {
            let q = 0
            for (let j = 0; j < RY - 1; j++)
                for (let i = 0; i < RX - 1; i++) {
                    const a = j * RX + i
                    const b = a + 1
                    const c = a + RX
                    const d = c + 1
                    indices[q++] = a
                    indices[q++] = b
                    indices[q++] = c
                    indices[q++] = b
                    indices[q++] = d
                    indices[q++] = c
                }
        }

        const meshVao = gl.createVertexArray()
        gl.bindVertexArray(meshVao)
        const posBuf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
        gl.bufferData(gl.ARRAY_BUFFER, rpos.byteLength, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(0)
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
        const norBuf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, norBuf)
        gl.bufferData(gl.ARRAY_BUFFER, rnor.byteLength, gl.DYNAMIC_DRAW)
        gl.enableVertexAttribArray(1)
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0)
        const uvBuf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf)
        gl.bufferData(gl.ARRAY_BUFFER, ruv, gl.STATIC_DRAW)
        gl.enableVertexAttribArray(2)
        gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0)
        const idxBuf = gl.createBuffer()
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf)
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
        gl.bindVertexArray(null)
        const fullVao = gl.createVertexArray()

        // print texture
        const printCanvas = document.createElement("canvas")
        ;[printCanvas.width, printCanvas.height] = texSize(ASP)
        const printTex = gl.createTexture()
        const aniso = gl.getExtension("EXT_texture_filter_anisotropic")
        let texKey = ""
        let fullBleed = false
        // Frames the sheet has been at rest; past 30 the loop stops simulating and drawing. Anything
        // that can change the picture sets it back to 0.
        let stillFrames = 0
        const fontAsked = new Set<string>()
        const imgCache = new Map<string, { img: HTMLImageElement; ok: boolean }>()
        const getImage = (src: string) => {
            if (!src) return null
            let e = imgCache.get(src)
            if (!e) {
                const img = new Image()
                img.crossOrigin = "anonymous"
                const entry = { img, ok: false }
                img.onload = () => {
                    entry.ok = true
                    stillFrames = 0
                }
                img.src = src
                imgCache.set(src, entry)
                e = entry
            }
            return e.ok ? e.img : null
        }
        const syncTexture = (live: any, a: any) => {
            const img = getImage(live.imageSrc)
            const key = [
                live.paperColor,
                live.inkColor,
                live.caption,
                JSON.stringify(live.captionFont ?? null),
                a.panelColor,
                a.captionColor,
                a.margin,
                a.squareSize,
                a.colPitch,
                a.rowPitch,
                a.gridTop,
                a.stipple,
                a.squareTilt,
                a.seed,
                live.imageSrc,
                live.imageOffsetY,
                img ? 1 : 0,
            ].join("|")
            if (key === texKey) return
            texKey = key
            // A web font the caption names may still be loading: draw now, then again once it lands.
            const cfont = captionFontOf(live.captionFont, printCanvas.height).font
            if (document.fonts && !fontAsked.has(cfont) && !document.fonts.check(cfont)) {
                fontAsked.add(cfont)
                document.fonts.load(cfont).then(() => {
                    texKey = ""
                    stillFrames = 0
                }, () => {})
            }
            drawPrint(printCanvas, live, a, img)
            fullBleed = !!img
            gl.bindTexture(gl.TEXTURE_2D, printTex)
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
            try {
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, printCanvas)
            } catch (e) {
                return
            }
            gl.generateMipmap(gl.TEXTURE_2D)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            if (aniso)
                gl.texParameterf(
                    gl.TEXTURE_2D,
                    aniso.TEXTURE_MAX_ANISOTROPY_EXT,
                    Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
                )
        }

        // shadow targets
        type Target = { tex: WebGLTexture | null; fb: WebGLFramebuffer | null; w: number; h: number }
        const makeTarget = (w: number, h: number): Target => {
            const tex = gl.createTexture()
            gl.bindTexture(gl.TEXTURE_2D, tex)
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            const fb = gl.createFramebuffer()
            gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            return { tex, fb, w, h }
        }
        const dropTarget = (t: Target | null) => {
            if (!t) return
            gl.deleteTexture(t.tex)
            gl.deleteFramebuffer(t.fb)
        }
        let tA: Target | null = null
        let tB: Target | null = null

        // ── view ──
        let W = 0
        let H = 0
        let dpr = 1
        let S = 600
        let Wn = 2
        let Hn = 1.333
        let Dcam = 2.5
        const readAdv = () => ({ ...ADVANCED_DEFAULTS, ...(liveRef.current?.advanced ?? {}) })
        const computeView = (a: any) => {
            const live = liveRef.current
            S = Math.max(60, Math.min(live.size ?? 600, H * 0.95, (W * 0.95) / ASP))
            Wn = W / S
            Hn = H / S
            const fov = (clamp(a.fov, 5, 90) * Math.PI) / 180
            Dcam = Hn / 2 / Math.tan(fov / 2)
        }
        const project = (x: number, y: number, z: number) => {
            const k = Dcam / Math.max(Dcam - z, 0.2 * Dcam)
            return [W / 2 + x * k * S, H / 2 + y * k * S, k]
        }
        const unproject = (sx: number, sy: number, z: number) => {
            const f = Math.max(Dcam - z, 0.2 * Dcam) / Dcam
            return [((sx - W / 2) / S) * f, ((sy - H / 2) / S) * f]
        }

        const layFlat = (cx: number, cy: number, rot: number, z: number) => {
            const c = Math.cos(rot)
            const s = Math.sin(rot)
            for (let j = 0; j < NY; j++)
                for (let i = 0; i < NX; i++) {
                    const lx = (i / (NX - 1) - 0.5) * ASP
                    const ly = j / (NY - 1) - 0.5
                    const k = (j * NX + i) * 3
                    pos[k] = prev[k] = cx + lx * c - ly * s
                    pos[k + 1] = prev[k + 1] = cy + lx * s + ly * c
                    pos[k + 2] = prev[k + 2] = z
                }
        }
        const layHome = (a: any, z: number) =>
            layFlat(
                (a.sheetX / 100 - 0.5) * Wn,
                (a.sheetY / 100 - 0.5) * Hn,
                (a.restRotation * Math.PI) / 180,
                z
            )

        // ── hand ──
        const hand = {
            idx: -1,
            owner: "",
            x: 0,
            y: 0,
            z: 0,
            px: 0,
            py: 0,
            pz: 0,
            yaw: 0,
            pyaw: 0,
            yawBase: 0,
            patch: null as null | { idx: number[]; off: number[] },
        }
        const releasePatch = () => {
            if (hand.patch) for (const k of hand.patch.idx) if (k !== hand.idx) inv[k] = 1
            hand.patch = null
        }
        const release = () => {
            releasePatch()
            if (hand.idx >= 0) inv[hand.idx] = 1
            hand.idx = -1
            hand.owner = ""
        }
        const grab = (i: number, owner: string) => {
            release()
            hand.idx = i
            hand.owner = owner
            hand.x = hand.px = pos[i * 3]
            hand.y = hand.py = pos[i * 3 + 1]
            hand.z = hand.pz = pos[i * 3 + 2]
            hand.yaw = hand.pyaw = hand.yawBase = 0
            inv[i] = 0
        }
        const capturePatch = () => {
            const c = hand.idx
            if (c < 0) return
            const list: number[] = []
            const off: number[] = []
            for (let dj = -1; dj <= 1; dj++)
                for (let di = -1; di <= 1; di++) {
                    if (!di && !dj) continue
                    const ii = gi[c] + di
                    const jj = gj[c] + dj
                    if (ii < 0 || jj < 0 || ii >= NX || jj >= NY) continue
                    const k = jj * NX + ii
                    list.push(k)
                    off.push(
                        pos[k * 3] - pos[c * 3],
                        pos[k * 3 + 1] - pos[c * 3 + 1],
                        pos[k * 3 + 2] - pos[c * 3 + 2]
                    )
                    inv[k] = 0
                }
            hand.patch = { idx: list, off }
            hand.yawBase = hand.yaw
        }
        const pin = (i: number, x: number, y: number, z: number) => {
            const k = i * 3
            prev[k] = pos[k]
            prev[k + 1] = pos[k + 1]
            prev[k + 2] = pos[k + 2]
            pos[k] = x
            pos[k + 1] = y
            pos[k + 2] = Math.max(0, z)
        }

        const argmax = (score: (x: number, y: number) => number) => {
            let best = 0
            let bv = -1e9
            for (let i = 0; i < N; i++) {
                const v = score(pos[i * 3], pos[i * 3 + 1])
                if (v > bv) {
                    bv = v
                    best = i
                }
            }
            return best
        }
        const inset = (i: number) => {
            let ii = gi[i]
            let jj = gj[i]
            if (ii === 0) ii = 1
            else if (ii === NX - 1) ii = NX - 2
            if (jj === 0) jj = 1
            else if (jj === NY - 1) jj = NY - 2
            return jj * NX + ii
        }
        // Rest square. A sheet the hand has let go of lands at whatever angle the carry left it, so
        // its edges sat tilted on the table. Once nothing holds it and it lies flat, the whole sheet
        // turns rigidly about its centre toward the rest angle (or that angle upside down, so a
        // flipped print never spins half round). pos and prev turn together, so no speed is added.
        const straighten = (dt: number, a: any) => {
            if (hand.idx >= 0 || relay >= 0 || reduced || dt <= 0) return false
            let zMax = 0
            for (let i = 0; i < N; i++) if (pos[i * 3 + 2] > zMax) zMax = pos[i * 3 + 2]
            // Still falling or lifted; the pointer's hover lift stays under this.
            if (zMax > 0.045) return false
            let ex = 0
            let ey = 0
            for (let j = 0; j < NY; j++) {
                const l = j * NX * 3
                const rr = (j * NX + NX - 1) * 3
                ex += pos[rr] - pos[l]
                ey += pos[rr + 1] - pos[l + 1]
            }
            let err = Math.atan2(ey, ex) - (a.restRotation * Math.PI) / 180
            err = Math.atan2(Math.sin(err), Math.cos(err))
            if (err > Math.PI / 2) err -= Math.PI
            else if (err < -Math.PI / 2) err += Math.PI
            if (Math.abs(err) < 0.0005) return false
            const rot = -err * (1 - Math.exp(-dt / 0.35))
            const c = Math.cos(rot)
            const sn = Math.sin(rot)
            const [cx, cy] = centroid()
            for (let i = 0; i < N; i++) {
                const k = i * 3
                let dx = pos[k] - cx
                let dy = pos[k + 1] - cy
                pos[k] = cx + dx * c - dy * sn
                pos[k + 1] = cy + dx * sn + dy * c
                dx = prev[k] - cx
                dy = prev[k + 1] - cy
                prev[k] = cx + dx * c - dy * sn
                prev[k + 1] = cy + dx * sn + dy * c
            }
            return true
        }
        const centroid = () => {
            let x = 0
            let y = 0
            for (let i = 0; i < N; i++) {
                x += pos[i * 3]
                y += pos[i * 3 + 1]
            }
            return [x / N, y / N]
        }
        const needsRelay = () => {
            const [cx, cy] = centroid()
            let area = 0
            for (let j = 0; j < NY - 1; j++)
                for (let i = 0; i < NX - 1; i++) {
                    const a = (j * NX + i) * 3
                    const b = a + 3
                    const c = a + NX * 3
                    const ux = pos[b] - pos[a]
                    const uy = pos[b + 1] - pos[a + 1]
                    const vx = pos[c] - pos[a]
                    const vy = pos[c + 1] - pos[a + 1]
                    area += ux * vy - uy * vx
                }
            const ratio = area / ASP
            return ratio < 0.6 || Math.abs(cx) > 0.45 * Wn || Math.abs(cy) > 0.45 * Hn
        }

        // pick the top-most particle under a screen point
        const pick = (sx: number, sy: number) => {
            let best = -1
            let bz = -1e9
            let bd = 1e9
            const thr = Math.max(12, DXS * S * 1.15)
            for (let i = 0; i < N; i++) {
                const z = pos[i * 3 + 2]
                const [px, py, k] = project(pos[i * 3], pos[i * 3 + 1], z)
                const d = Math.hypot(px - sx, py - sy)
                if (d < thr * k) {
                    if (z > bz + 0.01 || (Math.abs(z - bz) <= 0.01 && d < bd)) {
                        best = i
                        bz = z
                        bd = d
                    }
                }
            }
            return best
        }

        // ── physics ──
        const env = {
            grav: 16,
            damp: 0.994,
            iters: 10,
            kSh: 0.2,
            kB: 0.05,
            fr: 0.1,
            hoverH: 0,
            hx: 0,
            hy: 0,
        }
        const selfCollide = () => {
            const invR = 1 / COL_R
            hStart.fill(0)
            for (let i = 0; i < N; i++) {
                const k = i * 3
                const key = hk(
                    Math.floor(pos[k] * invR),
                    Math.floor(pos[k + 1] * invR),
                    Math.floor(pos[k + 2] * invR)
                )
                hKey[i] = key
                hCell[k] = Math.floor(pos[k] * invR)
                hCell[k + 1] = Math.floor(pos[k + 1] * invR)
                hCell[k + 2] = Math.floor(pos[k + 2] * invR)
                hStart[key + 1]++
            }
            for (let k = 1; k <= HS; k++) hStart[k] += hStart[k - 1]
            hFill.set(hStart.subarray(0, HS))
            for (let i = 0; i < N; i++) hItems[hFill[hKey[i]]++] = i
            const r2 = COL_R * COL_R
            for (let i = 0; i < N; i++) {
                const k = i * 3
                const cx = hCell[k]
                const cy = hCell[k + 1]
                const cz = hCell[k + 2]
                // Each pair once: the own cell (j > i) and the 13 cells ahead of it. A pair in a cell
                // behind is found from the other particle. Cells are the ones hashed, not live ones.
                for (let o = 0; o < 42; o += 3) {
                    const tx = cx + FWD[o]
                    const ty = cy + FWD[o + 1]
                    const tz = cz + FWD[o + 2]
                    const key = hk(tx, ty, tz)
                    for (let s = hStart[key]; s < hStart[key + 1]; s++) {
                        const j = hItems[s]
                        if (o === 0 ? j <= i : j === i) continue
                        if (hCell[j * 3] !== tx || hCell[j * 3 + 1] !== ty || hCell[j * 3 + 2] !== tz) continue
                        if (Math.abs(gi[i] - gi[j]) <= 1 && Math.abs(gj[i] - gj[j]) <= 1) continue
                        const q = j * 3
                        const ex = pos[q] - pos[k]
                        const ey = pos[q + 1] - pos[k + 1]
                        const ez = pos[q + 2] - pos[k + 2]
                        const d2 = ex * ex + ey * ey + ez * ez
                        if (d2 >= r2 || d2 < 1e-12) continue
                        const wi = inv[i]
                        const wj = inv[j]
                        const w = wi + wj
                        if (w === 0) continue
                        // Side memory: which side of j's layer i was on when the step began. A
                        // pair the solve has pulled across is put back on that side along j's
                        // normal; pushing it apart radially would finish the crossing and leave
                        // the layers through each other.
                        const nx = snr[q]
                        const ny = snr[q + 1]
                        const nz = snr[q + 2]
                        const was =
                            (prev[k] - prev[q]) * nx + (prev[k + 1] - prev[q + 1]) * ny + (prev[k + 2] - prev[q + 2]) * nz
                        const now = -(ex * nx + ey * ny + ez * nz)
                        if (Math.abs(was) > SIDE_EPS && was * now < 0) {
                            const t = ((was > 0 ? SIDE_GAP : -SIDE_GAP) - now) / w
                            pos[k] += nx * t * wi
                            pos[k + 1] += ny * t * wi
                            pos[k + 2] += nz * t * wi
                            pos[q] -= nx * t * wj
                            pos[q + 1] -= ny * t * wj
                            pos[q + 2] -= nz * t * wj
                            continue
                        }
                        const d = Math.sqrt(d2)
                        const c = (COL_R - d) / d / w
                        pos[k] -= ex * c * wi
                        pos[k + 1] -= ey * c * wi
                        pos[k + 2] -= ez * c * wi
                        pos[q] += ex * c * wj
                        pos[q + 1] += ey * c * wj
                        pos[q + 2] += ez * c * wj
                    }
                }
            }
        }
        // ── untangle ──
        // Side memory keeps layers from crossing, but it also keeps a crossing that slipped through
        // (a hard fling, a corner rolled tight). Once a frame, any sim edge that passes through a
        // triangle elsewhere on the sheet has its shallower end moved back across, prev with it so
        // the fix adds no speed. A pinch then unwinds over a few frames instead of staying.
        const TRI: number[] = []
        const EDG: number[] = []
        for (let j = 0; j < NY; j++)
            for (let i = 0; i < NX; i++) {
                const a = j * NX + i
                if (i + 1 < NX && j + 1 < NY) TRI.push(a, a + 1, a + NX, a + 1, a + NX + 1, a + NX)
                if (i + 1 < NX) EDG.push(a, a + 1)
                if (j + 1 < NY) EDG.push(a, a + NX)
                if (i + 1 < NX && j + 1 < NY) EDG.push(a + 1, a + NX)
            }
        const NT = TRI.length / 3
        const NE = EDG.length / 2
        const UG = 24
        const ubStart = new Int32Array(UG * UG + 1)
        const ubFill = new Int32Array(UG * UG)
        const ubItems = new Int32Array(NT * 16)
        const triBox = new Int32Array(NT * 4)
        const triSeen = new Int32Array(NT)
        let stamp = 0
        let UNTANGLE_GAP = 0.25 * COL_R
        const shift = (p: number, dx: number, dy: number, dz: number) => {
            const k = p * 3
            pos[k] += dx
            pos[k + 1] += dy
            pos[k + 2] += dz
            prev[k] += dx
            prev[k + 1] += dy
            prev[k + 2] += dz
        }
        const untangle = () => {
            let x0 = 1e9
            let y0 = 1e9
            let x1 = -1e9
            let y1 = -1e9
            for (let i = 0; i < N; i++) {
                const x = pos[i * 3]
                const y = pos[i * 3 + 1]
                if (x < x0) x0 = x
                if (x > x1) x1 = x
                if (y < y0) y0 = y
                if (y > y1) y1 = y
            }
            const cw = (x1 - x0) / UG + 1e-9
            const ch = (y1 - y0) / UG + 1e-9
            const bx = (x: number) => Math.min(UG - 1, Math.max(0, Math.floor((x - x0) / cw)))
            const by = (y: number) => Math.min(UG - 1, Math.max(0, Math.floor((y - y0) / ch)))
            ubStart.fill(0)
            for (let t = 0; t < NT; t++) {
                const a = TRI[t * 3] * 3
                const b = TRI[t * 3 + 1] * 3
                const c = TRI[t * 3 + 2] * 3
                const ax = bx(Math.min(pos[a], pos[b], pos[c]))
                const bx1 = bx(Math.max(pos[a], pos[b], pos[c]))
                const ay = by(Math.min(pos[a + 1], pos[b + 1], pos[c + 1]))
                const by1 = by(Math.max(pos[a + 1], pos[b + 1], pos[c + 1]))
                triBox[t * 4] = ax
                triBox[t * 4 + 1] = ay
                triBox[t * 4 + 2] = bx1
                triBox[t * 4 + 3] = by1
                for (let y = ay; y <= by1; y++) for (let x = ax; x <= bx1; x++) ubStart[y * UG + x + 1]++
            }
            for (let q = 1; q <= UG * UG; q++) ubStart[q] += ubStart[q - 1]
            if (ubStart[UG * UG] > ubItems.length) return
            ubFill.set(ubStart.subarray(0, UG * UG))
            for (let t = 0; t < NT; t++)
                for (let y = triBox[t * 4 + 1]; y <= triBox[t * 4 + 3]; y++)
                    for (let x = triBox[t * 4]; x <= triBox[t * 4 + 2]; x++) ubItems[ubFill[y * UG + x]++] = t
            for (let e = 0; e < NE; e++) {
                const p = EDG[e * 2]
                const q = EDG[e * 2 + 1]
                const kp = p * 3
                const kq = q * 3
                stamp++
                const ex0 = bx(Math.min(pos[kp], pos[kq]))
                const ex1 = bx(Math.max(pos[kp], pos[kq]))
                const ey0 = by(Math.min(pos[kp + 1], pos[kq + 1]))
                const ey1 = by(Math.max(pos[kp + 1], pos[kq + 1]))
                for (let cy = ey0; cy <= ey1; cy++)
                    for (let cx = ex0; cx <= ex1; cx++)
                        for (let s = ubStart[cy * UG + cx]; s < ubStart[cy * UG + cx + 1]; s++) {
                            const t = ubItems[s]
                            if (triSeen[t] === stamp) continue
                            triSeen[t] = stamp
                            const a = TRI[t * 3]
                            if (Math.abs(gi[p] - gi[a]) <= 1 && Math.abs(gj[p] - gj[a]) <= 1) continue
                            if (Math.abs(gi[q] - gi[a]) <= 1 && Math.abs(gj[q] - gj[a]) <= 1) continue
                            const ka = a * 3
                            const kb = TRI[t * 3 + 1] * 3
                            const kc = TRI[t * 3 + 2] * 3
                            const ux = pos[kb] - pos[ka]
                            const uy = pos[kb + 1] - pos[ka + 1]
                            const uz = pos[kb + 2] - pos[ka + 2]
                            const vx = pos[kc] - pos[ka]
                            const vy = pos[kc + 1] - pos[ka + 1]
                            const vz = pos[kc + 2] - pos[ka + 2]
                            let nx = uy * vz - uz * vy
                            let ny = uz * vx - ux * vz
                            let nz = ux * vy - uy * vx
                            const nl = Math.hypot(nx, ny, nz)
                            if (nl < 1e-12) continue
                            nx /= nl
                            ny /= nl
                            nz /= nl
                            const d0 = (pos[kp] - pos[ka]) * nx + (pos[kp + 1] - pos[ka + 1]) * ny + (pos[kp + 2] - pos[ka + 2]) * nz
                            const d1 = (pos[kq] - pos[ka]) * nx + (pos[kq + 1] - pos[ka + 1]) * ny + (pos[kq + 2] - pos[ka + 2]) * nz
                            if (d0 * d1 >= 0) continue
                            // where the edge meets the plane, in the triangle's barycentric coordinates
                            const st = d0 / (d0 - d1)
                            const wx = pos[kp] + (pos[kq] - pos[kp]) * st - pos[ka]
                            const wy = pos[kp + 1] + (pos[kq + 1] - pos[kp + 1]) * st - pos[ka + 1]
                            const wz = pos[kp + 2] + (pos[kq + 2] - pos[kp + 2]) * st - pos[ka + 2]
                            const uu = ux * ux + uy * uy + uz * uz
                            const vv = vx * vx + vy * vy + vz * vz
                            const uv = ux * vx + uy * vy + uz * vz
                            const wu = wx * ux + wy * uy + wz * uz
                            const wv = wx * vx + wy * vy + wz * vz
                            const D = uv * uv - uu * vv
                            const bu = (uv * wv - vv * wu) / D
                            const bv = (uv * wu - uu * wv) / D
                            if (bu < 0 || bv < 0 || bu + bv > 1) continue
                            // Move the shallow end over to its partner's side; the triangle takes its share.
                            const shallow = Math.abs(d0) < Math.abs(d1) ? p : q
                            const dep = Math.abs(shallow === p ? d0 : d1)
                            const dir = (shallow === p ? d1 : d0) > 0 ? 1 : -1
                            const wsP = inv[shallow]
                            const wsT = (inv[a] + inv[TRI[t * 3 + 1]] + inv[TRI[t * 3 + 2]]) / 3
                            if (wsP + wsT === 0) continue
                            const m = (dep + UNTANGLE_GAP) / (wsP + wsT)
                            if (wsP > 0) shift(shallow, nx * dir * m * wsP, ny * dir * m * wsP, nz * dir * m * wsP)
                            if (wsT > 0)
                                for (let v = 0; v < 3; v++) {
                                    const tv = TRI[t * 3 + v]
                                    if (inv[tv] > 0) shift(tv, -nx * dir * m * wsT, -ny * dir * m * wsT, -nz * dir * m * wsT)
                                }
                        }
            }
            for (let i = 0; i < N; i++) {
                if (pos[i * 3 + 2] < 0) {
                    pos[i * 3 + 2] = 0
                    prev[i * 3 + 2] = 0
                }
            }
        }
        const physStep = (h: number, f: number) => {
            if (hand.idx >= 0) {
                const hx = lerp(hand.px, hand.x, f)
                const hy = lerp(hand.py, hand.y, f)
                const hz = Math.max(0, lerp(hand.pz, hand.z, f))
                pin(hand.idx, hx, hy, hz)
                if (hand.patch) {
                    const yw = lerp(hand.pyaw, hand.yaw, f) - hand.yawBase
                    const c = Math.cos(yw)
                    const s = Math.sin(yw)
                    const pi = hand.patch.idx
                    const off = hand.patch.off
                    for (let q = 0; q < pi.length; q++) {
                        const ox = off[q * 3]
                        const oy = off[q * 3 + 1]
                        const oz = off[q * 3 + 2]
                        pin(pi[q], hx + ox * c - oy * s, hy + ox * s + oy * c, hz + oz)
                    }
                }
            }
            const g = env.grav * h * h
            const damp = env.damp
            for (let i = 0; i < N; i++) {
                if (inv[i] === 0) continue
                const k = i * 3
                const vx = (pos[k] - prev[k]) * damp
                const vy = (pos[k + 1] - prev[k + 1]) * damp
                const vz = (pos[k + 2] - prev[k + 2]) * damp
                prev[k] = pos[k]
                prev[k + 1] = pos[k + 1]
                prev[k + 2] = pos[k + 2]
                pos[k] += vx
                pos[k + 1] += vy
                pos[k + 2] += vz - g
            }
            if (env.hoverH > 1e-4) {
                const r = 0.16
                const r2 = r * r
                for (let i = 0; i < N; i++) {
                    if (inv[i] === 0) continue
                    const k = i * 3
                    const dx = pos[k] - env.hx
                    const dy = pos[k + 1] - env.hy
                    const d2 = dx * dx + dy * dy
                    if (d2 > 4 * r2) continue
                    const t = env.hoverH * Math.exp(-d2 / r2)
                    if (pos[k + 2] < t) pos[k + 2] += (t - pos[k + 2]) * 0.08
                }
            }
            sideNormals()
            const iters = env.iters
            const kSh = env.kSh
            const kB = env.kB
            for (let it = 0; it < iters; it++) {
                const rev = (it & 1) === 1
                for (let q = 0; q < NC; q++) {
                    const c = rev ? NC - 1 - q : q
                    const a = CA[c]
                    const b = CB[c]
                    const wa = inv[a]
                    const wb = inv[b]
                    const w = wa + wb
                    if (w === 0) continue
                    const ka = a * 3
                    const kb = b * 3
                    const dx = pos[kb] - pos[ka]
                    const dy = pos[kb + 1] - pos[ka + 1]
                    const dz = pos[kb + 2] - pos[ka + 2]
                    const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
                    if (d < 1e-9) continue
                    const kind = CK[c]
                    const st = kind === 0 ? 1 : kind === 1 ? kSh : kB
                    const s = (((d - CR[c]) / d) * st) / w
                    pos[ka] += dx * s * wa
                    pos[ka + 1] += dy * s * wa
                    pos[ka + 2] += dz * s * wa
                    pos[kb] -= dx * s * wb
                    pos[kb + 1] -= dy * s * wb
                    pos[kb + 2] -= dz * s * wb
                }
                // Resolve layer contact inside the solve, so stretch and contact settle together instead
                // of contact being applied once at the end and leaving layers pressed through each other.
                if (it % 3 === 2 || it === iters - 1) selfCollide()
            }
            // Keep in Frame: the frame's edges are walls. A point that crosses one stops there and
            // loses its outward speed, so a fast fling folds the sheet against the edge instead of out.
            if (liveRef.current?.keepInFrame !== false) {
                for (let i = 0; i < N; i++) {
                    const k = i * 3
                    const f = Math.max(Dcam - Math.max(0, pos[k + 2]), 0.2 * Dcam) / Dcam
                    const bx = (Wn / 2) * f - EDGE
                    const by = (Hn / 2) * f - EDGE
                    if (pos[k] > bx || pos[k] < -bx) {
                        pos[k] = clamp(pos[k], -bx, bx)
                        prev[k] = pos[k]
                    }
                    if (pos[k + 1] > by || pos[k + 1] < -by) {
                        pos[k + 1] = clamp(pos[k + 1], -by, by)
                        prev[k + 1] = pos[k + 1]
                    }
                }
            }
            const keep = 1 - env.fr
            for (let i = 0; i < N; i++) {
                const k = i * 3
                if (pos[k + 2] < 0) {
                    pos[k + 2] = 0
                    prev[k + 2] = 0
                }
                if (inv[i] !== 0 && pos[k + 2] < 0.0015) {
                    prev[k] = pos[k] - (pos[k] - prev[k]) * keep
                    prev[k + 1] = pos[k + 1] - (pos[k + 1] - prev[k + 1]) * keep
                }
            }
        }
        const syncEnv = (a: any) => {
            const live = liveRef.current
            const it = clamp(Math.round(a.iterations), 2, 30)
            env.iters = it
            env.grav = 16 * (0.25 + 0.75 * (clamp(live.weight ?? 50, 0, 100) / 50))
            env.damp = 1 - (clamp(a.airDrag, 0, 100) / 100) * 0.02
            env.fr = clamp(a.friction, 0, 100) / 100
            const bend = 0.05 + (clamp(live.stiffness ?? 40, 0, 100) / 100) * 0.85
            env.kSh = 1 - Math.pow(1 - 0.9, 1 / it)
            env.kB = 1 - Math.pow(1 - Math.min(bend, 0.99), 1 / it)
        }

        // ── ghost hand: the measured beats ──
        const ghost = {
            gt: 0,
            beat: -1,
            wait: 0,
            A0: [0, 0, 0],
            A1: [0, 0],
            B0: [0, 0, 0],
            B1: [0, 0],
            C1: [0, 0],
            D1: [0, 0],
            F1: [0, 0],
        }
        let relay = -1
        let relaid = false
        let sheetAlpha = 1
        const setHand = (x: number, y: number, z: number, yaw: number) => {
            hand.x = x
            hand.y = y
            hand.z = Math.max(0, z)
            hand.yaw = yaw
        }
        const updateGhost = (dtS: number, a: any) => {
            let gt = ghost.gt + dtS
            if (gt >= CYCLE) {
                gt = 0
                ghost.beat = -1
                if (hand.owner === "ghost") release()
                if (needsRelay()) {
                    relay = 0
                    relaid = false
                    ghost.gt = 0
                    return
                }
            }
            ghost.gt = gt
            const sx = (fx: number) => (fx - 0.5) * Wn
            const sy = (fy: number) => (fy - 0.5) * Hn
            if (gt < 2.0) {
                if (ghost.beat !== 0) {
                    ghost.beat = 0
                    const i = inset(argmax((x, y) => x + 1.2 * y))
                    grab(i, "ghost")
                    ghost.A0 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]
                    ghost.A1 = [
                        Math.min(ghost.A0[0] + (a.dragDistance / 100) * Wn, 0.42 * Wn),
                        Math.min(ghost.A0[1] + 0.02 * Hn, 0.44 * Hn),
                    ]
                }
                const e = EZ_A(gt / 2.0)
                const [x0, y0, z0] = ghost.A0
                setHand(
                    lerp(x0, ghost.A1[0], e),
                    lerp(y0, ghost.A1[1], e),
                    z0 + 0.07 * sm(0, 0.35, gt) * (1 - sm(1.55, 2.0, gt)),
                    0
                )
            } else if (gt < 2.4) {
                if (ghost.beat !== 1) {
                    ghost.beat = 1
                    release()
                }
            } else if (gt < 7.9) {
                if (ghost.beat !== 2) {
                    ghost.beat = 2
                    const [cx0, cy0] = centroid()
                    const i = argmax((x, y) => x - 0.25 * Math.abs(y - cy0))
                    grab(i, "ghost")
                    ghost.B0 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]
                    ghost.B1 = [ghost.B0[0] - 0.03, ghost.B0[1] - 0.028]
                    ghost.C1 = [Math.max(ghost.B1[0] - 0.78, -0.46 * Wn), ghost.B1[1] - 0.08]
                    ghost.D1 = [sx(0.28), sy(0.4)]
                    ghost.F1 = [sx(0.74), sy(0.6)]
                    void cx0
                }
                if (hand.owner !== "ghost") return
                const carry = a.carryHeight / 100
                const [B0x, B0y, B0z] = ghost.B0
                const [B1x, B1y] = ghost.B1
                const [C1x, C1y] = ghost.C1
                const drift = sm(5.6, 7.0, gt)
                const Dx = ghost.D1[0] + 0.05 * drift
                const Dy = ghost.D1[1] + 0.05 * drift
                let x = 0
                let y = 0
                let z = 0
                if (gt < 2.8) {
                    const u = (gt - 2.4) / 0.4
                    const e = EZ_B(u)
                    x = lerp(B0x, B1x, e)
                    y = lerp(B0y, B1y, e)
                    z = B0z + 0.12 * (1 - (1 - u) * (1 - u))
                } else if (gt < 3.27) {
                    x = B1x
                    y = B1y
                    z = B0z + 0.12 + 0.04 * sm(2.8, 3.27, gt)
                } else if (gt < 3.73) {
                    const u = (gt - 3.27) / 0.46
                    const e = EZ_C(u)
                    x = lerp(B1x, C1x, e)
                    y = lerp(B1y, C1y, e)
                    z = B0z + 0.16 + 0.14 * u
                } else if (gt < 3.93) {
                    x = C1x
                    y = C1y
                    z = B0z + 0.3
                } else if (gt < 7.0) {
                    const u = clamp((gt - 3.93) / 2, 0, 1)
                    const e = EZ_D(u)
                    x = lerp(C1x, Dx, e)
                    y = lerp(C1y, Dy, e)
                    z = lerp(B0z + 0.3, carry, sm(0, 1, u))
                } else if (gt < 7.7) {
                    const u = (gt - 7.0) / 0.7
                    const e = EZ_IO(u)
                    x = lerp(Dx, ghost.F1[0], e)
                    y = lerp(Dy, ghost.F1[1], e)
                    z = lerp(carry, 0.04, sm(0.3, 1, u))
                } else {
                    const u = (gt - 7.7) / 0.2
                    x = ghost.F1[0]
                    y = ghost.F1[1]
                    z = 0.04 * (1 - u)
                }
                const tw = (a.twist * Math.PI) / 180
                const yaw = tw * (sm(5.6, 6.4, gt) - sm(6.5, 7.2, gt))
                setHand(x, y, z, yaw)
                if (gt > 5.55 && gt < 7.25 && !hand.patch) capturePatch()
                if ((gt >= 7.25 || gt <= 5.55) && hand.patch) releasePatch()
            } else if (ghost.beat !== 3) {
                ghost.beat = 3
                release()
            }
        }

        // ── pointer ──
        const ptr = { x: 0, y: 0, in: false }
        const user = { active: false }
        let over = 0
        let overT = 0
        const onDown = (e: PointerEvent) => {
            const sx = e.offsetX
            const sy = e.offsetY
            ptr.x = sx
            ptr.y = sy
            ptr.in = true
            const i = pick(sx, sy)
            if (i < 0) return
            try {
                canvas.setPointerCapture(e.pointerId)
            } catch (err) {
                /* ignore */
            }
            user.active = true
            grab(i, "user")
            relay = -1
            sheetAlpha = 1
            e.preventDefault()
        }
        const onMove = (e: PointerEvent) => {
            ptr.x = e.offsetX
            ptr.y = e.offsetY
            ptr.in = true
            stillFrames = 0
        }
        const onLeave = () => {
            if (!user.active) ptr.in = false
        }
        const onUp = () => {
            if (!user.active) return
            user.active = false
            if (hand.owner === "user") release()
            if (reduced) prev.set(pos)
            ghost.wait = 3
            ghost.beat = -1
        }
        canvas.addEventListener("pointerdown", onDown)
        canvas.addEventListener("pointermove", onMove)
        canvas.addEventListener("pointerleave", onLeave)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)

        // ── layout & resize ──
        let laid = false
        const light = (() => {
            const l = [-0.4, -0.5, 0.75]
            const n = Math.hypot(l[0], l[1], l[2])
            return [l[0] / n, l[1] / n, l[2] / n]
        })()

        // The spline patch is separable: refine each sim row across first, then down the
        // columns. Same surface as the 4×4 sum per vertex at a quarter of the work.
        const rowRef = new Float32Array(NY * RX * 3)
        const buildRender = () => {
            for (let j = 0; j < NY; j++) {
                const rowBase = j * NX
                for (let ri = 0; ri < RX; ri++) {
                    let x = 0
                    let y = 0
                    let z = 0
                    for (let a = 0; a < 4; a++) {
                        const w = colW[ri * 4 + a]
                        if (w === 0) continue
                        const k = (rowBase + colI[ri * 4 + a]) * 3
                        x += pos[k] * w
                        y += pos[k + 1] * w
                        z += pos[k + 2] * w
                    }
                    const o = (j * RX + ri) * 3
                    rowRef[o] = x
                    rowRef[o + 1] = y
                    rowRef[o + 2] = z
                }
            }
            for (let rj = 0; rj < RY; rj++) {
                for (let ri = 0; ri < RX; ri++) {
                    let x = 0
                    let y = 0
                    let z = 0
                    for (let b = 0; b < 4; b++) {
                        const w = rowW[rj * 4 + b]
                        if (w === 0) continue
                        const k = (rowI[rj * 4 + b] * RX + ri) * 3
                        x += rowRef[k] * w
                        y += rowRef[k + 1] * w
                        z += rowRef[k + 2] * w
                    }
                    const o = (rj * RX + ri) * 3
                    rpos[o] = x
                    rpos[o + 1] = y
                    rpos[o + 2] = Math.max(z, 0)
                }
            }
            for (let rj = 0; rj < RY; rj++) {
                const u = rj > 0 ? rj - 1 : rj
                const d = rj < RY - 1 ? rj + 1 : rj
                for (let ri = 0; ri < RX; ri++) {
                    const l = ri > 0 ? ri - 1 : ri
                    const r = ri < RX - 1 ? ri + 1 : ri
                    const kl = (rj * RX + l) * 3
                    const kr = (rj * RX + r) * 3
                    const ku = (u * RX + ri) * 3
                    const kd = (d * RX + ri) * 3
                    const ax = rpos[kr] - rpos[kl]
                    const ay = rpos[kr + 1] - rpos[kl + 1]
                    const az = rpos[kr + 2] - rpos[kl + 2]
                    const bx = rpos[kd] - rpos[ku]
                    const by = rpos[kd + 1] - rpos[ku + 1]
                    const bz = rpos[kd + 2] - rpos[ku + 2]
                    let nx = ay * bz - az * by
                    let ny = az * bx - ax * bz
                    let nz = ax * by - ay * bx
                    const n = Math.hypot(nx, ny, nz) || 1
                    nx /= n
                    ny /= n
                    nz /= n
                    const o = (rj * RX + ri) * 3
                    rnor[o] = nx
                    rnor[o + 1] = ny
                    rnor[o + 2] = nz
                }
            }
        }

        const render = (time: number) => {
            if (!tA || !tB || W === 0) return
            const live = liveRef.current
            const a = readAdv()
            syncTexture(live, a)
            buildRender()
            gl.bindBuffer(gl.ARRAY_BUFFER, posBuf)
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, rpos)
            gl.bindBuffer(gl.ARRAY_BUFFER, norBuf)
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, rnor)
            const halfX = Wn / 2
            const halfY = Hn / 2
            const idxCount = indices.length

            // shadow
            gl.bindFramebuffer(gl.FRAMEBUFFER, tA.fb)
            gl.viewport(0, 0, tA.w, tA.h)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.disable(gl.DEPTH_TEST)
            gl.disable(gl.CULL_FACE)
            gl.enable(gl.BLEND)
            gl.blendEquation(gl.MAX)
            gl.blendFunc(gl.ONE, gl.ONE)
            gl.useProgram(P.shadow.p)
            gl.uniform2f(P.shadow.u.uHalf, halfX, halfY)
            gl.uniform4f(
                P.shadow.u.uOff,
                (a.shadowOffset * 0.6) / S,
                a.shadowOffset / S,
                0.3,
                0.42
            )
            gl.uniform1f(P.shadow.u.uFade, 1.0)
            gl.bindVertexArray(meshVao)
            gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0)
            gl.blendEquation(gl.FUNC_ADD)
            gl.disable(gl.BLEND)

            // blur
            gl.bindVertexArray(fullVao)
            gl.useProgram(P.blur.p)
            gl.activeTexture(gl.TEXTURE0)
            gl.uniform1i(P.blur.u.uT, 0)
            // Radii in shadow texels, which are 2 CSS px each.
            const r1 = Math.max(0.5, a.shadowBlur / 2)
            const r2 = Math.max(0.5, a.liftBlur / 2)
            gl.uniform2f(P.blur.u.uR, r1, r2)
            gl.bindFramebuffer(gl.FRAMEBUFFER, tB.fb)
            gl.viewport(0, 0, tB.w, tB.h)
            gl.bindTexture(gl.TEXTURE_2D, tA.tex)
            gl.uniform2f(P.blur.u.uStep, 1 / tA.w, 0)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            gl.bindFramebuffer(gl.FRAMEBUFFER, tA.fb)
            gl.viewport(0, 0, tA.w, tA.h)
            gl.bindTexture(gl.TEXTURE_2D, tB.tex)
            gl.uniform2f(P.blur.u.uStep, 0, 1 / tA.h)
            gl.drawArrays(gl.TRIANGLES, 0, 3)

            // table + shadow
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.viewport(0, 0, canvas.width, canvas.height)
            gl.clearDepth(1)
            gl.clear(gl.DEPTH_BUFFER_BIT)
            gl.useProgram(P.bg.p)
            gl.bindTexture(gl.TEXTURE_2D, tA.tex)
            gl.uniform1i(P.bg.u.uS, 0)
            const bg = parseColor(live.background, [0, 0, 0])
            gl.uniform3f(P.bg.u.uBg, bg[0], bg[1], bg[2])
            gl.uniform1f(P.bg.u.uSee, seeThrough(live.background) ? 1 : 0)
            gl.uniform1f(P.bg.u.uOp, (clamp(a.shadowOpacity, 0, 100) / 100) * sheetAlpha)
            gl.drawArrays(gl.TRIANGLES, 0, 3)

            // sheet
            gl.enable(gl.DEPTH_TEST)
            gl.depthFunc(gl.LESS)
            gl.frontFace(gl.CW)
            if (sheetAlpha < 1) {
                gl.enable(gl.BLEND)
                gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            }
            gl.useProgram(P.sheet.p)
            const su = P.sheet.u
            gl.uniform2f(su.uHalf, halfX, halfY)
            gl.uniform1f(su.uD, Dcam)
            gl.bindTexture(gl.TEXTURE_2D, printTex)
            gl.uniform1i(su.uTex, 0)
            const back = parseColor(a.backColor, [0.925, 0.91, 0.88])
            gl.uniform3f(su.uBack, back[0], back[1], back[2])
            const rim = parseColor(a.rimColor, [0.85, 0.835, 0.815])
            gl.uniform3f(su.uRim, rim[0], rim[1], rim[2])
            gl.uniform3f(su.uLight, light[0], light[1], light[2])
            gl.uniform4f(
                su.uShade,
                clamp(a.ambient, 0, 100) / 100,
                clamp(a.specular, 0, 100) / 100,
                clamp(a.sheen, 0, 100) / 100,
                Math.max(0.01, a.sheenWidth / 100)
            )
            gl.uniform2f(su.uSheenC, (a.sheenX / 100 - 0.5) * Wn, (a.sheenY / 100 - 0.5) * Hn)
            // A full-bleed image gets no edge hairline: a huge scale pushes the rim below a pixel.
            const rimK = fullBleed ? 1e6 : 1
            gl.uniform2f(su.uRimPx, ASP * S * dpr * rimK, S * dpr * rimK)
            gl.uniform1f(su.uAlpha, sheetAlpha)
            gl.bindVertexArray(meshVao)
            gl.uniform1f(su.uPass, 0)
            gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0)
            // The smoothed edge, blended over the table or the layer under it, without writing depth.
            gl.enable(gl.BLEND)
            gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            gl.depthMask(false)
            gl.uniform1f(su.uPass, 1)
            gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0)
            gl.depthMask(true)
            gl.disable(gl.DEPTH_TEST)
            gl.disable(gl.BLEND)

            // grain + vignette
            const vig = clamp(a.vignette, 0, 100) / 100
            const grain = clamp(a.grain, 0, 100) / 100
            if (vig > 0 || grain > 0) {
                gl.enable(gl.BLEND)
                gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
                gl.useProgram(P.over.p)
                gl.uniform2f(P.over.u.uRes, canvas.width, canvas.height)
                gl.uniform1f(P.over.u.uVig, vig)
                gl.uniform1f(P.over.u.uGrain, grain)
                gl.uniform1f(P.over.u.uTime, time / 1000)
                gl.bindVertexArray(fullVao)
                gl.drawArrays(gl.TRIANGLES, 0, 3)
                gl.disable(gl.BLEND)
            }
            gl.bindVertexArray(null)
        }

        const presimRest = (a: any) => {
            const i = inset(argmax((x, y) => x + 1.2 * y))
            grab(i, "rest")
            hand.z = hand.pz = 0.04
            syncEnv(a)
            for (let s = 0; s < 300; s++) physStep(STEP, 1)
        }

        // A new Image Width / Image Height: new rest lengths and collision sizes for the same grid,
        // a print texture of the new shape, and the sheet laid back down flat at home so it never
        // springs violently to its new size.
        const syncAspect = (a: any) => {
            const asp = aspectOf(liveRef.current)
            if (asp === ASP) return
            ASP = asp
            DXS = ASP / (NX - 1)
            for (let c = 0; c < NC; c++)
                CR[c] = Math.hypot((gi[CB[c]] - gi[CA[c]]) * DXS, (gj[CB[c]] - gj[CA[c]]) * DYS)
            COL_R = 0.95 * Math.min(DXS, DYS)
            SIDE_EPS = 0.05 * COL_R
            SIDE_GAP = 0.5 * COL_R
            UNTANGLE_GAP = 0.25 * COL_R
            ;[printCanvas.width, printCanvas.height] = texSize(ASP)
            texKey = ""
            stillFrames = 0
            if (laid) {
                release()
                computeView(a)
                layHome(a, 0)
            }
        }

        const resize = () => {
            const w = root.offsetWidth
            const h = root.offsetHeight
            if (!w || !h) return
            W = w
            H = h
            // Zoomed in on Framer's canvas the frame is shown larger than its layout box; draw at the
            // shown size (up to 2×) so the print stays sharp instead of being stretched.
            shown = clamp(root.getBoundingClientRect().width / w, 1, 2)
            dpr = Math.min(2, (window.devicePixelRatio || 1) * shown)
            canvas.width = Math.max(1, Math.round(W * dpr))
            canvas.height = Math.max(1, Math.round(H * dpr))
            dropTarget(tA)
            dropTarget(tB)
            // The shadow is all blur, so it is drawn at half the CSS size whatever the screen density.
            const sw = Math.max(1, Math.round(W / 2))
            const sh = Math.max(1, Math.round(H / 2))
            tA = makeTarget(sw, sh)
            tB = makeTarget(sw, sh)
            const a = readAdv()
            computeView(a)
            if (!laid) {
                laid = true
                layHome(a, 0)
                if (reduced) presimRest(a)
            }
            render(performance.now())
        }
        let shown = 1
        const ro = new ResizeObserver(resize)
        ro.observe(root)
        resize()

        // ── loop ──
        let raf = 0
        let last = 0
        let acc = 0
        let ringOp = 0
        let zoomCheck = 0
        let frameNo = 0
        let lastLive: any = null
        let visible = true
        const frame = (now: number) => {
            if (!visible) {
                raf = 0
                return
            }
            raf = requestAnimationFrame(frame)
            // At most 60 draws a second: a 120/144 Hz screen would otherwise double every cost for
            // motion it cannot show better. The skipped time is carried into the next frame's dt.
            if (last && now - last < 12) return
            const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 0
            last = now
            if (!laid || W === 0) return
            // Canvas zoom is a transform, which the ResizeObserver never sees: check it twice a second.
            if (now - zoomCheck > 500) {
                zoomCheck = now
                const s = clamp(root.getBoundingClientRect().width / W, 1, 2)
                if (Math.abs(s - shown) > 0.05) resize()
            }
            const live = liveRef.current
            const a = readAdv()
            syncAspect(a)
            computeView(a)
            syncEnv(a)

            hand.px = hand.x
            hand.py = hand.y
            hand.pz = hand.z
            hand.pyaw = hand.yaw

            // relay (only when the sheet got lost or crumpled)
            if (relay >= 0) {
                relay += dt
                if (relay >= 0.25 && !relaid) {
                    relaid = true
                    release()
                    layHome(a, 0.12)
                }
                sheetAlpha = relay < 0.25 ? 1 - relay / 0.25 : Math.min(1, (relay - 0.25) / 0.3)
                if (relay >= 0.55) {
                    relay = -1
                    sheetAlpha = 1
                }
            }

            if (user.active && hand.owner === "user") {
                const lift = a.liftHeight / 100
                hand.z += (lift - hand.z) * (1 - Math.exp(-dt / 0.12))
                let [tx, ty] = unproject(ptr.x, ptr.y, hand.z)
                if (live.keepInFrame !== false) {
                    // The hand stops at the frame edge too, so the pointer can't drag the sheet off.
                    const f = Math.max(Dcam - hand.z, 0.2 * Dcam) / Dcam
                    tx = clamp(tx, -(Wn / 2) * f + EDGE, (Wn / 2) * f - EDGE)
                    ty = clamp(ty, -(Hn / 2) * f + EDGE, (Hn / 2) * f - EDGE)
                }
                const kf = 1 - Math.exp(-dt * 35)
                hand.x += (tx - hand.x) * kf
                hand.y += (ty - hand.y) * kf
            } else if (!reduced && relay < 0) {
                if (ghost.wait > 0) {
                    ghost.wait -= dt
                    if (ghost.wait <= 0) {
                        ghost.wait = 0
                        ghost.gt = 0
                        ghost.beat = -1
                        if (needsRelay()) {
                            relay = 0
                            relaid = false
                        }
                    }
                } else {
                    const spd = clamp(live.speed ?? 50, 0, 100) / 50
                    const dtS = dt * spd * (CYCLE / Math.max(0.5, a.cycleMs / 1000))
                    updateGhost(dtS, a)
                }
            }

            // pointer hover
            overT = ptr.in && !user.active && pick(ptr.x, ptr.y) >= 0 ? 1 : 0
            over += (overT - over) * (1 - Math.exp(-dt / 0.1))
            const hv = clamp(a.hover, 0, 100) / 50
            env.hoverH = user.active ? 0 : 0.035 * hv * over
            if (env.hoverH > 0) {
                const [hx, hy] = unproject(ptr.x, ptr.y, 0)
                env.hx = hx
                env.hy = hy
            }
            canvas.style.cursor = user.active ? "grabbing" : overT && hv > 0 ? "grab" : "default"

            // Asleep: the sheet has come to rest and nothing holds it, so there is nothing new to
            // simulate or draw. A grab, the pointer, a prop change or a loaded image wakes it.
            if (live !== lastLive) {
                lastLive = live
                stillFrames = 0
            }
            // A hand that holds the sheet still (the ghost at Speed 0) is not motion.
            const handMoved =
                hand.idx >= 0 &&
                Math.abs(hand.x - hand.px) + Math.abs(hand.y - hand.py) + Math.abs(hand.z - hand.pz) +
                    Math.abs(hand.yaw - hand.pyaw) > 1e-7
            const ringT = hand.owner === "ghost" ? clamp(a.ringOpacity, 0, 100) / 100 : 0
            const busy =
                handMoved || user.active || relay >= 0 || Math.abs(over - overT) > 1e-3 || Math.abs(ringOp - ringT) > 1e-3
            if (busy) stillFrames = 0
            // Rest square: a let-go sheet lying on the table eases round until its edges are level.
            if (straighten(dt, a)) stillFrames = 0
            if (stillFrames > 30) {
                acc = 0
                return
            }

            // physics
            acc += dt
            let n = Math.floor(acc / STEP)
            if (n > 8) {
                n = 8
                acc = 0
            } else acc -= n * STEP
            for (let s = 0; s < n; s++) physStep(STEP, (s + 1) / n)
            // Every other frame is enough to unwind a pinch, at half the cost.
            if (n > 0 && (++frameNo & 1) === 1) untangle()
            if (n === 0 && hand.idx >= 0) {
                pin(hand.idx, hand.x, hand.y, hand.z)
                prev[hand.idx * 3] = pos[hand.idx * 3]
                prev[hand.idx * 3 + 1] = pos[hand.idx * 3 + 1]
                prev[hand.idx * 3 + 2] = pos[hand.idx * 3 + 2]
            }
            if (n > 0) {
                let m = 0
                for (let i = 0; i < N * 3; i++) {
                    const d = Math.abs(pos[i] - prev[i])
                    if (d > m) m = d
                }
                // Under 1e-5 sheet heights a step is far below a pixel.
                stillFrames = m < 1e-5 ? stillFrames + 1 : 0
            }

            render(now)

            // ghost grab ring
            const showRing = hand.owner === "ghost" ? clamp(a.ringOpacity, 0, 100) / 100 : 0
            ringOp += (showRing - ringOp) * (1 - Math.exp(-dt / 0.08))
            if (hand.idx >= 0) {
                const k = hand.idx * 3
                const [sx, sy] = project(pos[k], pos[k + 1], pos[k + 2])
                ring.style.transform = `translate(${sx - 6}px, ${sy - 6}px)`
            }
            ring.style.opacity = String(ringOp)
        }
        // Pause the sim while off screen; resume without a dt jump.
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting
            if (visible && !raf) {
                last = 0
                raf = requestAnimationFrame(frame)
            }
        })
        io.observe(root)
        raf = requestAnimationFrame(frame)

        return () => {
            cancelAnimationFrame(raf)
            io.disconnect()
            ro.disconnect()
            canvas.removeEventListener("pointerdown", onDown)
            canvas.removeEventListener("pointermove", onMove)
            canvas.removeEventListener("pointerleave", onLeave)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            dropTarget(tA)
            dropTarget(tB)
            gl.deleteTexture(printTex)
            gl.deleteBuffer(posBuf)
            gl.deleteBuffer(norBuf)
            gl.deleteBuffer(uvBuf)
            gl.deleteBuffer(idxBuf)
            gl.deleteVertexArray(meshVao)
            gl.deleteVertexArray(fullVao)
            gl.deleteProgram(P.sheet.p)
            gl.deleteProgram(P.shadow.p)
            gl.deleteProgram(P.blur.p)
            gl.deleteProgram(P.bg.p)
            gl.deleteProgram(P.over.p)
        }
    }, [])

    return (
        <div
            ref={rootRef}
            style={{
                position: "relative",
                // Fills its frame; the sheet sizes itself to the frame. aspectRatio only applies
                // when the parent leaves the height open.
                width: "100%",
                height: "100%",
                aspectRatio: "1200 / 800",
                overflow: "hidden",
                background,
                ...style,
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    display: "block",
                    touchAction: "none",
                }}
            />
            <div
                ref={ringRef}
                style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    width: 12,
                    height: 12,
                    boxSizing: "border-box",
                    borderRadius: "50%",
                    border: "1.5px solid #6B6765",
                    background: "rgba(255,255,255,0.55)",
                    pointerEvents: "none",
                    opacity: 0,
                    willChange: "transform, opacity",
                }}
            />
        </div>
    )
}

const __originkitPresetProps = {
  image: DEFAULT_IMAGE,
  caption: "Mubashir PP",
};

export default function DraggableClothPrint(props: Record<string, unknown>) {
  return <__OriginkitBase_DraggableClothPrint {...(__originkitPresetProps as Record<string, unknown>)} {...props} />;
}
