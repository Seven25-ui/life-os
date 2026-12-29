// Aurora glow and twinkling stars behind the app
const STARS = Array.from({ length: 60 }, (_, i) => ({
  left: (i * 61.8) % 100, top: (i * 37.3 + 11) % 100, size: 1 + (i % 3), delay: (i % 7) * 0.6,
}))

export default function Backdrop({ color = '#2563eb', fixed = false }: { color?: string; fixed?: boolean }) {
  return (
    <div aria-hidden className={`${fixed ? 'fixed' : 'absolute'} inset-0 overflow-hidden pointer-events-none`}>
      <span className="aurora -top-40 -left-32" style={{ background: color }} />
      <span className="aurora -bottom-48 -right-32" style={{ background: color, animationDelay: '-8s' }} />
      <span className="aurora top-1/3 left-1/2" style={{ background: '#7c3aed', animationDelay: '-4s' }} />
      {STARS.map((st, i) => (
        <span key={i} className="star" style={{ left: `${st.left}%`, top: `${st.top}%`, width: st.size, height: st.size, animationDelay: `${st.delay}s` }} />
      ))}
      <style>{`
        .aurora { position: absolute; width: 34rem; height: 34rem; border-radius: 9999px; filter: blur(100px); opacity: .35; animation: drift 16s ease-in-out infinite alternate; }
        .star { position: absolute; border-radius: 9999px; background: #fff; opacity: .15; animation: twinkle 4s ease-in-out infinite; }
        @keyframes drift { to { transform: translate(80px, 50px) scale(1.2); } }
        @keyframes twinkle { 50% { opacity: .8; } }
        @media (prefers-reduced-motion: reduce) { .aurora, .star { animation: none; } }
      `}</style>
    </div>
  )
}