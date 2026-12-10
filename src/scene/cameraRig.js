import * as THREE from "three";
import { SHOTS, getShotAtTime } from "../config/shots.js";

function easeInOut(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createCameraRig(aspect) {
  const camera = new THREE.PerspectiveCamera(46, aspect, 0.1, 260);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const ta = new THREE.Vector3(), tb = new THREE.Vector3(), target = new THREE.Vector3();

  function update(t) {
    const shot = getShotAtTime(t);
    const p = easeInOut(shot.start, shot.end, t);
    camera.position.lerpVectors(a.fromArray(shot.camera.startPos), b.fromArray(shot.camera.endPos), p);
    target.lerpVectors(ta.fromArray(shot.camera.startTarget), tb.fromArray(shot.camera.endTarget), p);

    // living camera: slow orbit drift + handheld float, so no frame is ever static
    const drift = Math.sin(t * 0.21) * 0.6;
    camera.position.x += drift + Math.sin(t * 1.3) * 0.06;
    camera.position.y += Math.sin(t * 0.9 + 1) * 0.08;
    camera.position.z += Math.cos(t * 0.17) * 0.5;
    target.y += Math.sin(t * 1.1) * 0.04;
    camera.lookAt(target);

    // ease the lens between shots instead of snapping
    const prev = SHOTS[Math.max(0, SHOTS.indexOf(shot) - 1)];
    camera.fov = THREE.MathUtils.lerp(prev.camera.fov, shot.camera.fov, easeInOut(shot.start, shot.start + 1.2, t));
    camera.updateProjectionMatrix();
  }

  return { camera, update };
}
