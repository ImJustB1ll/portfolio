import { useEffect, type RefObject } from 'react';

// ── Hero ──
const HERO_SCALE_DIP = 0;        // 0 = truly static; 0.02–0.03 = subtle recede
const HERO_HIDE_AT = 0.995;      // hide once About fully covers

// ── About ──
const ABOUT_START_SCALE = 0.72;
const ABOUT_START_RADIUS = 28;
const ABOUT_DELAY = 0.15;
const ABOUT_RANGE = 0.85;

export function useCurtainLift(heroRef: RefObject<HTMLElement | null>): void {
    useEffect(() => {
        const hero = heroRef.current;
        if (!hero) return;

        if (window.scrollY !== 0 && !window.location.hash) {
            window.scrollTo(0, 0);
        }

        const about = document.getElementById('about');
        const motionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
        let prefersReduced = motionMql.matches;
        let frame = 0;

        const apply = () => {
            frame = 0;
            const h = window.innerHeight;
            const t = Math.min(Math.max(window.scrollY / h, 0), 1);

            // ── Hero: static backdrop ──
            if (HERO_SCALE_DIP > 0) {
                const scale = 1 - t * HERO_SCALE_DIP;
                hero.style.transform = `scale(${scale.toFixed(4)})`;
            }
            hero.style.visibility = t >= HERO_HIDE_AT ? 'hidden' : 'visible';

            // ── About: grows into the viewport ──
            if (about) {
                if (prefersReduced) {
                    // Reduced motion: About is just a normal section.
                    // No scale, no rounding, no entrance theatrics.
                    about.style.removeProperty('transform');
                    about.style.removeProperty('border-radius');
                } else {
                    let ap = (t - ABOUT_DELAY) / ABOUT_RANGE;
                    ap = Math.min(Math.max(ap, 0), 1);
                    const aboutScale = ABOUT_START_SCALE + (1 - ABOUT_START_SCALE) * ap;
                    const radius = ABOUT_START_RADIUS * (1 - ap);
                    about.style.transform = `scale(${aboutScale.toFixed(4)})`;
                    about.style.borderRadius = `${radius.toFixed(1)}px`;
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
            if (about) {
                about.style.removeProperty('transform');
                about.style.removeProperty('border-radius');
            }
        };
    }, [heroRef]);
}