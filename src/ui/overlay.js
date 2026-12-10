import { getShotAtTime, VIDEO_CONFIG } from "../config/shots.js";

export function createOverlay() {
  const badgeEl = document.getElementById("top-badge");
  const calloutEl = document.getElementById("callout-anchor");
  const captionEl = document.getElementById("caption-box");
  const timecodeEl = document.getElementById("timecode");
  const scrubberEl = document.getElementById("timeline-scrubber");

  function update(t) {
    const shot = getShotAtTime(t);
    const localProgress = Math.max(
      0,
      Math.min(0.999, (t - shot.start) / (shot.end - shot.start)),
    );

    // Top status badge
    badgeEl.textContent = shot.badge.text;
    badgeEl.dataset.tone = shot.badge.tone;

    // Spec callout
    calloutEl.innerHTML = `
      <span class="callout-label">${shot.callout.label}</span>
      <span class="callout-value">${shot.callout.value}</span>
    `;

    // Word-by-word highlighted captions in lower third
    const words = shot.narration.split(" ");
    const activeIndex = Math.floor(localProgress * words.length);
    const windowStart = Math.max(0, activeIndex - 3);
    const windowEnd = Math.min(words.length, windowStart + 8);
    const visibleWords = words.slice(windowStart, windowEnd);

    captionEl.innerHTML = visibleWords
      .map((word, idx) => {
        const globalIdx = windowStart + idx;
        const cls = globalIdx === activeIndex ? "word active" : "word";
        return `<span class="${cls}">${word}</span>`;
      })
      .join(" ");

    if (timecodeEl) {
      timecodeEl.textContent = `${t.toFixed(1).padStart(4, "0")}s / ${VIDEO_CONFIG.duration.toFixed(1)}s`;
    }
    if (scrubberEl) {
      scrubberEl.value = String(t);
    }
  }

  return { update };
}
