import React, { useRef } from 'react';
import defaultHeroImage from '../assets/hero.png'
import { useStarfieldCanvas } from '../hooks/useStarfieldCanvas';
import '../styles/HeroBanner.css';

interface HeroBannerProps {
    imageSrc?: string;
    imageAlt?: string;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
    imageSrc = defaultHeroImage,
    imageAlt = 'ImJustBill',
}) => {
    const heroRef = useRef<HTMLElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useStarfieldCanvas(heroRef, canvasRef);

    return (
        <section id="top" ref={heroRef} className="hero-shell">
            <canvas ref={canvasRef} className="hero-space-canvas" aria-hidden="true" />

            {imageSrc && (
                <div className="hero-bottom-container">
                    <img src={imageSrc} alt={imageAlt} className="hero-bottom-image" />
                </div>
            )}
        </section>
    );
};