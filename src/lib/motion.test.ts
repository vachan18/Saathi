import { describe, expect, it } from 'vitest';
import {
  fadeInVariants,
  fadeSlideUpVariants,
  INTERACTION_GESTURES,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_SPRING,
  MOTION_STAGGER,
  orbitNodeVariants,
  pageTransitionVariants,
  REDUCED_MOTION_TRANSITION,
  scaleInVariants,
  scaleOverlayVariants,
  slideInVariants,
  staggerContainerVariants,
  staggerItemVariants,
  toastVariants,
} from '@/lib/motion';

describe('Motion Design System Tokens', () => {
  it('defines strictly ordered duration tokens within emergency-safe bounds', () => {
    expect(MOTION_DURATION.instant).toBeLessThan(MOTION_DURATION.fast);
    expect(MOTION_DURATION.fast).toBeLessThan(MOTION_DURATION.normal);
    expect(MOTION_DURATION.normal).toBeLessThan(MOTION_DURATION.moderate);
    expect(MOTION_DURATION.moderate).toBeLessThanOrEqual(0.35);
    expect(MOTION_DURATION.pulse).toBeGreaterThanOrEqual(2);
  });

  it('defines cubic-bezier easing tuples, tactile/overlay springs, and stagger limits', () => {
    expect(MOTION_EASE.standard).toHaveLength(4);
    expect(MOTION_EASE.decelerate).toHaveLength(4);
    expect(MOTION_EASE.accelerate).toHaveLength(4);
    expect(MOTION_SPRING.tactile.type).toBe('spring');
    expect(MOTION_SPRING.overlay.type).toBe('spring');
    expect(MOTION_STAGGER.fast).toBeLessThanOrEqual(0.05);
    expect(MOTION_STAGGER.maxTotal).toBeLessThanOrEqual(0.5);
    expect(REDUCED_MOTION_TRANSITION.duration).toBeLessThanOrEqual(0.01);
    expect(INTERACTION_GESTURES.pressScale.scale).toBeLessThan(1);
    expect(INTERACTION_GESTURES.hoverScale.scale).toBeGreaterThan(1);
  });

  it('exposes complete variant presets with hidden and visible states', () => {
    for (const preset of [
      pageTransitionVariants,
      staggerContainerVariants,
      staggerItemVariants,
      fadeInVariants,
      slideInVariants,
      scaleInVariants,
      scaleOverlayVariants,
      toastVariants,
      orbitNodeVariants,
      fadeSlideUpVariants,
    ]) {
      expect(preset.hidden).toBeDefined();
      expect(preset.visible).toBeDefined();
    }
  });
});
