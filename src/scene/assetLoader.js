// Same helpers as assets.js in the video-assets library.
// The library is copied into  public/assets/  (by the GitHub workflow, or by hand for local preview).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

export const ASSET_BASE = "/assets/";
const gltfLoader = new GLTFLoader();
const cache = new Map();

export async function loadEnvironment(renderer, scene, name, intensity = 1) {
  const hdr = await new HDRLoader().loadAsync(ASSET_BASE + "hdri/" + name);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = intensity;
  pmrem.dispose();
  hdr.dispose();
}

export async function loadModel(path) {
  if (!cache.has(path)) cache.set(path, gltfLoader.loadAsync(ASSET_BASE + path));
  const gltf = await cache.get(path);
  return { scene: cloneSkinned(gltf.scene), animations: gltf.animations };
}

// Measure an object, including skinned characters (their bones must be posed before measuring).
function measure(object) {
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (o.isSkinnedMesh) { o.skeleton.update(); o.boundingBox = null; o.boundingSphere = null; }
  });
  return new THREE.Box3().setFromObject(object);
}

// Uniformly scale an object so it is `height` tall with its base at y = 0.
export function fitHeight(object, height) {
  const size = measure(object).getSize(new THREE.Vector3());
  object.scale.multiplyScalar(height / Math.max(size.y, 1e-6));
  object.position.y -= measure(object).min.y;
  const wrapper = new THREE.Group();
  wrapper.add(object);
  return wrapper;
}

export function loadTexture(path, repeat = 1) {
  const tex = new THREE.TextureLoader().load(ASSET_BASE + path);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}
