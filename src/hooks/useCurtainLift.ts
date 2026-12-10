import { useEffect, type RefObject } from 'react';

// ── Hero ──
const HERO_HIDE_AT = 0.85;

// ── Stage (About + Projects) ──
const STAGE_START_SCALE = 0.72;
const STAGE_START_RADIUS = 28;
const STAGE_DELAY = 0.15;
const STAGE_RANGE = 0.85;

export function useCurtainLift(heroRef: RefObject<HTMLElement | null>): void {
    useEffect(() => {
        const hero = heroRef.current;
        if (!hero) return;

        if (window.scrollY !== 0 && !window.location.hash) {
            window.scrollTo(0, 0);
        }

        // Target the new wrapper instead of just About
        const stage = document.getElementById('stage');
        const motionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        let prefersReduced = motionMql.matches;
        let frame = 0;

        const apply = () => {
            frame = 0;
            const h = window.innerHeight;
            const t = Math.min(Math.max(window.scrollY / h, 0), 1);

            // ── Hero: Hide completely to prevent flashing ──
            if (t >= HERO_HIDE_AT) {
                hero.style.visibility = 'hidden';
                hero.style.opacity = '0';
            } else {
                hero.style.visibility = 'visible';
                hero.style.opacity = '1';
            }

            // ── Stage: Scale everything together ──
            if (stage) {
                if (prefersReduced) {
                    stage.style.removeProperty('transform');
                    stage.style.removeProperty('border-radius');
                } else {
                    let ap = (t - STAGE_DELAY) / STAGE_RANGE;
                    ap = Math.min(Math.max(ap, 0), 1);

                    const stageScale = STAGE_START_SCALE + (1 - STAGE_START_SCALE) * ap;
                    const radius = STAGE_START_RADIUS * (1 - ap);

                    stage.style.transform = `scale(${stageScale.toFixed(4)})`;
                    stage.style.borderRadius = `${radius.toFixed(1)}px`;
                }
            }
        };

        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(apply);
        };

        apply();
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);

        const handleMotionChange = () => {
            prefersReduced = motionMql.matches;
            schedule();
        };
        motionMql.addEventListener('change', handleMotionChange);

        return () => {
            if (frame) cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', schedule);
            motionMql.removeEventListener('change', handleMotionChange);
            hero.style.removeProperty('transform');
            hero.style.removeProperty('visibility');
            hero.style.removeProperty('opacity');
            if (stage) {
                stage.style.removeProperty('transform');
                stage.style.removeProperty('border-radius');
            }
        };
    }, [heroRef]);
}