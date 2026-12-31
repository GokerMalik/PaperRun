export const MM_PER_CSS_PIXEL = 25.4 / 96;
const SWIPE_PX_TO_EDGE = 1500; // Downward travel from the center to either edge.
export const RUNNER_WIDTH = 42;
export const LASER_WIDTH = 9;
const HITBOX_WIDTH = 18; // Body only, excluding arms and transparent sprite padding.
const KNOCKBACK_MM = 20;
const SLIDE_MS = 360;
export type Sample = { seconds: number; mm: number };
export class Run {
  distance = 0;
  lateral = 0; // -1 at the left edge, +1 at the right, independent of screen width.
  lastHit: { at: number; mm: number } | null = null;
  private slideOffset = 0;
  footLead = 0; // Neutral at 0, left foot forward at +1, right at -1.
  startedAt: number | null = null;
  finishedAt: number | null = null;
  paused = true;
  lastSide: number | null = null;
  stroke: { id: number; side: number; lastY: number; moved: boolean } | null = null;
  splits: { page: number; seconds: number; mm: number }[] = [];
  samples: Sample[] = [{ seconds: 0, mm: 0 }];
  heights: number[];
  constructor(heights: number[]) { this.heights = heights; }
  get total() { return this.heights.reduce((a,b) => a+b,0); }
  // Callers supply wall-clock milliseconds so phone sleep and background time count.
  time(now: number) { return this.startedAt === null ? 0 : Math.max(0, (this.finishedAt ?? now) - this.startedAt); }
  resume(now: number) {
    if (this.finishedAt !== null || this.distance >= this.total) return;
    if (this.startedAt === null) this.startedAt = now;
    this.paused = false;
    this.sample(now);
  }
  pause(now: number) { this.sample(now); this.paused = true; this.end(); }
  runnerOffset(paperWidth: number) {
    return this.lateral * (paperWidth - RUNNER_WIDTH) / 2;
  }
  // Charge the penalty immediately, but ease the paper back under the runner.
  displayDistance(now: number) {
    if (!this.lastHit) return this.distance;
    const remaining = Math.max(0, 1 - Math.max(0, now - this.lastHit.at) / SLIDE_MS);
    return Math.min(this.total, this.distance + this.slideOffset * remaining ** 2);
  }
  // Both positions are measured in CSS pixels from the center of the paper.
  laserHit(beamOffset: number, paperWidth: number, now: number) {
    if (this.paused || this.startedAt === null || this.finishedAt !== null) return false;
    if (Math.abs(beamOffset - this.runnerOffset(paperWidth)) > (HITBOX_WIDTH + LASER_WIDTH) / 2) return false;

    const mm = Math.min(KNOCKBACK_MM, this.distance);
    // Carry any unfinished slide into a second hit without a visual jump.
    this.slideOffset = this.displayDistance(now) - this.distance + mm;
    this.lastHit = { at: now, mm };
    this.distance -= mm;
    // Re-crossed pages must get a new split, including the time lost to the hit.
    let boundary = 0;
    for (const split of this.splits) {
      boundary += split.mm;
      if (boundary > this.distance + 1e-8) {
        this.splits.length = split.page - 1;
        break;
      }
    }
    this.sample(now);
    return true;
  }
  begin(id: number, side: number, y: number) {
    if (this.startedAt === null || this.paused || this.finishedAt !== null || this.stroke) return false;
    this.stroke = { id, side, lastY: y, moved: false }; return true;
  }
  move(id: number, y: number, now: number) {
    if (!this.stroke || this.stroke.id !== id || this.startedAt === null || this.paused || this.finishedAt !== null) return;
    const delta = y - this.stroke.lastY;
    if (delta <= 0) return;
    this.stroke.lastY = y;
    this.stroke.moved = true;
    if (this.stroke.side === this.lastSide) {
      const direction = this.stroke.side === 0 ? -1 : 1;
      this.lateral = Math.max(-1, Math.min(1, this.lateral + direction * delta / SWIPE_PX_TO_EDGE));
      return;
    }
    const targetLead = this.stroke.side === 0 ? 1 : -1;
    const previousDistance = this.distance;
    this.advance(delta * MM_PER_CSS_PIXEL, now);
    // Every 12 mm of accepted travel closes half the swing toward this foot.
    const remaining = 0.5 ** ((this.distance - previousDistance) / 12);
    this.footLead = targetLead + (this.footLead - targetLead) * remaining;
  }
  end(id?: number) {
    if (this.stroke && (id === undefined || this.stroke.id === id)) {
      if (this.stroke.moved) this.lastSide = this.stroke.side;
      this.stroke = null;
    }
  }
  advance(mm: number, now: number) {
    if (this.startedAt === null || this.paused || this.finishedAt !== null || !Number.isFinite(mm) || mm <= 0) return;
    // move() still consumes the swipe, so blocked travel cannot accumulate.
    if (this.lastHit && now - this.lastHit.at < SLIDE_MS) return;
    this.distance = Math.min(this.total, this.distance + mm);
    const seconds = this.time(now) / 1000;
    let boundary = 0;
    this.heights.forEach((height, page) => {
      boundary += height;
      if (this.distance >= boundary - 1e-8 && this.splits.length === page) {
        const prior = this.splits.reduce((sum, split) => sum + split.seconds, 0);
        this.splits.push({ page: page + 1, seconds: seconds - prior, mm: height });
      }
    });
    this.sample(now);
    if (this.distance >= this.total) { this.finishedAt = now; this.pause(now); }
  }
  sample(now: number) {
    const sample = { seconds: this.time(now) / 1000, mm: this.distance };
    if (sample.seconds - this.samples[this.samples.length - 1].seconds >= .1 || this.distance >= this.total) this.samples.push(sample);
  }
  speed(now: number) {
    if (this.startedAt === null || this.paused || this.finishedAt !== null) return 0;
    const seconds = this.time(now) / 1000;
    const reference = this.samples.findLast(s => s.seconds <= seconds - .7) ?? this.samples[0];
    return seconds > reference.seconds ? Math.max(0, this.distance - reference.mm) / (seconds - reference.seconds) * .0036 : 0;
  }
}
export function clock(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60).toString().padStart(2,'0')}:${(seconds % 60).toString().padStart(2,'0')}`;
}
