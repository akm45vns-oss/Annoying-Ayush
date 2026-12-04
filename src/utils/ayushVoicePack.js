/**
 * Ayush Real Voice Pack Manager — 100% Free & Authentic
 * 
 * Enables Ayush to provide his real recorded voice for romantic actions
 * (Kiss, Hug, Blush, Cuddle, Tease, Love Note) with zero API keys or monthly costs.
 * 
 * Supports:
 * 1. User-recorded voice clips saved locally in localStorage (data URL).
 * 2. Static pre-recorded MP3 clips in /audio/ayush/<action>.mp3.
 * 3. Real-time amplitude extraction to animate 3D mouth / jaw during playback.
 * 4. Graceful fallback when no voice recording is present.
 */

import { safeSetEncryptedItem, safeGetEncryptedItem } from './secureStorage.js';

const STORAGE_PREFIX = 'annoying_ayush_real_voice_';
const MAX_RECORDING_BYTES = 350 * 1024; // 350 KB bounded limit per recording to prevent storage exhaustion

export const VOICE_ACTIONS = [
  { id: 'kiss', label: 'Kiss Reaction', emoji: '💋', hint: 'Say: Mwah! One kiss is never enough, Jaanu!' },
  { id: 'hug', label: 'Hug Reaction', emoji: '🧸', hint: 'Say: Wrap your arms around me, don\'t let go!' },
  { id: 'blush', label: 'Blush Reaction', emoji: '😳', hint: 'Say: Look what you did, you\'re making me blush!' },
  { id: 'cuddle', label: 'Cuddle Reaction', emoji: '🌸', hint: 'Say: Cozy cuddles with you are my absolute favorite.' },
  { id: 'laugh', label: 'Tease Reaction', emoji: '😜', hint: 'Say: Stop poking me! Actually, don\'t stop!' },
  { id: 'loveNote', label: 'Love Note', emoji: '💌', hint: 'Say: You\'re my favorite person in the entire universe.' },
];

class AyushVoicePackManager {
  constructor() {
    this.audioCtx = null;
    this.currentSource = null;
    this.currentAudioEl = null;
    this.analyser = null;
    this.animFrameId = null;
    this.isPlaying = false;
    this.cachedUrls = new Map();
  }

  getAudioContext() {
    if (!this.audioCtx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  /**
   * Check if a custom recording exists for this action
   */
  hasCustomVoice(actionId) {
    if (typeof window === 'undefined') return false;
    try {
      const stored = safeGetEncryptedItem(`${STORAGE_PREFIX}${actionId}`, false);
      return !!(stored && stored.startsWith('data:audio'));
    } catch {
      return false;
    }
  }

  /**
   * Get custom recording Data URL if stored (automatically decrypted)
   */
  getCustomVoiceDataUrl(actionId) {
    if (typeof window === 'undefined') return null;
    try {
      const data = safeGetEncryptedItem(`${STORAGE_PREFIX}${actionId}`, false);
      return data || null;
    } catch {
      return null;
    }
  }

  /**
   * Save a recorded audio blob for an action with quota protection and encryption
   * @param {string} actionId 
   * @param {Blob} blob 
   */
  async saveActionVoiceBlob(actionId, blob) {
    if (blob && blob.size && blob.size > MAX_RECORDING_BYTES) {
      return Promise.reject(new Error(`Recording exceeds maximum allowed size (350 KB). Please keep it short.`));
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        try {
          const base64data = reader.result;
          if (typeof base64data !== 'string' || !base64data.startsWith('data:audio')) {
            throw new Error('Invalid audio data format.');
          }
          const saved = safeSetEncryptedItem(`${STORAGE_PREFIX}${actionId}`, base64data, MAX_RECORDING_BYTES * 2);
          if (!saved) {
            throw new Error('Storage write failed or exceeded quota.');
          }
          resolve(base64data);
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Delete custom recording for an action
   */
  deleteActionVoice(actionId) {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${actionId}`);
    } catch {}
  }

  /**
   * Stop active playback cleanly
   */
  stopPlayback() {
    this.cancelLoad?.();
    this.cancelLoad = null;
    if (this.currentAudioEl) {
      this.currentAudioEl.oncanplaythrough = null;
      this.currentAudioEl.onended = null;
      this.currentAudioEl.onerror = null;
      try {
        this.currentAudioEl.pause();
        this.currentAudioEl.currentTime = 0;
      } catch {}
      this.currentAudioEl = null;
    }

    if (this.currentSource) {
      try {
        this.currentSource.stop();
        this.currentSource.disconnect();
      } catch {}
      this.currentSource = null;
    }

    if (this.animFrameId) {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.animFrameId);
      }
      this.animFrameId = null;
    }

    this.isPlaying = false;
  }

  /**
   * Play real voice for an action
   * Priority:
   * 1. Locally recorded voice in localStorage
   * 2. Static file in /audio/ayush/<actionId>.mp3
   * Returns true if audio started playing, false if no voice file exists.
   */
  async playActionVoice(actionId, { volume = 1, onAmplitude = () => {}, onEnded = () => {} } = {}) {
    this.stopPlayback();

    const dataUrl = this.getCustomVoiceDataUrl(actionId);
    const audioUrl = dataUrl || `/audio/ayush/${actionId}.mp3`;

    if (typeof window === 'undefined') {
      onEnded();
      return false;
    }

    return new Promise((resolve) => {
      const audio = new Audio();
      this.currentAudioEl = audio;
      audio.volume = volume;
      audio.preload = 'auto';
      audio.src = audioUrl;

      let hasStarted = false;
      const timeout = setTimeout(() => audio.onerror?.(), 1200);
      this.cancelLoad = () => {
        clearTimeout(timeout);
        resolve(false);
      };

      audio.oncanplaythrough = () => {
        if (hasStarted || this.currentAudioEl !== audio) return;
        clearTimeout(timeout);
        hasStarted = true;
        this.currentAudioEl = audio;
        this.isPlaying = true;

        // Try connecting to Web Audio for amplitude extraction
        try {
          const ctx = this.getAudioContext();
          if (ctx) {
            const source = ctx.createMediaElementSource(audio);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 128;
            analyser.smoothingTimeConstant = 0.5;
            source.connect(analyser);
            analyser.connect(ctx.destination);
            this.analyser = analyser;

            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            const updateAmp = () => {
              if (!this.isPlaying || !this.analyser) {
                onAmplitude(0);
                return;
              }
              this.analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              const count = Math.min(24, dataArray.length);
              for (let i = 2; i < count; i++) sum += dataArray[i];
              const avg = sum / (count - 2);
              const normalized = avg > 10 ? Math.min(1.0, (avg - 10) / 100) : 0;
              onAmplitude(normalized);
              if (typeof requestAnimationFrame === 'function') {
                this.animFrameId = requestAnimationFrame(updateAmp);
              }
            };
            updateAmp();
          }
        } catch {
          // If MediaElementSource fails (e.g. CORS or already connected), use simulated pulse
          const startTime = Date.now();
          const interval = setInterval(() => {
            if (!this.isPlaying) {
              clearInterval(interval);
              onAmplitude(0);
              return;
            }
            const t = (Date.now() - startTime) / 1000;
            onAmplitude(Math.abs(Math.sin(t * 12)) * 0.65);
          }, 50);
        }

        audio.play().then(() => {
          resolve(true);
        }).catch(() => {
          if (this.currentAudioEl !== audio) return;
          this.stopPlayback();
          onEnded();
          resolve(false);
        });
      };

      audio.onended = () => {
        this.stopPlayback();
        onAmplitude(0);
        onEnded();
      };

      audio.onerror = () => {
        this.stopPlayback();
        onEnded();
        resolve(false);
      };


    });
  }
}

export const ayushVoicePack = new AyushVoicePackManager();
