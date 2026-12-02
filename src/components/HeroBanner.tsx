import React, { useRef } from 'react';

interface HeroBannerProps {
    characterImageSrc?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
    characterImageSrc,
}) => {
    const heroRef = useRef<HTMLElement>(null);
    const characterCardRef = useRef<HTMLDivElement>(null);
    const goldBtnRef = useRef<HTMLAnchorElement>(null);

    const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
        const hero = heroRef.current;
        if (!hero) return;

        const rect = hero.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        hero.style.setProperty('--mouse-x', `${x}px`);
        hero.style.setProperty('--mouse-y', `${y}px`);

        if (characterCardRef.current) {
            const normX = (x / rect.width - 0.5) * -8;
            const normY = (y / rect.height - 0.5) * -8;
            characterCardRef.current.style.transform = `translate3d(${normX.toFixed(1)}px, ${normY.toFixed(1)}px, 0)`;
        }
    };

    const handleMouseLeave = () => {
        if (characterCardRef.current) {
            characterCardRef.current.style.transform = 'translate3d(0, 0, 0)';
        }
    };

    const handleGoldMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
        const btn = goldBtnRef.current;
        if (!btn) return;
        const rect = btn.getBoundingClientRect();
        const offsetX = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        const offsetY = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
        btn.style.transform = `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0)`;
    };

    const handleGoldLeave = () => {
        if (goldBtnRef.current) {
            goldBtnRef.current.style.transform = 'translate3d(0, 0, 0)';
        }
    };

    return (
        <>
            <header className="site-header">
                <a href="#top" className="brand-mark">
                    <span className="brand-dot" aria-hidden="true" />
                    <span>ImJustB1ll</span>
                </a>

                <nav aria-label="Primary Navigation">
                    <ul className="nav-links">
                        <li>
                            <a href="#about">About</a>
                        </li>
                        <li>
                            <a href="#works">Works</a>
                        </li>
                        <li>
                            <a href="#contact">Contact</a>
                        </li>
                    </ul>
                </nav>
            </header>

            <section
                id="top"
                ref={heroRef}
                className="hero-shell"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
            >
                <div className="hero-grain" aria-hidden="true" />
                <div className="spotlight-grid-active" aria-hidden="true" />

                <div className="hero-backdrop-word" aria-hidden="true">
                    BILLY
                </div>

                <div className="hero-grid">
                    <div className="hero-editorial">
                        <h1 className="hero-title">
                            <span className="line-mask">
                                <span className="line-reveal">Full-Stack</span>
                            </span>
                            <span className="line-mask">
                                <span className="line-reveal">
                                    <span className="hero-title-accent">Developer</span>
                                </span>
                            </span>
                            <span className="line-mask">
                                <span className="line-reveal">& 3D Artist.</span>
                            </span>
                        </h1>

                        <p className="hero-bio">
                            I build fast web applications, interactive games, and stylized 3D
                            environments.
                        </p>

                        <div className="hero-actions">
                            <a
                                ref={goldBtnRef}
                                href="#works"
                                className="cta-gold"
                                onMouseMove={handleGoldMove}
                                onMouseLeave={handleGoldLeave}
                            >
                                <span>Explore Selected Work</span>
                            </a>
                        </div>
                    </div>

                    {characterImageSrc && (
                        <div className="hero-visual-wing">
                            <div
                                ref={characterCardRef}
                                className="angled-card-frame"
                                data-scroll-dock="hero-character"
                            >
                                <div className="angled-card-inner">
                                    <img
                                        src={characterImageSrc}
                                        alt="Billy stylized portrait"
                                        className="character-cutout"
                                    />
                                    <div className="angled-card-slash" aria-hidden="true" />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </>
    );
};