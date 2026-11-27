/* eslint-disable */
// Carousel — Originkit
// Delivered by Originkit · stack: nextjs
"use client";

import * as React from "react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"

/**
 * Turntable carousel: cards on a ring that drift at rest, give under the
 * pointer, and can be swiped round. Nothing ever leaves the frame: the cards
 * go round, out to one side, back and small, round to the other side and
 * forward again, so it is endless; the swipe never runs out.
 *
 * Three motions, three nested elements, one transform each: the slot carries
 * the place on the ring (the drag), the floater the drift (a CSS animation),
 * the card the press (a pair of springs). A flick looks ahead of the release
 * and can carry two cards. Arrow keys step when it has focus.
 *
 * Portfolio change: a card can carry `content` (any React node, laid out at
 * card size and scaled with the ring) instead of a photo, so text cards stay
 * real, crisp DOM text. Remote sample photos were removed.
 */

export interface Shot {
    /** Photo URL. Optional when `content` is given. */
    image?: string
    /** Which band of the photo's crop shows: −250 shows its bottom, 250 its top, 0 the centre. */
    offsetY?: number
    /** Rendered inside the card at its design size (cardWidth × cardHeight), scaled with the ring. */
    content?: React.ReactNode
    /** Accessible name for the card. */
    label?: string
}

interface CarouselProps {
    items: Shot[]
    start: number
    /** Card size in stage px at the reference frame; scales with the frame like everything else. */
    cardWidth?: number
    cardHeight?: number
    /** Space between neighbouring cards at the front, in stage px. 0 is the designed ring. */
    gap?: number
    depth: number
    corner: number
    sink: number
    /** Float (idle drift), Spin (seconds per self-turn, 0 off) and Settle (snap speed after a swipe). */
    motion?: Partial<typeof DEFAULT_MOTION>
    background: string
    sound: boolean
    soundVolume: number
    /** Card shadow colour. */
    shadow?: string
    onChange?: (index: number) => void
    style?: React.CSSProperties
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

const CARD_W = 206
const CARD_H = 292
/* Ring radius in stage px at Gap 0: the designed spacing. Gap widens or tucks it. */
const SPREAD = 138
const DEFAULT_MOTION = { float: 15, spin: 0, settle: 50 }
const STAGE_W = 476
const STAGE_H = 340
const DEPTH_MAX = 150
/* A card at the back rides up as well as shrinking: a ring seen from slightly above. */
const LEAN = 38
/* px of drag to turn the ring one position */
const PULL = 140
/* how far ahead of the release a throw looks, in ms, and how many cards it may skip */
const TOSS = 150
const MOST = 2
const BASE = 620

/* Every card at its own angle; drift periods deliberately awkward so no two cards move together. */
const ANGLE = [-4.2, 2.6, -1.4, 3.8, 1.7, -2.9, 0.9, -3.4]
const PERIOD = [4.7, 5.9, 6.7, 5.3, 7.1, 6.1, 5.6, 6.4]

/* How long it takes, as a multiplier on the tuned duration: 50 is exactly 1. */
const rate = (speed: number) => 1.6 - (speed / 100) * 1.2
const out = (t: number) => 1 - (1 - t) ** 4

type Spot = { x: number; y: number; s: number; z: number }

/* Where a card sits, given where the ring is. `f` is 1 at the front and 0 at
   the back, and drives size, lean and paint order together. */
const spotOf = (i: number, n: number, turn: number, orbit: number, depth: number): Spot => {
    const th = (i - turn) * ((Math.PI * 2) / n)
    const f = (Math.cos(th) + 1) / 2
    return {
        x: Math.sin(th) * orbit,
        y: -(1 - f) * LEAN,
        s: mix(1 - clamp(depth, 0, DEPTH_MAX) / 200, 1, f),
        z: Math.round(f * 100),
    }
}

// `k` is screen px per stage px: the ring is laid out at the size it is shown.
const write = (el: HTMLElement, sp: Spot, angle: number, k: number) => {
    el.style.transform = `translate(-50%, -50%) translate(${(sp.x * k).toFixed(2)}px, ${(sp.y * k).toFixed(2)}px) rotate(${angle}deg) scale(${sp.s.toFixed(4)})`
    el.style.zIndex = String(sp.z)
}

const offsetShare = (v: unknown) => {
    const o = clamp(typeof v === "number" && Number.isFinite(v) ? v : 0, -250, 250)
    return 0.5 - (o / 250) * 0.5
}

const css = `
.car-track { position: absolute; inset: 0; outline: none; cursor: grab; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.car-track[data-held="true"] { cursor: grabbing; }
.car-track:focus-visible .car-slot[data-front="true"] .car-card { box-shadow: 0 0 0 2px #534fff, var(--car-sh); }
.car-slot { position: absolute; left: 50%; top: 50%; }
.car-float { width: 100%; height: 100%; animation: car-drift 6s ease-in-out infinite; }
.car-card { position: relative; width: 100%; height: 100%; overflow: hidden; background-color: #111111; background-size: cover; background-position: center; box-shadow: var(--car-sh); }
.car-sheen { position: absolute; inset: 0; pointer-events: none; }
@keyframes car-drift {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(calc(-1 * var(--lift))) rotate(var(--sway)); }
}
@media (prefers-reduced-motion: reduce) { .car-float { animation: none; } }
`

/* ---- Spring: 0..100 into stiffness and per-frame decay. Parks once settled. */
const springOf = (tune: number) => ({ k: 0.08 + (tune / 100) * 0.16, d: 0.62 + (tune / 100) * 0.2 })

function useSpring(target: number, tune = 50, instant = false) {
    const [at, setAt] = useState(target)
    const cur = useRef(target)
    const vel = useRef(0)
    const raf = useRef(0)

    useEffect(() => {
        if (instant) {
            cur.current = target
            vel.current = 0
            setAt(target)
            return
        }
        const { k, d } = springOf(tune)
        let prev = 0
        const tick = (t: number) => {
            const dt = prev ? clamp((t - prev) / 16.67, 0, 2.5) : 1
            prev = t
            vel.current += (target - cur.current) * k * dt
            vel.current *= Math.pow(d, dt)
            cur.current += vel.current * dt
            if (Math.abs(target - cur.current) < 0.002 && Math.abs(vel.current) < 0.002) {
                cur.current = target
                vel.current = 0
                setAt(target)
                raf.current = 0
                return
            }
            setAt(cur.current)
            raf.current = requestAnimationFrame(tick)
        }
        raf.current = requestAnimationFrame(tick)
        return () => {
            cancelAnimationFrame(raf.current)
            raf.current = 0
        }
    }, [target, tune, instant])

    return at
}

/* ---- Sound: tiny synthesized tick, only when `sound` is on and only from a gesture. */
let tickAt = 0

function playTick(volume = 0.5, pitch = 1) {
    if (typeof window === "undefined" || volume <= 0) return
    const stamp = Date.now()
    if (stamp - tickAt < 45) return
    tickAt = stamp
    try {
        const w = window as any
        const AC = w.AudioContext || w.webkitAudioContext
        if (!AC) return
        const ctx: AudioContext = (w.__okAudio = w.__okAudio || new AC())
        if (ctx.state === "suspended") ctx.resume()
        const t0 = ctx.currentTime
        const outG = ctx.createGain()
        outG.gain.value = Math.min(1, volume) * 0.4
        outG.connect(ctx.destination)
        const o = ctx.createOscillator()
        const g = ctx.createGain()
        o.type = "triangle"
        o.frequency.setValueAtTime(1900 * pitch, t0)
        o.frequency.exponentialRampToValueAtTime(1500 * pitch, t0 + 0.04)
        g.gain.setValueAtTime(0.0001, t0)
        g.gain.exponentialRampToValueAtTime(0.45, t0 + 0.006)
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04)
        o.connect(g)
        g.connect(outG)
        o.start(t0)
        o.stop(t0 + 0.06)
    } catch {
        /* audio blocked or unsupported: stay silent */
    }
}

function __OriginkitBase_Carousel(props: CarouselProps) {
    const { items, start, cardWidth = CARD_W, cardHeight = CARD_H, gap = 0, depth, corner, sink, motion, background, sound, soundVolume, shadow = "rgba(0, 0, 0, 0.55)", style } = props
    const { float, spin, settle } = { ...DEFAULT_MOTION, ...motion }
    const list = items || []
    const n = Math.max(1, list.length)
    const opensOn = clamp(Math.round(start) - 1, 0, n - 1)
    const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : d)
    const cw = clamp(num(cardWidth, CARD_W), 60, 480)
    const ch = clamp(num(cardHeight, CARD_H), 60, 600)
    const gapPx = clamp(num(gap, 0), -100, 200)
    const orbit = Math.max(0, SPREAD + (n > 1 ? gapPx / Math.max(0.35, Math.abs(Math.sin((Math.PI * 2) / n))) : 0))

    const root = useRef<HTMLDivElement | null>(null)
    const [frame, setFrame] = useState({ w: 480, h: 320 })
    const [still, setStill] = useState(false)
    useEffect(() => {
        setStill(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
        const el = root.current
        if (!el) return
        const ro = new ResizeObserver(() => el.clientWidth && el.clientHeight && setFrame({ w: el.clientWidth, h: el.clientHeight }))
        ro.observe(el)
        return () => ro.disconnect()
    }, [])
    const scale = Math.min(frame.w / STAGE_W, frame.h / STAGE_H)
    const fit = Math.max(0.1, scale)

    const slots = useRef<(HTMLDivElement | null)[]>([])
    /* Where the ring is, in card steps. Not clamped and not wrapped. */
    const turn = useRef(opensOn)
    const raf = useRef(0)
    const drag = useRef<{ x0: number; t0: number; last: number; t: number; vx: number; k: number; far: number; hit: number } | null>(null)
    const [held, setHeld] = useState(false)
    const [front, setFront] = useState(opensOn)
    const frontRef = useRef(opensOn)
    const live = useRef({ sound, soundVolume, onChange: props.onChange })
    live.current = { sound, soundVolume, onChange: props.onChange }

    const wrapIndex = (t: number) => ((Math.round(t) % n) + n) % n

    const paint = useCallback(
        (byHand = false) => {
            slots.current.forEach((el, i) => el && write(el, spotOf(i, n, turn.current, orbit, depth), ANGLE[i % ANGLE.length], fit))
            const f = wrapIndex(turn.current)
            if (f !== frontRef.current) {
                frontRef.current = f
                setFront(f)
                if (byHand) {
                    const { sound: on, soundVolume: vol, onChange: cb } = live.current
                    if (on) playTick(vol, 0.9 + (f / Math.max(1, n - 1)) * 0.3)
                    cb?.(f)
                }
            }
        },
        [orbit, depth, n, fit]
    )

    useLayoutEffect(() => paint(), [paint])
    useEffect(() => () => cancelAnimationFrame(raf.current), [])

    useLayoutEffect(() => {
        cancelAnimationFrame(raf.current)
        turn.current = opensOn
        paint()
    }, [opensOn, n])

    /* The ring turning itself. Held pauses it. */
    useEffect(() => {
        if (!spin || still || held) return
        let id = 0
        let prev = 0
        const step = (t: number) => {
            if (prev) turn.current += ((t - prev) / 1000) * (n / spin)
            prev = t
            paint()
            id = requestAnimationFrame(step)
        }
        id = requestAnimationFrame(step)
        return () => cancelAnimationFrame(id)
    }, [spin, still, held, paint, n])

    /* The settle: quart-out from wherever the ring is now to a whole position. */
    const glide = (to: number) => {
        cancelAnimationFrame(raf.current)
        const from = turn.current
        if (still || from === to) {
            turn.current = to
            paint(true)
            return
        }
        const ms = BASE * rate(clamp(settle, 0, 100))
        const t0 = performance.now()
        const tick = (now: number) => {
            const p = Math.min(1, (now - t0) / ms)
            turn.current = mix(from, to, out(p))
            paint(true)
            if (p < 1) raf.current = requestAnimationFrame(tick)
        }
        raf.current = requestAnimationFrame(tick)
    }

    const down = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return
        cancelAnimationFrame(raf.current)
        const r = root.current
        const outer = r && r.clientWidth ? r.getBoundingClientRect().width / r.clientWidth : 1
        const slot = (e.target as HTMLElement | null)?.closest?.(".car-slot")
        const hit = slot ? slots.current.indexOf(slot as HTMLDivElement) : -1
        drag.current = { x0: e.clientX, t0: turn.current, last: e.clientX, t: e.timeStamp, vx: 0, k: (scale || 1) * outer, far: 0, hit }
        setHeld(true)
        try {
            e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
            /* not a live pointer */
        }
    }

    const move = (e: React.PointerEvent) => {
        const g = drag.current
        if (!g) return
        const dx = (e.clientX - g.x0) / g.k
        g.far = Math.max(g.far, Math.abs(e.clientX - g.x0))
        const dt = Math.max(1, e.timeStamp - g.t)
        g.vx = (g.vx + (e.clientX - g.last) / g.k / dt) / 2
        g.last = e.clientX
        g.t = e.timeStamp
        turn.current = g.t0 - dx / PULL
        paint(true)
    }

    const up = () => {
        const g = drag.current
        if (!g) return
        drag.current = null
        setHeld(false)
        // A click on a card that isn't in front turns the ring the short way round to it.
        if (g.far < 5) {
            const at = Math.round(turn.current)
            let d = g.hit < 0 ? 0 : (((g.hit - wrapIndex(at)) % n) + n) % n
            if (d > n / 2) d -= n
            glide(at + d)
            return
        }
        const carry = clamp((-g.vx * TOSS) / PULL, -MOST, MOST)
        glide(Math.round(turn.current + carry))
    }

    const key = (e: React.KeyboardEvent) => {
        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
        if (!d) return
        e.preventDefault()
        glide(Math.round(turn.current) + d)
    }

    const r = clamp(corner, 0, 40) * fit
    const lift = ((clamp(float, 0, 100) / 100) * 16 * fit).toFixed(2)
    const sway = ((clamp(float, 0, 100) / 100) * 1.4).toFixed(2)
    const cardWpx = cw * fit
    const cardHpx = ch * fit
    const spills = cw > CARD_W || ch > CARD_H || gapPx > 0

    return (
        <div
            ref={root}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                ...style,
                overflow: spills ? "visible" : "hidden",
                background,
                ["--car-sh" as string]: `0 ${(14 * fit).toFixed(2)}px ${(32 * fit).toFixed(2)}px ${(-8 * fit).toFixed(2)}px ${shadow}`,
            }}
        >
            <style>{css}</style>
            <div
                style={{
                    position: "absolute",
                    left: "50%",
                    top: "50%",
                    width: STAGE_W * fit,
                    height: STAGE_H * fit,
                    marginLeft: (-STAGE_W * fit) / 2,
                    marginTop: (-STAGE_H * fit) / 2,
                }}
            >
                <div
                    className="car-track"
                    data-held={held}
                    role="group"
                    aria-label={`Card carousel, ${front + 1} of ${n}`}
                    aria-roledescription="carousel"
                    tabIndex={0}
                    onKeyDown={key}
                    onPointerDown={down}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                >
                    {list.map((shot, i) => (
                        <div
                            key={i}
                            ref={(el) => {
                                slots.current[i] = el
                            }}
                            className="car-slot"
                            data-front={front === i}
                            aria-label={shot.label}
                            style={{ width: cardWpx, height: cardHpx }}
                        >
                            <div
                                className="car-float"
                                style={
                                    {
                                        perspective: `${800 * fit}px`,
                                        animationName: float <= 0 ? "none" : undefined,
                                        animationDuration: `${PERIOD[i % PERIOD.length]}s`,
                                        "--lift": `${lift}px`,
                                        "--sway": `${sway}deg`,
                                    } as React.CSSProperties
                                }
                            >
                                <Card
                                    image={shot.image}
                                    offsetY={shot.offsetY}
                                    corner={r}
                                    sink={sink}
                                    k={fit}
                                    off={held || still}
                                    still={still}
                                    designW={cw}
                                    designH={ch}
                                >
                                    {shot.content}
                                </Card>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

/* One card; the press tilt is a pair of springs. At rest it costs nothing. */
function Card(props: {
    image?: string
    offsetY?: number
    corner: number
    sink: number
    k: number
    off: boolean
    still: boolean
    designW: number
    designH: number
    children?: React.ReactNode
}) {
    const { image, offsetY, corner, sink, k, off, still, designW, designH, children } = props
    const skin = useRef<HTMLDivElement | null>(null)
    const [pt, setPt] = useState({ x: 0, y: 0 })
    const [on, setOn] = useState(false)

    const liveP = on && !off
    const sx = useSpring(liveP ? pt.x : 0, 50, still)
    const sy = useSpring(liveP ? pt.y : 0, 50, still)
    const lit = useSpring(liveP ? 1 : 0, 50, still)

    const deep = clamp(sink, 0, 100) / 100
    const max = deep * 13
    // It sinks, it does not lift: the point you are over goes away.
    const rx = -sy * max
    const ry = sx * max
    const px = ((sx + 1) / 2) * 100
    const py = ((sy + 1) / 2) * 100
    const dark = deep * 0.5 * lit
    const rim = deep * 0.16 * lit

    const track = (e: React.PointerEvent) => {
        const el = skin.current
        if (!el) return
        const b = el.getBoundingClientRect()
        setPt({
            x: clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1),
            y: clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1),
        })
        setOn(true)
    }

    return (
        <div
            ref={skin}
            className="car-card"
            onPointerMove={track}
            onPointerOut={(e) => {
                const el = skin.current
                const to = e.relatedTarget as Node | null
                if (!el || !to || !el.contains(to)) setOn(false)
            }}
            onPointerCancel={() => setOn(false)}
            style={{
                borderRadius: corner,
                backgroundImage: image ? `url(${JSON.stringify(image)})` : undefined,
                backgroundPosition: `50% ${(offsetShare(offsetY) * 100).toFixed(2)}%`,
                transform: `translateZ(${(-10 * deep * lit * k).toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`,
            }}
        >
            {children != null && (
                // Laid out at the card's design size and scaled with the ring, so text keeps its proportions.
                <div
                    style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        width: designW,
                        height: designH,
                        transform: `scale(${k})`,
                        transformOrigin: "0 0",
                    }}
                >
                    {children}
                </div>
            )}
            <span
                className="car-sheen"
                aria-hidden="true"
                style={{
                    borderRadius: corner,
                    backgroundImage: `radial-gradient(44% 36% at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(9, 14, 28, ${dark.toFixed(3)}) 0%, rgba(9, 14, 28, 0) 100%), radial-gradient(54% 44% at ${(100 - px).toFixed(1)}% ${(100 - py).toFixed(1)}%, rgba(255, 255, 255, ${rim.toFixed(3)}) 0%, rgba(255, 255, 255, 0) 100%)`,
                }}
            />
        </div>
    )
}

const PRESET = {
    start: 1,
    cardWidth: CARD_W,
    cardHeight: CARD_H,
    gap: 0,
    depth: 100,
    corner: 20,
    sink: 50,
    motion: DEFAULT_MOTION,
    background: "#00000000",
    sound: false,
    soundVolume: 0.5,
}

export default function TurntableCarousel(props: Partial<CarouselProps> & { items: Shot[] }) {
    return <__OriginkitBase_Carousel {...(PRESET as CarouselProps)} {...props} />
}
