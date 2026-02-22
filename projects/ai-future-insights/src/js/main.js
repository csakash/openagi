/**
 * AI Future Insights 2026 - Main JavaScript
 * Handles animations, scroll effects, and interactivity
 */

(function() {
    'use strict';

    // ==========================================
    // Mobile Navigation Toggle
    // ==========================================
    const navToggle = document.querySelector('.nav-toggle');
    const navMenu = document.querySelector('.nav-menu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            navToggle.setAttribute('aria-expanded',
                navMenu.classList.contains('active'));
        });

        // Close menu when clicking a link
        navMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                navToggle.setAttribute('aria-expanded', 'false');
            });
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!navToggle.contains(e.target) && !navMenu.contains(e.target)) {
                navMenu.classList.remove('active');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // ==========================================
    // Scroll Reveal Animation
    // ==========================================
    const revealElements = () => {
        const elements = document.querySelectorAll(
            '.theme-card, .stat-card, .insight-card, .quote-card, .timeline-item'
        );

        elements.forEach(el => {
            el.classList.add('reveal');
        });

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        elements.forEach(el => observer.observe(el));
    };

    // ==========================================
    // Animated Number Counter
    // ==========================================
    const animateCounters = () => {
        const counters = document.querySelectorAll('.stat-value[data-target]');

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const counter = entry.target;
                    const target = parseFloat(counter.getAttribute('data-target'));
                    const duration = 2000; // 2 seconds
                    const startTime = performance.now();
                    const startValue = 0;

                    const updateCounter = (currentTime) => {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);

                        // Easing function (ease-out cubic)
                        const easeOut = 1 - Math.pow(1 - progress, 3);
                        const currentValue = startValue + (target - startValue) * easeOut;

                        // Format the number
                        if (target % 1 !== 0) {
                            counter.textContent = currentValue.toFixed(1);
                        } else {
                            counter.textContent = Math.floor(currentValue);
                        }

                        if (progress < 1) {
                            requestAnimationFrame(updateCounter);
                        } else {
                            // Ensure final value is exact
                            if (target % 1 !== 0) {
                                counter.textContent = target.toFixed(1);
                            } else {
                                counter.textContent = target;
                            }
                        }
                    };

                    requestAnimationFrame(updateCounter);
                    observer.unobserve(counter);
                }
            });
        }, {
            threshold: 0.5
        });

        counters.forEach(counter => observer.observe(counter));
    };

    // ==========================================
    // Smooth Scroll for Navigation Links
    // ==========================================
    const smoothScroll = () => {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function(e) {
                e.preventDefault();
                const targetId = this.getAttribute('href');

                if (targetId === '#') return;

                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    const navHeight = document.querySelector('.nav').offsetHeight;
                    const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - navHeight;

                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });
                }
            });
        });
    };

    // ==========================================
    // Navigation Background on Scroll
    // ==========================================
    const navScrollEffect = () => {
        const nav = document.querySelector('.nav');
        let lastScroll = 0;

        window.addEventListener('scroll', () => {
            const currentScroll = window.pageYOffset;

            // Add/remove scrolled class
            if (currentScroll > 50) {
                nav.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.3)';
            } else {
                nav.style.boxShadow = 'none';
            }

            lastScroll = currentScroll;
        });
    };

    // ==========================================
    // Theme Card Hover Effects
    // ==========================================
    const themeCardEffects = () => {
        const cards = document.querySelectorAll('.theme-card');

        cards.forEach(card => {
            card.addEventListener('mouseenter', function() {
                // Add subtle parallax effect on hover
                this.style.transition = 'transform 0.3s ease, box-shadow 0.3s ease';
            });

            // Mouse move parallax effect
            card.addEventListener('mousemove', function(e) {
                const rect = this.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;

                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                const rotateX = (y - centerY) / 20;
                const rotateY = (centerX - x) / 20;

                this.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
            });

            card.addEventListener('mouseleave', function() {
                this.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0)';
            });
        });
    };

    // ==========================================
    // Timeline Animation
    // ==========================================
    const timelineAnimation = () => {
        const timelineItems = document.querySelectorAll('.timeline-item');

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry, index) => {
                if (entry.isIntersecting) {
                    setTimeout(() => {
                        entry.target.querySelector('.timeline-marker').style.transform =
                            'translateX(-50%) scale(1.2)';
                        setTimeout(() => {
                            entry.target.querySelector('.timeline-marker').style.transform =
                                'translateX(-50%) scale(1)';
                        }, 200);
                    }, index * 100);
                }
            });
        }, {
            threshold: 0.3
        });

        timelineItems.forEach(item => observer.observe(item));
    };

    // ==========================================
    // Hero Stats Animation
    // ==========================================
    const heroStatsAnimation = () => {
        const stats = document.querySelectorAll('.hero-stat');

        stats.forEach((stat, index) => {
            stat.style.animationDelay = `${0.3 + index * 0.1}s`;
        });
    };

    // ==========================================
    // Gradient Text Animation (subtle shimmer)
    // ==========================================
    const gradientTextEffect = () => {
        const gradientTexts = document.querySelectorAll('.gradient-text');

        gradientTexts.forEach(text => {
            text.style.backgroundSize = '200% 200%';
            text.style.animation = 'gradientShimmer 3s ease infinite';
        });

        // Add keyframes dynamically
        if (!document.querySelector('#gradient-shimmer-style')) {
            const style = document.createElement('style');
            style.id = 'gradient-shimmer-style';
            style.textContent = `
                @keyframes gradientShimmer {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                }
            `;
            document.head.appendChild(style);
        }
    };

    // ==========================================
    // Initialize Everything
    // ==========================================
    const init = () => {
        // Run on DOM ready
        revealElements();
        animateCounters();
        smoothScroll();
        navScrollEffect();
        themeCardEffects();
        timelineAnimation();
        heroStatsAnimation();
        gradientTextEffect();

        // Log initialization
        console.log('AI Future Insights 2026 - Initialized');
    };

    // Run when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

})();
