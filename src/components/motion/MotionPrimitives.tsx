import type { ReactNode } from 'react';
import { AnimatePresence, m } from 'motion/react';
import {
  fadeInVariants,
  pageTransitionVariants,
  scaleInVariants,
  slideInVariants,
  staggerContainerVariants,
  staggerItemVariants,
} from '@/lib/motion';

export { AnimatePresence as AnimatedPresence };

export interface MotionPrimitiveProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function PageTransition({ children, className }: MotionPrimitiveProps) {
  return (
    <m.div
      variants={pageTransitionVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={className}
    >
      {children}
    </m.div>
  );
}

export function StaggerContainer({
  children,
  className,
}: MotionPrimitiveProps) {
  return (
    <m.div
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </m.div>
  );
}

export function StaggerItem({ children, className }: MotionPrimitiveProps) {
  return (
    <m.div variants={staggerItemVariants} className={className}>
      {children}
    </m.div>
  );
}

export function FadeIn({ children, className }: MotionPrimitiveProps) {
  return (
    <m.div
      variants={fadeInVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={className}
    >
      {children}
    </m.div>
  );
}

export function SlideIn({ children, className }: MotionPrimitiveProps) {
  return (
    <m.div
      variants={slideInVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={className}
    >
      {children}
    </m.div>
  );
}

export function ScaleIn({ children, className }: MotionPrimitiveProps) {
  return (
    <m.div
      variants={scaleInVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={className}
    >
      {children}
    </m.div>
  );
}
