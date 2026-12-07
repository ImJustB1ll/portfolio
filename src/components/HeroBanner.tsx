import React, { useRef } from 'react';
import defaultHeroImage from '../assets/hero.png';
import defaultHeroHalftone from '../assets/hero-halftone.avif';
import { useStarfieldCanvas } from '../hooks/useStarfieldCanvas';
import '../styles/HeroBanner.css';

interface HeroBannerProps {
    imageSrc?: string;
    halftoneSrc?: string;
    imageAlt?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
    imageSrc = defaultHeroImage,
    halftoneSrc = defaultHeroHalftone,
    imageAlt = 'ImJustBill',
}) => {
    const heroRef = useRef<HTMLElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useStarfieldCanvas(heroRef, canvasRef, imageSrc, halftoneSrc);

    return (
        <section
            id="top"
            ref={heroRef}
            className="hero-shell"
            aria-label={imageAlt}
        >
            <canvas
                ref={canvasRef}
                className="hero-space-canvas"
                aria-hidden="true"
            />
        </section>
    );
};