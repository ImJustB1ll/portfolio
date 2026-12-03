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
}

const DEFAULT_NAV_ITEMS: NavItem[] = [
    { label: 'About', href: '#about' },
    { label: 'Works', href: '#works' },
    { label: 'Contact', href: '#contact' },
];

export const Header: React.FC<HeaderProps> = ({
    brandLabel = 'ImJustB1ll',
    brandHref = '/',
    navItems = DEFAULT_NAV_ITEMS,
}) => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [activeHref, setActiveHref] = useState<string>('');
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const toggleBtnRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 24);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const sectionIds = navItems
            .map((item) => item.href)
            .filter((href) => href.startsWith('#'))
            .map((href) => href.slice(1));

        const targets = sectionIds
            .map((id) => document.getElementById(id))
            .filter((el): el is HTMLElement => el !== null);

        if (targets.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.find((entry) => entry.isIntersecting);
                if (visible?.target.id) {
                    setActiveHref(`#${visible.target.id}`);
                }
            },
            { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
        );

        targets.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [navItems]);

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

    return (
        <header
            className={`site-header${isScrolled ? ' is-scrolled' : ''}${isMobileOpen ? ' is-menu-open' : ''
                }`}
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