import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import "./ui/styles.css";
import { VIDEO_CONFIG } from "./config/shots.js";
import { createBridgeScene } from "./scene/bridgeScene.js";
import { createCameraRig } from "./scene/cameraRig.js";
import { createOverlay } from "./ui/overlay.js";

const params = new URLSearchParams(window.location.search);
const isRenderMode = params.get("render") === "1";
if (isRenderMode) document.body.classList.add("render-mode");

const stageEl = document.getElementById("stage");
const canvas = document.getElementById("scene-canvas");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: isRenderMode });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Colour grade: punchier saturation and contrast + a cinematic vignette
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, saturation: { value: 1.22 }, contrast: { value: 1.08 }, vignette: { value: 0.38 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float saturation; uniform float contrast; uniform float vignette; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, saturation);
      c.rgb = (c.rgb - 0.5) * contrast + 0.5;
      vec2 d = vUv - 0.5;
      c.rgb *= 1.0 - vignette * smoothstep(0.25, 0.85, length(d * vec2(0.9, 1.1)));
      gl_FragColor = c;
    }`,
};

async function init() {
  const { scene, update: updateScene } = await createBridgeScene(renderer);
  const { camera, update: updateCamera } = createCameraRig(VIDEO_CONFIG.width / VIDEO_CONFIG.height);
  const overlay = createOverlay();

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(VIDEO_CONFIG.width, VIDEO_CONFIG.height), 0.45, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(GradeShader));

  function resize() {
    const width = isRenderMode ? VIDEO_CONFIG.width : stageEl.clientWidth;
    const height = isRenderMode ? VIDEO_CONFIG.height : stageEl.clientHeight;
    const ratio = isRenderMode ? 1 : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  let currentTime = 0;
  let isPlaying = !isRenderMode;

  function renderAt(t) {
    currentTime = Math.max(0, Math.min(VIDEO_CONFIG.duration, t));
    updateScene(currentTime);
    updateCamera(currentTime);
    overlay.update(currentTime);
    composer.render();
  }

  // Deterministic timeline API for headless Playwright frame capture
  window.__VIDEO_TIMELINE__ = {
    duration: VIDEO_CONFIG.duration,
    fps: VIDEO_CONFIG.fps,
    seek(t) { isPlaying = false; renderAt(t); },
  };

  const playBtn = document.getElementById("play-toggle");
  const scrubber = document.getElementById("timeline-scrubber");
  playBtn?.addEventListener("click", () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? "Pause" : "Play";
  });
  scrubber?.addEventListener("input", (e) => {
    isPlaying = false;
    if (playBtn) playBtn.textContent = "Play";
    renderAt(parseFloat(e.target.value));
  });

  const timer = new THREE.Timer();
  timer.connect(document);

  if (isRenderMode) {
    renderAt(0);
  } else {
    renderer.setAnimationLoop(() => {
      timer.update();
      if (isPlaying) currentTime = (currentTime + timer.getDelta()) % VIDEO_CONFIG.duration;
      renderAt(currentTime);
    });
  }
  window.__VIDEO_READY__ = true; // the renderer waits for this, so every model is loaded before frame 1
}

init().catch((err) => {
  console.error(err);
  window.__VIDEO_ERROR__ = String(err?.stack || err);
});
