import React, { useState, useEffect, useRef } from 'react';
import '../styles/Projects.css';

interface Project {
    id: number;
    title: string;
    category: string;
    image: string;
}

// still a placeholder
const PROJECTS: Project[] = [
    { id: 1, title: 'PROJECT A', category: 'A', image: 'https://fastcdn.hoyoverse.com/content-v2/plat/165689/7eb068c6621d46803f83e5a870f05517_2681565699716724008.jpg?q=80&w=2564&auto=format&fit=crop' },
    { id: 2, title: 'PROJECT B', category: 'B', image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSxsLSxNcBP9VyU7aXJVIIk2z3V4hNpm7LqJ9PJxs2dmPh3QPWmD-1L7fYp&s=10?q=80&w=2574&auto=format&fit=crop' },
    { id: 3, title: 'PROJECT C', category: 'C', image: 'https://imgix.bustle.com/uploads/image/2021/12/22/38c550f6-b05b-4ee0-bd1b-78445d60cd07-genshin-impact-guides-fan-art-fanart-cosplay-1.jpeg?q=80&w=2670&auto=format&fit=crop' },
    { id: 4, title: 'PROJECT D', category: 'D', image: 'https://upload-static.hoyoverse.com/hk4e/upload/fb/common.jpg?q=80&w=2832&auto=format&fit=crop' },
    { id: 5, title: 'PROJECT E', category: 'E', image: 'https://image.mel.fm/i/F/Fwuc0NKdnW/1280.jpg?q=80&w=2664&auto=format&fit=crop' },
];

export const Projects: React.FC = () => {
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const sectionRef = useRef<HTMLElement>(null);

    const next = () => setActiveIndex((prev) => (prev + 1) % PROJECTS.length);
    const prev = () => setActiveIndex((prev) => (prev - 1 + PROJECTS.length) % PROJECTS.length);

    // Auto-play logic (resets timer after manual interaction)
    useEffect(() => {
        if (isPaused) return;
        const timer = setTimeout(next, 5000);
        return () => clearTimeout(timer);
    }, [isPaused, activeIndex]);

    // Scroll reveal
    useEffect(() => {
        const el = sectionRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.classList.add('is-visible');
                    observer.disconnect();
                }
            },
            { threshold: 0.2 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <section id="projects" ref={sectionRef} className="projects-section">
            <div key={activeIndex} className="projects-header">
                <h2 className="projects-title">{PROJECTS[activeIndex].title}</h2>
                <p className="projects-category">{PROJECTS[activeIndex].category}</p>
            </div>

            <div
                className="projects-carousel-container"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
            >
                <div className="projects-carousel">
                    {PROJECTS.map((project, index) => {
                        let offset = index - activeIndex;
                        if (offset < -Math.floor(PROJECTS.length / 2)) offset += PROJECTS.length;
                        if (offset > Math.floor(PROJECTS.length / 2)) offset -= PROJECTS.length;

                        const isActive = offset === 0;
                        const isLeft = offset < 0;
                        const isRight = offset > 0;

                        return (
                            <div
                                key={project.id}
                                className={`project-card ${isActive ? 'is-active' : ''} ${isLeft ? 'is-left' : ''} ${isRight ? 'is-right' : ''}`}
                                style={{
                                    '--offset': offset,
                                    '--abs-offset': Math.abs(offset),
                                } as React.CSSProperties}
                                onClick={() => setActiveIndex(index)}
                            >
                                <img src={project.image} alt={project.title} className="project-image" />
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="projects-footer">
                <div className="projects-pagination">
                    <span className="current">{String(activeIndex + 1).padStart(2, '0')}</span>
                    <span className="divider">/</span>
                    <span className="total">{String(PROJECTS.length).padStart(2, '0')}</span>
                </div>

                <div
                    className="projects-controls"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    <button className="nav-btn" onClick={prev} aria-label="Previous project">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                            <path d="M15 18l-6-6 6-6" />
                        </svg>
                    </button>

                    <div className="project-tag">
                        <span>{PROJECTS[activeIndex].category}</span>
                    </div>

                    <button className="nav-btn" onClick={next} aria-label="Next project">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                            <path d="M9 18l6-6-6-6" />
                        </svg>
                    </button>
                </div>
            </div>
        </section>
    );
};
