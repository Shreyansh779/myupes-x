import { Easing, FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

/**
 * The app's motion vocabulary: short eased fades and slides, no springs, so
 * nothing bounces or overshoots. Exits ~60% of enters, list stagger 40ms,
 * transform + opacity only, and everything honours the phone's Reduce Motion.
 */
const RM = ReduceMotion.System;
const ease = Easing.out(Easing.cubic);

/** List / grid item entrance, staggered by index. */
export const enter = (i = 0) => FadeInDown.duration(240).easing(ease).delay(Math.min(i, 10) * 40).reduceMotion(RM);
/** Content replaced in place (another day, another subject). */
export const crossfade = FadeIn.duration(180).reduceMotion(RM);
export const fadeOut = FadeOut.duration(120).reduceMotion(RM);
/** Week paging: content arrives from the side you moved toward. */
export const pageIn = (dir: 1 | -1) => (dir > 0 ? FadeInRight : FadeInLeft).duration(220).easing(ease).reduceMotion(RM);
/** Tiles that grow/shrink (Tomorrow expanding) move their neighbours smoothly. */
export const layout = LinearTransition.duration(200).easing(ease).reduceMotion(RM);
/** A small confirmation appearing (✓ Attended). */
export const pop = FadeIn.duration(160).reduceMotion(RM);
