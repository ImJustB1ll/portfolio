import React, { useRef } from 'react';
import { useStarfieldCanvas } from '../hooks/useStarfieldCanvas';
import '../styles/HeroBanner.css';

export const HeroBanner: React.FC = () => {
    const heroRef = useRef<HTMLElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useStarfieldCanvas(heroRef, canvasRef);

    return (
        <section id="top" ref={heroRef} className="hero-shell" aria-hidden="true">
            <canvas ref={canvasRef} className="hero-space-canvas" />
        </section>
    );
};