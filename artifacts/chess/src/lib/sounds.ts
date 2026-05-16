let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
}

export function playMoveSound(isCapture: boolean): void {
  try {
    const ctx = getCtx();
    const sr = ctx.sampleRate;
    const dur = isCapture ? 0.13 : 0.10;
    const frames = Math.floor(sr * dur);
    const buf = ctx.createBuffer(1, frames, sr);
    const dat = buf.getChannelData(0);

    const freq = isCapture ? 520 : 700;
    const decay = isCapture ? 36 : 46;

    for (let i = 0; i < frames; i++) {
      const t = i / sr;
      dat[i] =
        Math.exp(-t * decay) *
        ((Math.random() * 2 - 1) * 0.5 +
          Math.sin(2 * Math.PI * freq * t) * 0.5);
    }

    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = isCapture ? 580 : 800;
    filt.Q.value = 1.1;

    const gain = ctx.createGain();
    gain.gain.value = 0.65;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(filt);
    filt.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch (_) {
    // Audio not supported
  }
}

export function playGameOverSound(): void {
  try {
    const ctx = getCtx();
    [0, 0.18, 0.36].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = [440, 370, 330][i];
      gain.gain.setValueAtTime(0.4, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.5);
    });
  } catch (_) {}
}
