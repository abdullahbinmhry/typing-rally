let context;
let sound;
let source;

export function prepareApplause() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') return context.resume().catch(() => {});
}

function makeApplause() {
  const duration = 2.9;
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const rate = buffer.sampleRate;

  // Several overlapping clapping rhythms, each with a short attack and noisy decay.
  for (let listener = 0; listener < 24; listener++) {
    const pan = Math.random();
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);
    const interval = 0.23 + Math.random() * 0.18;
    for (let time = 0.05 + Math.random() * 0.4; time < 2.65; time += interval + Math.random() * 0.09) {
      const start = Math.floor(time * rate);
      const gain = Math.min(1, time / 0.45, (2.73 - time) / 0.55) * (0.09 + Math.random() * 0.1);
      const weight = 0.11 + Math.random() * 0.24;
      let slow = 0;
      let filtered = 0;
      for (let i = 0; i < rate * 0.055; i++) {
        const raw = Math.random() * 2 - 1;
        slow += 0.045 * (raw - slow);
        filtered += weight * (raw - slow - filtered);
        const t = i / rate;
        const envelope = Math.min(1, t / 0.0015) *
          (Math.exp(-t * 138) + 0.46 * Math.exp(-Math.abs(t - 0.011) * 340));
        const sample = filtered * envelope * gain;
        left[start + i] += sample * Math.sqrt(1 - pan);
        right[start + i] += sample * Math.sqrt(pan);
      }
    }
  }
  return buffer;
}

export function playApplause(onEnd) {
  if (context?.state !== 'running') return false;
  source?.stop();
  sound ??= makeApplause();
  const played = context.createBufferSource();
  source = played;
  played.buffer = sound;
  played.connect(context.destination);
  played.onended = () => {
    if (source !== played) return;
    source = null;
    onEnd();
  };
  played.start();
  return true;
}
