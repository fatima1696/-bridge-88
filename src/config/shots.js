export const VIDEO_CONFIG = {
  width: 1080,
  height: 1920,
  fps: 30,
  duration: 60.0,
};

/**
 * 8 continuous shots (60s total) encoding narration, visual state,
 * spec callouts, and 6-layer camera choreography.
 */
export const SHOTS = [
  {
    id: "s01_opening_day",
    start: 0.0,
    end: 7.5,
    badge: { text: "JUNE 10, 2000", tone: "neutral" },
    callout: { label: "OPENING DAY CROWD", value: "90,000 total · 2,000 on deck" },
    narration:
      "London's Millennium Bridge started moving on its first day, and the harder people tried to steady themselves, the worse it got.",
    camera: {
      startPos: [14, 7.5, 22],
      endPos: [7.5, 4.8, 12],
      startTarget: [0, 1.5, 0],
      endTarget: [0, 1.6, 0],
      fov: 46,
    },
    sim: {
      crowdCount: 180,
      swayAmplitude: 0.02,
      syncRatio: 0.05,
      dampersVisible: false,
      damperActive: false,
      showForces: false,
      bridgeClosed: false,
    },
  },
  {
    id: "s02_sleek_design",
    start: 7.5,
    end: 15.0,
    badge: { text: "BLADE-THIN PROFILE", tone: "neutral" },
    callout: { label: "DECK SPAN", value: "325 m / 1,066 ft · 4 m wide" },
    narration:
      "It was June 10, 2000. The bridge was brand new, thin and sleek, and the designers were proud of it. About 90,000 people crossed that day, with up to 2,000 on it at once.",
    camera: {
      startPos: [7.5, 4.8, 12],
      endPos: [0.2, 2.6, 9.5],
      startTarget: [0, 1.6, 0],
      endTarget: [0, 1.8, -2],
      fov: 44,
    },
    sim: {
      crowdCount: 200,
      swayAmplitude: 0.05,
      syncRatio: 0.12,
      dampersVisible: false,
      damperActive: false,
      showForces: false,
      bridgeClosed: false,
    },
  },
  {
    id: "s03_first_sway",
    start: 15.0,
    end: 23.0,
    badge: { text: "LATERAL WOBBLE", tone: "warn" },
    callout: { label: "NATURAL FREQUENCY", value: "~0.9 Hz sideways sway" },
    narration:
      "At first, it felt solid. Then it swayed sideways, only a little. People felt it under their feet and stepped wider to stay balanced. A few steps landed in the same rhythm by chance.",
    camera: {
      startPos: [0.2, 2.6, 9.5],
      endPos: [2.4, 1.9, 4.2],
      startTarget: [0, 1.8, -2],
      endTarget: [0, 1.35, 0],
      fov: 40,
    },
    sim: {
      crowdCount: 200,
      swayAmplitude: 0.22,
      syncRatio: 0.48,
      dampersVisible: false,
      damperActive: false,
      showForces: true,
      bridgeClosed: false,
    },
  },
  {
    id: "s04_feedback_loop",
    start: 23.0,
    end: 32.0,
    badge: { text: "CROWD LOCK-IN ✗", tone: "danger" },
    callout: { label: "PEAK DISPLACEMENT", value: "7 cm / 2.75 in sideways" },
    narration:
      "So the sway grew, and the growing sway pulled more people into the same rhythm. Now the whole crowd stepped as one, like skaters on ice, feet wide apart. The bridge moved only about 7 centimeters, yet that was enough to throw everyone off balance.",
    camera: {
      startPos: [2.4, 1.9, 4.2],
      endPos: [-3.8, 3.2, 7.2],
      startTarget: [0, 1.35, 0],
      endTarget: [0, 1.5, 0],
      fov: 45,
    },
    sim: {
      crowdCount: 200,
      swayAmplitude: 0.55,
      syncRatio: 0.96,
      dampersVisible: false,
      damperActive: false,
      showForces: true,
      bridgeClosed: false,
    },
  },
  {
    id: "s05_closed_mystery",
    start: 32.0,
    end: 40.0,
    badge: { text: "CLOSED JUNE 12", tone: "danger" },
    callout: { label: "CRITICAL THRESHOLD", value: "~160 people (tested to 275)" },
    narration:
      "Two days later, the bridge closed. The steel was plenty strong, so what actually went wrong? Its natural sideways sway matched the rhythm of people walking, and engineers found about 160 people could start the wobble.",
    camera: {
      startPos: [-3.8, 3.2, 7.2],
      endPos: [6.0, 4.0, 10.5],
      startTarget: [0, 1.5, 0],
      endTarget: [0, 1.4, 0],
      fov: 44,
    },
    sim: {
      crowdCount: 160,
      swayAmplitude: 0.36,
      syncRatio: 0.72,
      dampersVisible: false,
      damperActive: false,
      showForces: true,
      bridgeClosed: true,
    },
  },
  {
    id: "s06_damper_cutaway",
    start: 40.0,
    end: 48.0,
    badge: { text: "ENERGY DAMPERS", tone: "active" },
    callout: { label: "RETROFIT HARDWARE", value: "37 viscous + 52 mass dampers" },
    narration:
      "Making the bridge stiffer would have ruined its sleek design, so they added dampers to soak up the sideways energy before it could build.",
    camera: {
      startPos: [6.0, 4.0, 10.5],
      endPos: [3.2, -0.4, 5.2],
      startTarget: [0, 1.4, 0],
      endTarget: [0, 0.75, 0],
      fov: 42,
    },
    sim: {
      crowdCount: 120,
      swayAmplitude: 0.14,
      syncRatio: 0.25,
      dampersVisible: true,
      damperActive: true,
      showForces: true,
      bridgeClosed: false,
    },
  },
  {
    id: "s07_reopen_test",
    start: 48.0,
    end: 55.0,
    badge: { text: "FEB 2002 · STEADY ✓", tone: "pass" },
    callout: { label: "700-ENGINEER TEST", value: "Sway damped < 0.5 cm" },
    narration:
      "After almost two years closed, 700 engineers walked the bridge to test the fix. In February 2002, it reopened, and it stayed steady.",
    camera: {
      startPos: [3.2, -0.4, 5.2],
      endPos: [8.5, 4.5, 13.5],
      startTarget: [0, 0.75, 0],
      endTarget: [0, 1.5, 0],
      fov: 45,
    },
    sim: {
      crowdCount: 220,
      swayAmplitude: 0.02,
      syncRatio: 0.04,
      dampersVisible: true,
      damperActive: true,
      showForces: false,
      bridgeClosed: false,
    },
  },
  {
    id: "s08_takeaway",
    start: 55.0,
    end: 60.0,
    badge: { text: "SYSTEM FIXED ✓", tone: "pass" },
    callout: { label: "CAUSE → LOOP → CURE", value: "Crowd · Resonance · Dampers" },
    narration:
      "Nobody pushed the bridge on purpose. The crowd was the cause, the feedback loop was what went wrong, and the dampers were the cure.",
    camera: {
      startPos: [8.5, 4.5, 13.5],
      endPos: [13.5, 7.0, 20.0],
      startTarget: [0, 1.5, 0],
      endTarget: [0, 1.5, 0],
      fov: 46,
    },
    sim: {
      crowdCount: 220,
      swayAmplitude: 0.01,
      syncRatio: 0.02,
      dampersVisible: true,
      damperActive: true,
      showForces: false,
      bridgeClosed: false,
    },
  },
];

export function getShotAtTime(t) {
  const clamped = Math.max(0, Math.min(VIDEO_CONFIG.duration - 0.0001, t));
  return SHOTS.find((s) => clamped >= s.start && clamped < s.end) || SHOTS[SHOTS.length - 1];
}
