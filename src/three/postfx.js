// پس‌پردازش بلوم (UnrealBloomPass) — فقط روی GPUهای توانمند فعال می‌شود
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function createPostFX(renderer, scene, camera) {
  const width = Math.max(2, renderer.domElement.clientWidth || 800);
  const height = Math.max(2, renderer.domElement.clientHeight || 500);
  const composer = new EffectComposer(renderer);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  composer.setPixelRatio(pixelRatio);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  // آستانهٔ بالا تا فقط نورها/اشیای درخشان هالهٔ بلوم بگیرند
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.38, 0.42, 0.85);
  const output = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(output);

  return {
    bloom,
    render() {
      composer.render();
    },
    setSize(w, h) {
      composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      composer.setSize(w, h);
      bloom.resolution.set(w, h);
    },
    dispose() {
      try {
        composer.dispose();
      } catch {
        // ignore
      }
      try {
        bloom.dispose?.();
        renderPass.dispose?.();
        output.dispose?.();
      } catch {
        // ignore
      }
    },
  };
}
