'use client'

import { useEffect, useState } from 'react'

export type Weather = 'clear' | 'cloudy' | 'fog' | 'rain' | 'storm'
export type Sky = { weather: Weather | null; isDay: boolean; temp: number | null }

// Gamiton kung dili mo-allow og location
const FALLBACK = { lat: 14.5995, lon: 120.9842 } // Manila

function toWeather(code: number): Weather {
  if (code >= 95) return 'storm'
  if (code >= 51) return 'rain' // ambon, ulan, snow
  if (code >= 45) return 'fog'
  if (code >= 2) return 'cloudy'
  return 'clear'
}

const isDaytime = () => {
  const h = new Date().getHours()
  return h >= 6 && h < 18
}

export function useSky(): Sky {
  const [sky, setSky] = useState<Sky>({ weather: null, isDay: true, temp: null })

  useEffect(() => {
    let active = true
    let pos = FALLBACK

    // Ang adlaw/gabii mosunod sa orasan bisan walay internet
    const tick = () => setSky((s) => (s.weather ? { ...s } : { ...s, isDay: isDaytime() }))

    const load = async () => {
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lon}&current=temperature_2m,weather_code,is_day`,
        )
        if (!res.ok) throw new Error(String(res.status))
        const { current } = await res.json()
        if (active) {
          setSky({
            weather: toWeather(current.weather_code),
            isDay: current.is_day === 1,
            temp: Math.round(current.temperature_2m),
          })
        }
      } catch {
        if (active) setSky({ weather: null, isDay: isDaytime(), temp: null })
      }
    }

    tick()
    load()
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        pos = { lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }
        load()
      },
      () => {},
      { maximumAge: 3_600_000, timeout: 10_000 },
    )

    const clock = setInterval(tick, 60_000)
    const refresh = setInterval(load, 10 * 60_000)
    return () => {
      active = false
      clearInterval(clock)
      clearInterval(refresh)
    }
  }, [])

  return sky
}

export const LABEL: Record<Weather, string> = {
  clear: 'Klaro ang langit',
  cloudy: 'Pag-panganod',
  fog: 'Gabon',
  rain: 'Nag-ulan',
  storm: 'Naay kilat ug ulan',
}

// Itom-itom tanan para mabasa gihapon ang puti nga text
function background({ weather, isDay }: Sky) {
  const wet = weather === 'rain' || weather === 'storm'
  const grey = weather === 'cloudy' || weather === 'fog'
  if (isDay) {
    if (wet) return 'linear-gradient(135deg,#334155,#1e293b)'
    if (grey) return 'linear-gradient(135deg,#475569,#334e68)'
    return 'linear-gradient(135deg,#0369a1,#1d4ed8 60%,#4338ca)'
  }
  if (wet) return 'linear-gradient(135deg,#0f172a,#020617)'
  if (grey) return 'linear-gradient(135deg,#1e293b,#111827)'
  return 'linear-gradient(135deg,#172554,#1e1b4b 55%,#3b0764)'
}

const spread = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 53.3) % 100, d: (i % 7) * 0.23 }))

const CLOUDS = [
  { top: 4, w: 190, t: 35, at: 0.12, o: 0.3 },
  { top: 48, w: 290, t: 48, at: 0.42, o: 0.18 },
  { top: 16, w: 130, t: 28, at: 0.66, o: 0.4 },
  { top: 30, w: 230, t: 40, at: 0.85, o: 0.24 },
]
const EXTRA = [
  { top: -8, w: 340, t: 30, at: 0.25, o: 0.5 },
  { top: 40, w: 260, t: 24, at: 0.75, o: 0.45 },
]

function Cloud({ fill }: { fill: string }) {
  return (
    <svg viewBox="0 0 200 90" className="w-full" fill={fill}>
      <path d="M38 80C17 80 6 69 8 57c2-13 16-20 29-17 1-17 17-29 34-25C80 2 108-1 124 14c10 9 13 18 12 25 12-9 33-5 39 9 14-1 23 7 21 17-2 10-13 15-27 15Z" />
    </svg>
  )
}

export default function SkyBanner({ sky }: { sky: Sky }) {
  const { weather, isDay } = sky
  const wet = weather === 'rain' || weather === 'storm'
  const cloudy = wet || weather === 'cloudy' || weather === 'fog'
  const cloudFill = wet ? '#94a3b8' : isDay ? '#ffffff' : '#a5b4fc'

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: background(sky) }}>
      {!isDay && !cloudy && (
        <>
          {spread(40).map((s, i) => (
            <span key={i} className="sky-star absolute rounded-full bg-white" style={{ width: i % 6 ? 2 : 3, height: i % 6 ? 2 : 3, left: `${s.x}%`, top: `${s.y * 0.75}%`, animationDelay: `${s.d * 2}s` }} />
          ))}
          <span className="sky-shoot absolute left-[55%] top-3 h-px w-24 bg-gradient-to-l from-white to-transparent opacity-0" />
        </>
      )}

      {!wet && weather !== 'fog' && (
        <div
          className="sky-glow absolute right-[19%] top-6 h-16 w-16 rounded-full"
          style={
            isDay
              ? { background: 'radial-gradient(circle,#fffbeb,#fde047 60%,#fbbf24)', boxShadow: '0 0 40px 14px rgba(253,224,71,.45), 0 0 110px 50px rgba(251,191,36,.2)' }
              : { background: 'radial-gradient(circle at 35% 35%,#fff,#e2e8f0 60%,#cbd5e1)', boxShadow: '0 0 30px 8px rgba(199,210,254,.45), 0 0 90px 40px rgba(129,140,248,.2)' }
          }
        >
          {!isDay && (
            <>
              <i className="absolute left-4 top-3 h-3 w-3 rounded-full bg-slate-400/40" />
              <i className="absolute left-8 top-8 h-4 w-4 rounded-full bg-slate-400/35" />
              <i className="absolute left-3 top-10 h-2 w-2 rounded-full bg-slate-400/40" />
            </>
          )}
        </div>
      )}

      {(cloudy ? [...CLOUDS, ...EXTRA] : CLOUDS).map((c, i) => (
        <div key={i} className="sky-cloud absolute" style={{ top: `${c.top}%`, width: c.w, opacity: c.o, animationDuration: `${c.t}s`, animationDelay: `-${c.t * c.at}s` }}>
          <Cloud fill={cloudFill} />
        </div>
      ))}

      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute bottom-0 h-16 w-full">
        <path d="M0 70 130 35 240 68 390 20 540 72 690 40 820 66 920 30 1000 55V100H0Z" fill="#1e1b4b" opacity=".45" />
        <path d="M0 90 160 62 300 88 470 58 640 92 800 68 1000 86V100H0Z" fill="#0b1026" opacity=".65" />
      </svg>

      {wet &&
        spread(60).map((s, i) => (
          <span key={i} className="sky-rain absolute h-4 w-px bg-sky-200/60" style={{ left: `${s.x}%`, animationDelay: `-${s.d}s` }} />
        ))}

      {weather === 'storm' && <div className="sky-flash absolute inset-0 bg-white opacity-0" />}

      <style>{`
        .sky-star { animation: sky-twinkle 3s ease-in-out infinite; }
        .sky-shoot { animation: sky-shoot 9s ease-in infinite; }
        .sky-glow { animation: sky-bob 8s ease-in-out infinite; }
        .sky-cloud { animation: sky-drift linear infinite; }
        .sky-rain { top: -10%; animation: sky-fall .9s linear infinite; }
        .sky-flash { animation: sky-flash 8s infinite; }
        @keyframes sky-twinkle { 50% { opacity: .2 } }
        @keyframes sky-shoot { 0%, 80% { opacity: 0; transform: translate(0,0) rotate(-20deg) } 83% { opacity: 1 } 92%, 100% { opacity: 0; transform: translate(-220px,80px) rotate(-20deg) } }
        @keyframes sky-bob { 50% { transform: translateY(6px) } }
        @keyframes sky-drift { from { left: -35% } to { left: 105% } }
        @keyframes sky-fall { to { top: 110% } }
        @keyframes sky-flash { 92%, 94%, 96% { opacity: 0 } 93%, 95% { opacity: .35 } }
        @media (prefers-reduced-motion: reduce) {
          .sky-star, .sky-shoot, .sky-glow, .sky-flash { animation: none; }
          .sky-rain { display: none; }
        }
      `}</style>
    </div>
  )
}