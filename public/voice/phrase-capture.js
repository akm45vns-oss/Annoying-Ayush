// Keep phrase boundaries on the audio clock even when rendering the 3D scene is slow.
class PhraseCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.history = new Float32Array(Math.ceil(sampleRate * 0.16));
    this.clip = new Float32Array(Math.ceil(sampleRate * 10));
    this.floor = 0.006;
    this.calibrationFrames = Math.round(sampleRate * 0.18);
    this.quietest = Infinity;
    this.enabled = true;
    this.meterFrames = 0;
    this.reset();
    this.port.onmessage = ({ data }) => {
      this.enabled = data === 'listen';
      this.reset();
    };
  }

  reset() {
    this.historyAt = 0;
    this.historyLength = 0;
    this.loudFrames = 0;
    this.length = 0;
    this.lastVoice = 0;
  }

  process(inputs) {
    const block = inputs[0]?.[0];
    if (!this.enabled || !block?.length) return true;
    let energy = 0;
    for (const value of block) energy += value * value;
    const rms = Math.sqrt(energy / block.length);
    if (this.calibrationFrames > 0) {
      this.quietest = Math.min(this.quietest, rms);
      this.calibrationFrames -= block.length;
      if (this.calibrationFrames <= 0) {
        this.floor = Math.min(0.12, Math.max(0.003, this.quietest));
        this.port.postMessage({ type: 'ready' });
      }
      return true;
    }
    this.meterFrames += block.length;
    if (this.meterFrames >= sampleRate / 8) {
      this.port.postMessage({ type: 'level', rms });
      this.meterFrames = 0;
    }

    if (!this.length) {
      for (const value of block) {
        this.history[this.historyAt] = value;
        this.historyAt = (this.historyAt + 1) % this.history.length;
      }
      this.historyLength = Math.min(this.history.length, this.historyLength + block.length);
      const threshold = Math.max(0.014, this.floor * 2.8);
      if (rms < threshold) {
        this.loudFrames = 0;
        this.floor += (rms - this.floor) * 0.02;
        return true;
      }
      this.loudFrames += block.length;
      if (this.loudFrames < sampleRate * 0.055) return true;
      // Include the sound leading up to confirmation, especially initial consonants.
      const first = (this.historyAt + this.history.length - this.historyLength) % this.history.length;
      for (let i = 0; i < this.historyLength; i++) {
        this.clip[i] = this.history[(first + i) % this.history.length];
      }
      this.length = this.historyLength;
      this.lastVoice = this.length;
      this.port.postMessage({ type: 'start' });
      return true;
    }

    const count = Math.min(block.length, this.clip.length - this.length);
    this.clip.set(count === block.length ? block : block.subarray(0, count), this.length);
    this.length += count;
    if (rms >= Math.max(0.009, this.floor * 1.6)) this.lastVoice = this.length;
    if (this.length - this.lastVoice >= sampleRate * 0.46 || this.length === this.clip.length) {
      const end = Math.min(this.length, this.lastVoice + Math.round(sampleRate * 0.055));
      const samples = this.clip.slice(0, end);
      this.enabled = false;
      this.port.postMessage({ type: 'phrase', samples }, [samples.buffer]);
      this.reset();
    }
    return true;
  }
}

registerProcessor('phrase-capture', PhraseCapture);
