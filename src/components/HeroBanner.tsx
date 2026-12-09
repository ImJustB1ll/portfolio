import React, { useRef } from 'react';
import defaultHeroImage from '../assets/hero.png';
import defaultHeroHalftone from '../assets/hero-halftone.avif';
import { useStarfieldCanvas } from '../hooks/useStarfieldCanvas';
import '../styles/HeroBanner.css';
import { useCurtainLift } from '../hooks/useCurtainLift';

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
    useCurtainLift(heroRef);

    return (
        <section
            id="top"
            ref={heroRef}
            className="hero-shell"
            aria-label={imageAlt}
        >
            <div className="hero-text-layer back-layer">
                <h1 className="hero-title-group">
                    <span className="hero-title imjustbill-pos text-solid">IMJUSTBILL</span>
                    <span className="sr-only"> PORTFOLIO</span>
                </h1>
            </div>

            <canvas
                ref={canvasRef}
                className="hero-space-canvas"
                aria-hidden="true"
            />

            <div className="hero-text-layer front-layer" aria-hidden="true">
                <span className="hero-title imjustbill-pos text-outline">IMJUSTBILL</span>
                <span className="hero-title portfolio-pos text-solid">PORTFOLIO</span>
            </div>            
        </section>
    );
};