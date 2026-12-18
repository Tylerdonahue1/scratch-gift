export type SampleKind = "song" | "hype" | "trailer";

const SONG = [523, 659, 784, 659, 880, 784, 659, 523];
const HYPE = [196, 247, 294, 392, 494, 392];
const TRAILER = [55, 65, 49, 73, 41, 82];

export function sampleNotes(kind: SampleKind): number[] {
  if (kind === "song") return SONG;
  if (kind === "hype") return HYPE;
  return TRAILER;
}

export function sampleDuration(kind: SampleKind): number {
  return sampleNotes(kind).length * 0.34;
}

/** Short synthesized sting. No audio files, so a missing asset cannot 404. */
export function startSample(kind: SampleKind, onTick: (ratio: number) => void): { stop: () => void } {
  const duration = sampleDuration(kind);
  if (typeof AudioContext === "undefined") {
    onTick(1);
    return { stop() {} };
  }
  const context = new AudioContext();
  void context.resume();
  const master = context.createGain();
  master.gain.value = 0.08;
  master.connect(context.destination);
  const notes = sampleNotes(kind);
  const start = context.currentTime + 0.02;
  notes.forEach((frequency, index) => {
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = kind === "trailer" ? "sawtooth" : kind === "hype" ? "square" : "triangle";
    tone.frequency.value = frequency;
    const at = start + index * 0.34;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(kind === "trailer" ? 0.45 : 0.7, at + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    tone.connect(gain);
    gain.connect(master);
    tone.start(at);
    tone.stop(at + 0.32);
  });
  const timer = window.setInterval(() => {
    const ratio = Math.min(1, (context.currentTime - start) / duration);
    onTick(ratio);
    if (ratio >= 1) window.clearInterval(timer);
  }, 80);
  return {
    stop() {
      window.clearInterval(timer);
      master.gain.setValueAtTime(0, context.currentTime);
      void context.close();
    },
  };
}
