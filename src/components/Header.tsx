import React, { useEffect, useRef, useState } from 'react';
import '../styles/Header.css';

export interface NavItem {
    label: string;
    href: string;
}

interface HeaderProps {
    brandLabel?: string;
    brandHref?: string;
    navItems?: NavItem[];
    revealAfterId?: string;
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
    { label: 'About', href: '#about' },
    { label: 'Projects', href: '#projects' },
    { label: 'Contact', href: '#contact' },
];

export const Header: React.FC<HeaderProps> = ({
    brandLabel = 'ImJustBill',
    brandHref = '/',
    navItems = DEFAULT_NAV_ITEMS,
    revealAfterId = 'about',
}) => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [isRevealed, setIsRevealed] = useState(false);
    const [activeHref] = useState<string>('');
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const toggleBtnRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const sentinel = document.getElementById(revealAfterId);

        if (!sentinel) {
            setIsRevealed(true);
            return;
        }

        let frame = 0;

        const update = () => {
            frame = 0;
            const threshold = window.innerHeight * 0.15;
            setIsRevealed(sentinel.getBoundingClientRect().top <= threshold);
        };

        const scheduleUpdate = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        update();
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('resize', scheduleUpdate);

        return () => {
            if (frame) cancelAnimationFrame(frame);
            window.removeEventListener('scroll', scheduleUpdate);
            window.removeEventListener('resize', scheduleUpdate);
        };
    }, [revealAfterId]);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 24);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (!isMobileOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsMobileOpen(false);
                toggleBtnRef.current?.focus();
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isMobileOpen]);

    const handleLinkClick = () => {
        setIsMobileOpen(false);
    };

    const isHeaderVisible = isRevealed || isMobileOpen;

    return (
        <header
            className={`site-header${isHeaderVisible ? ' is-visible' : ''}${isScrolled ? ' is-scrolled' : ''
                }${isMobileOpen ? ' is-menu-open' : ''}`}
        >
            <a
                href={brandHref}
                className="brand-mark"
                aria-label={`${brandLabel} home`}
                onClick={handleLinkClick}
            >
                <span>{brandLabel}</span>
            </a>

            <div className="header-dock-slot" data-scroll-dock="header-target" aria-hidden="true" />

            <nav className="desktop-nav" aria-label="Primary">
                <ul className="nav-links">
                    {navItems.map((item) => {
                        const isActive = activeHref === item.href;
                        return (
                            <li key={item.href}>
                                <a
                                    href={item.href}
                                    className={isActive ? 'is-active' : undefined}
                                    aria-current={isActive ? 'location' : undefined}
                                >
                                    {item.label}
                                </a>
                            </li>
                        );
                    })}
                </ul>
            </nav>

            <button
                ref={toggleBtnRef}
                type="button"
                className="mobile-menu-toggle"
                aria-expanded={isMobileOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={isMobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                onClick={() => setIsMobileOpen((prev) => !prev)}
            >
                <span className="hamburger-box" aria-hidden="true">
                    <span className="hamburger-line" />
                    <span className="hamburger-line" />
                    <span className="hamburger-line" />
                </span>
            </button>

            <div
                id="mobile-nav-drawer"
                className="mobile-nav-drawer"
                hidden={!isMobileOpen}
            >
                <nav aria-label="Mobile Primary">
                    <ul className="mobile-nav-links">
                        {navItems.map((item, index) => {
                            const isActive = activeHref === item.href;
                            return (
                                <li key={item.href}>
                                    <a
                                        href={item.href}
                                        className={isActive ? 'is-active' : undefined}
                                        aria-current={isActive ? 'location' : undefined}
                                        onClick={handleLinkClick}
                                    >
                                        <span className="mobile-nav-index" aria-hidden="true">
                                            0{index + 1}
                                        </span>
                                        <span>{item.label}</span>
                                    </a>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            </div>
        </header>
    );
};