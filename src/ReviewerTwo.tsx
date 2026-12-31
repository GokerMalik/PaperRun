import { useEffect, useRef, type CSSProperties } from 'react';
import { LASER_WIDTH, type Run } from './lib/run';
import './ReviewerTwo.css';

type Phase = 'walk' | 'charge' | 'fire' | 'recover';
const duration = { charge: 1200, fire: 400, recover: 500 };

function destination(x: number, runner: number) {
  // Positions are fractions of the paper width. Lock aim before walking.
  if (Math.random() < 0.3 && Math.abs(runner - x) > 0.16) return runner;
  const left = Math.max(0, x - 0.25);
  const right = Math.max(0, 0.75 - x);
  const pick = Math.random() * (left + right);
  return pick < left ? pick : 1 - (pick - left);
}

type ReviewerProps = { run: Run; paperWidth: number; startX: number; delayMs: number };

export function ReviewerTwo({ run, paperWidth, startX, delayMs }: ReviewerProps) {
  const actor = useRef<HTMLDivElement>(null);
  const motion = useRef({ x: startX, target: startX, phase: 'walk' as Phase, elapsed: 0, delayMs, hit: false });
  const paused = run.paused;

  useEffect(() => {
    const node = actor.current;
    if (!node || paused || paperWidth <= 0) return;
    const state = motion.current;
    node.style.transform = `translateX(${(state.x - 0.5) * paperWidth}px)`;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = performance.now();

    const animate = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      if (state.delayMs > 0) {
        state.delayMs -= dt;
        frame = requestAnimationFrame(animate);
        return;
      }
      state.elapsed += dt;
      if (state.phase === 'walk') {
        if (state.x === state.target) {
          state.target = destination(state.x, 0.5 + run.runnerOffset(paperWidth) / paperWidth);
          node.style.setProperty('--facing', state.target > state.x ? '1' : '-1');
        }
        const remaining = state.target - state.x;
        const step = dt * 0.105 / paperWidth;
        if (Math.abs(remaining) <= step) {
          state.x = state.target;
          state.phase = 'charge';
          state.hit = false;
          state.elapsed = 0;
        } else {
          state.x += Math.sign(remaining) * step;
        }
      } else if (state.elapsed >= duration[state.phase]) {
        state.phase = state.phase === 'charge' ? 'fire' : state.phase === 'fire' ? 'recover' : 'walk';
        state.elapsed = 0;
      }
      const x = reduced.matches && state.phase === 'walk' ? state.target : state.x;
      const offset = (x - 0.5) * paperWidth;
      node.style.transform = `translateX(${offset}px)`;
      if (state.phase === 'fire' && !state.hit) {
        state.hit = run.laserHit(offset, paperWidth, Date.now());
      }
      if (node.dataset.phase !== state.phase) node.dataset.phase = state.phase;
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [run, paused, paperWidth]);

  return <div ref={actor} className="reviewer-two" hidden={paused} aria-hidden="true"
    style={{ '--charge-time': `${duration.charge}ms` } as CSSProperties}>
    <div className="review-beam" style={{ '--laser-width': `${LASER_WIDTH}px` } as CSSProperties} />
    <svg viewBox="0 0 100 140" stroke="#291f35" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="50" cy="135" rx="39" ry="4" fill="#332542" opacity=".18" stroke="none"/>
      <g className="professor">
        {[0, 1].map(i => <g key={i} className={i ? 'near-leg' : 'far-leg'}>
          <path fill={i ? '#49415a' : '#342e47'} d={i ? 'M48 91H67L65 125H49Z' : 'M33 91H51L48 125H32Z'}/>
          <path transform={i ? 'translate(17)' : undefined} fill="#372536" d="M32 122H47L56 127Q61 134 54 134H31Z"/>
        </g>)}
        <g className="professor-body">
          {/* Tweed jacket, lapels and tie */}
          <path fill="#ad704b" d="M26 66Q50 52 74 66L79 102 53 106 49 98 45 106 21 102Z"/>
          <path fill="#fff5da" d="M35 61L50 95 65 61"/>
          <path fill="#b02e40" d="M44 65H56L53 72 56 85 50 95 44 85 47 72Z"/>
          <path fill="#e1a673" d="M35 60L28 74 35 75 31 79 50 96ZM65 60L72 74 65 75 69 79 50 96Z"/>
          <circle cx="50" cy="98" r="1.7" fill="#ffe59e" stroke="none"/>
          {/* The manuscript stays tucked under his arm. */}
          <g transform="rotate(-12 25 86)">
            <path fill="#fffdf3" d="M10 66H38V102H10Z"/>
            <path d="M16 73H31M16 78H28" stroke="#bcaeae"/>
            <path d="M19 87C19 79 34 82 26 90L19 96H30" fill="none" stroke="#bf2e3c" strokeWidth="3.6"/>
          </g>
          <path fill="#875237" d="M15 70Q2 79 11 96L24 94 21 84 16 85Z"/>
          <circle cx="23" cy="89" r="6" fill="#ffc394"/>
          <g className="professor-head">
            <path fill="#c6bfd1" d="M20 53L8 49 12 41 4 38 11 30 7 24Q22 12 35 22H65Q78 12 93 24L89 30 96 38 88 41 92 49 80 53Z"/>
            <path fill="#ffc394" d="M19 34C17 -6 83 -6 81 34Q94 29 86 46L79 48Q74 66 50 66T21 48L14 46Q6 29 19 34Z"/>
            <path d="M28 22Q32 12 44 11" stroke="#ffe2bb" strokeWidth="5" fill="none"/>
            <path d="M40 23Q50 26 60 23" stroke="#d48b69" strokeWidth="1.5" fill="none"/>
            <path fill="#fff9ee" d="M50 51Q31 44 27 59L40 58 38 62 50 57 62 62 60 58 73 59Q69 44 50 51Z"/>
            <path fill="#efa373" d="M46 41Q36 53 50 53T54 41"/>
            {[0,1].map(i => <g key={i} transform={i ? 'translate(100) scale(-1 1)' : undefined}>
              <path className="professor-lens" d="M16 34L46 36 44 48Q31 53 19 47Z" fill="#fff9e8" strokeWidth="4"/>
              <ellipse cx="36" cy="41" rx="2.8" ry="4" fill="#291f35" stroke="none"/>
              <path fill="#fff9ee" d="M17 29L21 23 45 33 42 37Z"/>
            </g>)}
            <path d="M46 39Q50 36 54 39" fill="none" strokeWidth="4"/>
          </g>
          <g className="professor-arm">
            <path fill="#b97b52" d="M70 65Q83 63 84 82L86 96H72L67 77"/>
            <path fill="#ffc394" d="M73 95Q67 106 75 108L84 107Q90 104 84 95Z"/>
          </g>
          <g className="adjust-glasses">
            <path fill="#b97b52" d="M70 67Q83 95 94 73L89 55 74 57 76 67"/>
            <path fill="#ffc394" d="M76 58L72 43Q72 37 78 40L82 47Q93 42 90 55Z"/>
          </g>
        </g>
      </g>
    </svg>
    <div className="review-spark"/>
  </div>;
}
