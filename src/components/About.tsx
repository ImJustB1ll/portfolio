import React, { useEffect, useRef } from 'react';
import defaultPortrait from '../assets/hero.png';
import '../styles/About.css';

interface AboutProps {
    imageSrc?: string;
    imageAlt?: string;
}

export const About: React.FC<AboutProps> = ({
    imageSrc = defaultPortrait,
    imageAlt = 'Portrait of ImJustBill',
}) => {
    const sectionRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const el = sectionRef.current;
        if (!el) return;

        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            el.classList.add('is-visible');
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.classList.add('is-visible');
                    observer.disconnect();
                }
            },
            { threshold: 0.15 }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <section
            id="about"
            ref={sectionRef}
            className="about-section"
            aria-labelledby="about-heading"
        >
            <div className="about-inner">
                <div className="about-media">
                    <div className="about-media-frame">
                        <img
                            src={imageSrc}
                            alt={imageAlt}
                            className="about-media-img"
                            loading="lazy"
                            decoding="async"
                        />
                    </div>
                </div>

                {/* This is still a placeholder, don't take it seriously */}
                <div className="about-content">
                    <h3 className="about-lede">
                        Hi
                    </h3>
                    <h2 id="about-heading" className="about-heading">
                        Bill
                    </h2>
                    <p className="about-body">
                        Hihuu
                    </p>
                    <dl className="about-meta">
                        <div>
                            <dt>Focus</dt>
                            <dd>Genshin</dd>
                        </div>
                        <div>
                            <dt>Toolkit</dt>
                            <dd>Laptop</dd>
                        </div>
                        <div>
                            <dt>Status</dt>
                            <dd>Open</dd>
                        </div>
                    </dl>
                </div>
            </div>
        </section>
    );
};