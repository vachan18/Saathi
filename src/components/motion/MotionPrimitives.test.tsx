import { render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { describe, expect, it } from 'vitest';
import {
  AnimatedPresence,
  FadeIn,
  PageTransition,
  ScaleIn,
  SlideIn,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/MotionPrimitives';

describe('MotionPrimitives', () => {
  it('renders PageTransition, StaggerContainer/Item, FadeIn, SlideIn, and ScaleIn cleanly inside LazyMotion', () => {
    render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="user">
          <AnimatedPresence>
            <PageTransition className="page-shell">
              <StaggerContainer>
                <StaggerItem>Item One</StaggerItem>
                <StaggerItem>Item Two</StaggerItem>
              </StaggerContainer>
              <FadeIn>Faded Content</FadeIn>
              <SlideIn>Slid Content</SlideIn>
              <ScaleIn>Scaled Content</ScaleIn>
            </PageTransition>
          </AnimatedPresence>
        </MotionConfig>
      </LazyMotion>
    );

    expect(screen.getByText('Item One')).toBeInTheDocument();
    expect(screen.getByText('Item Two')).toBeInTheDocument();
    expect(screen.getByText('Faded Content')).toBeInTheDocument();
    expect(screen.getByText('Slid Content')).toBeInTheDocument();
    expect(screen.getByText('Scaled Content')).toBeInTheDocument();
  });

  it('supports reducedMotion="always" and unmounts cleanly without errors', () => {
    const { unmount } = render(
      <LazyMotion features={domAnimation}>
        <MotionConfig reducedMotion="always">
          <PageTransition>
            <ScaleIn>Emergency Action Ready</ScaleIn>
          </PageTransition>
        </MotionConfig>
      </LazyMotion>
    );

    expect(screen.getByText('Emergency Action Ready')).toBeInTheDocument();
    unmount();
    expect(
      screen.queryByText('Emergency Action Ready')
    ).not.toBeInTheDocument();
  });
});
