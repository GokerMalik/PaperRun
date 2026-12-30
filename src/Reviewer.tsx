import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import './Reviewer.css';

const objections = [
  'Two fingers? I’d like to see a larger sample.',
  'Please cite the other nine papers I ran this morning.',
  'How fast was the control group walking?',
  'The paper has legs. The argument, less so.',
  'Please justify the use of feet in a metric study.',
  'Minor revision. Repeat the study uphill.',
];

function Owl() {
  return <svg viewBox="0 0 138 110" width="138" height="110" aria-hidden="true"
    stroke="#332940" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path fill="#79609e" d="M22 104Q18 53 60 51T96 104Z"/>
    <path fill="#fff3db" d="M38 69L58 100 79 69"/>
    <path fill="#dd7551" d="M57 77Q35 65 44 87L57 82Q79 94 71 73Z"/>
    <g className="owl-head">
      <path fill="#ae94d5" d="M22 30Q15 23 16 7L38 17Q58 8 79 17L99 6Q101 20 95 30C112 83 11 91 19 39Z"/>
      <path fill="#fff4dd" stroke="none" d="M58 37C27 7 6 55 42 65Q59 75 78 64C111 48 88 9 58 37"/>
      <path fill="#f3a342" d="M52 54L59 64 66 54 59 50Z"/>
      {[39,79].map(x => <g key={x}>
        <circle cx={x} cy="46" r="16" strokeWidth="3" fill="#fffcf3"/>
        <g className="owl-eyes" stroke="none">
          <circle cx={x+3} cy="50" r="6" fill="#332940"/>
          <circle cx={x+5} cy="48" r="1.7" fill="white"/>
        </g>
      </g>)}
      <path d="M55 45Q59 42 63 45M18 40L23 43M95 43L99 40" fill="none" strokeWidth="3"/>
      <path d="M27 29L51 39M67 39L90 28" strokeWidth="5"/>
      <path d="M53 22L57 26 61 22" fill="none" stroke="#755793"/>
    </g>
    <path fill="#d9cce7" d="M6 103H125V109H6Z"/>
    <path fill="#fffdf7" d="M2 104L24 91H104L130 104Z"/>
    <path d="M37 95H61M31 99H56" stroke="#c4bccc"/>
    <path className="owl-mark" d="M65 98L71 95 70 99 79 95 78 99 86 96" fill="none" stroke="#cf492c"/>
    <path fill="#9475bb" d="M23 77C1 92 22 107 41 92Q46 83 31 84"/>
    <path d="M26 92L31 89M19 90L24 87" stroke="#695084"/>
    <g className="owl-pen">
      <path fill="#e75436" d="M66 98L71 87 111 51Q116 49 118 58L78 93Z"/>
      <path fill="#ffda99" d="M66 98L71 87 78 93Z"/>
      <path d="M106 56L112 62" stroke="#fff4dd" strokeWidth="3"/>
      <path fill="#9475bb" d="M93 72Q113 82 96 94Q80 98 82 85L91 79"/>
      <path d="M89 89L96 84" stroke="#695084"/>
    </g>
  </svg>;
}

export function Reviewer({ finished }: { finished: boolean }) {
  const [index, setIndex] = useState(0);
  const review = finished && index === 0
    ? 'Accepted. Subject to one more run for reproducibility.'
    : objections[index];

  return <button type="button" className="reviewer" aria-label="Get another comment from Reviewer 2"
    aria-describedby="review-text" onClick={() => setIndex(i => (i + 1) % objections.length)}>
    <Owl/>
    <span className="review-note">
      <span className="review-author">Reviewer 2 <RefreshCw size={13}/></span>
      <span id="review-text" aria-live="polite">{review}</span>
    </span>
  </button>;
}
