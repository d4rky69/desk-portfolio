import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Optional CC0 model swapper for /public/models/<name>.glb (with Draco support).
 * If a model file exists in /public/models/, loads it and replaces the placeholder's
 * children seamlessly while preserving its position, rotation, and linkId userData.
 */
export function tryLoadOptionalModels(namedGroups) {
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('/draco/');
  loader.setDRACOLoader(draco);

  for (const [name, targetGroup] of Object.entries(namedGroups)) {
    const url = `/models/${name}.glb`;
    fetch(url, { method: 'HEAD' })
      .then((res) => {
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        // Vite dev server returns text/html for missing files in SPA fallback
        if (ct.includes('text/html')) return;

        loader.load(
          url,
          (gltf) => {
            const model = gltf.scene;
            model.traverse((c) => {
              if (c.isMesh) {
                c.castShadow = true;
                c.receiveShadow = true;
              }
            });
            // Keep placeholder transform & userData, swap visual children
            while (targetGroup.children.length > 0) {
              targetGroup.remove(targetGroup.children[0]);
            }
            targetGroup.add(model);
          },
          undefined,
          () => {
            // Silently keep placeholder on load error
          },
        );
      })
      .catch(() => {
        // Silently keep placeholder
      });
  }
}
