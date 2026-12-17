import * as THREE from 'three';
import {
  BlendFunction,
  BloomEffect,
  BrightnessContrastEffect,
  ChromaticAberrationEffect,
  DepthOfFieldEffect,
  EffectComposer,
  EffectPass,
  HueSaturationEffect,
  NoiseEffect,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';

export function createPostProcessing(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: 4,
  });

  composer.addPass(new RenderPass(scene, camera));

  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: 0.94,
    luminanceSmoothing: 0.22,
    intensity: 0.55,
    radius: 0.62,
  });

  // Gentle DOF with focusRange so the whole focused object stays sharp;
  // completely disabled while reading focused object content (FOCUS / SCREEN).
  const dof = new DepthOfFieldEffect(camera, {
    focusDistance: 0.12,
    focalLength: 0.035,
    focusRange: 0.18,
    bokehScale: 0.75,
  });

  // Halved chromatic aberration & film grain — both turned OFF while reading focused content
  const baseCaOffset = new THREE.Vector2(0.00025, 0.00018);
  const chromatic = new ChromaticAberrationEffect({
    offset: baseCaOffset.clone(),
    radialModulation: true,
    modulationOffset: 0.45,
  });

  const vignette = new VignetteEffect({
    eskil: false,
    offset: 0.26,
    darkness: 0.48,
  });

  const baseNoiseOpacity = 0.025;
  const noise = new NoiseEffect({
    blendFunction: BlendFunction.SOFT_LIGHT,
  });
  noise.blendMode.opacity.value = baseNoiseOpacity;

  const colorGrade = new BrightnessContrastEffect({
    brightness: 0.02,
    contrast: 0.07,
  });

  const hueSat = new HueSaturationEffect({
    hue: 0.0,
    saturation: 0.08,
  });

  const toneMapping = new ToneMappingEffect({
    mode: ToneMappingMode.ACES_FILMIC,
  });

  const mainPass = new EffectPass(
    camera,
    dof,
    bloom,
    chromatic,
    colorGrade,
    hueSat,
    noise,
    vignette,
    toneMapping,
  );
  composer.addPass(mainPass);

  let readingMode = false;
  let liteActive = false;

  function syncPostSharpness() {
    const disableBlur = readingMode || liteActive;
    dof.bokehScale = disableBlur ? 0.0 : 0.75;
    chromatic.offset.set(
      disableBlur ? 0 : baseCaOffset.x,
      disableBlur ? 0 : baseCaOffset.y,
    );
    noise.blendMode.opacity.value = disableBlur ? 0 : baseNoiseOpacity;
  }

  return {
    composer,
    bloom,
    vignette,
    dof,
    setReadingMode(isReading) {
      readingMode = isReading;
      syncPostSharpness();
    },
    setLiteActive(isLite) {
      liteActive = isLite;
      syncPostSharpness();
    },
    setWorldFocusDistance(worldDist) {
      if (readingMode || liteActive) return;
      const normalized = THREE.MathUtils.clamp(
        (worldDist - camera.near) / (camera.far - camera.near),
        0.005,
        1.0,
      );
      dof.circleOfConfusionMaterial.uniforms.focusDistance.value = normalized;
    },
  };
}
