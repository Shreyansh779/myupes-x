import { FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeOut, LinearTransition, ReduceMotion, ZoomIn } from 'react-native-reanimated';

/**
 * The app's motion vocabulary. Springs (no overshoot to speak of), transform +
 * opacity only, exits ~60% of enters, list stagger 40ms, and everything honours
 * the phone's Reduce Motion setting.
 */
const RM = ReduceMotion.System;

/** List / grid item entrance, staggered by index. */
export const enter = (i = 0) => FadeInDown.springify().damping(20).stiffness(220).delay(Math.min(i, 10) * 40).reduceMotion(RM);
/** Content replaced in place (another day, another subject). */
export const crossfade = FadeIn.duration(200).reduceMotion(RM);
export const fadeOut = FadeOut.duration(120).reduceMotion(RM);
/** Week paging: content arrives from the side you moved toward. */
export const pageIn = (dir: 1 | -1) => (dir > 0 ? FadeInRight : FadeInLeft).springify().damping(22).stiffness(240).reduceMotion(RM);
/** Tiles that grow/shrink (Tomorrow expanding) move their neighbours smoothly. */
export const layout = LinearTransition.springify().damping(22).stiffness(240).reduceMotion(RM);
/** A small confirmation popping in (✓ Attended). */
export const pop = ZoomIn.springify().damping(14).stiffness(260).reduceMotion(RM);
