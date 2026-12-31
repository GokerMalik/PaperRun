import { ChevronLeft, ChevronRight } from 'lucide-react';
import philip from './assets/runner-stride.webp';
import nikki from './assets/runners/nikki.webp';
import hanna from './assets/runners/hanna.webp';
import authorGPT from './assets/runners/author-gpt.webp';
import bob from './assets/runners/bob.webp';
import jack from './assets/runners/jack.webp';
import phd1 from './assets/runners/returning-phd-1.webp';
import phd2 from './assets/runners/returning-phd-2.webp';
import './RunnerPicker.css';

export const runners = [
  { name: 'Philip', sprite: philip, line: 'I’m just warming up.' },
  { name: 'Nikki', sprite: nikki, line: 'Let’s share what we know with the world!' },
  { name: 'Hanna', sprite: hanna, line: 'Please make sure you’ve uploaded the latest version!' },
  { name: 'AuthorGPT', sprite: authorGPT, line: 'Sure! Here’s a paper on calculating the number of stars aligned along a Bézier curve.' },
  { name: 'Bob', sprite: bob, line: 'Beep baaa boop!' },
  { name: 'Jack', sprite: jack, line: 'Wanna chill after we submit?' },
  { name: 'Returning PhD-1', sprite: phd1, line: 'I’m excited to share my 15 years of market experience!' },
  { name: 'Returning PhD-2', sprite: phd2, line: 'Is a paper in PDF format actually a paper?' },
];

type PickerProps = { index: number; onChange: (index: number) => void };

export function RunnerPicker({ index, onChange }: PickerProps) {
  const runner = runners[index];
  const step = (direction: number) => onChange((index + direction + runners.length) % runners.length);

  return (
    <section className="runner-picker" aria-label="Choose your runner" onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
      <div className="picker-heading">
        <span>Choose your runner</span>
        <span>{index + 1} / {runners.length}</span>
      </div>
      <div className="picker-controls">
        <button type="button" aria-label="Previous runner" onClick={() => step(-1)}>
          <ChevronLeft size={22} />
        </button>
        <div className="runner-portrait" aria-hidden="true">
          <div style={{ backgroundImage: `url("${runner.sprite}")` }} />
        </div>
        <button type="button" aria-label="Next runner" onClick={() => step(1)}>
          <ChevronRight size={22} />
        </button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <strong>{runner.name}</strong>
        <div className="runner-lines">
          {runners.map(({ name, line }, i) => (
            <p key={name} aria-hidden={i !== index}>“{line}”</p>
          ))}
        </div>
      </div>
    </section>
  );
}
