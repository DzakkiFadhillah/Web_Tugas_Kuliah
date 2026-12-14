'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Progressive enhancement: without JavaScript and with reduced-motion,
// all content remains visible and fully interactive.
const revealTargets = [
  '.story-image', '.story-copy', '.section-heading',
  '.featured-grid .product-card', '.business-grid > div:first-child',
  '.business-points', '.business-image',
  '.shop-count', '.shop-grid .product-card',
  '.story-detail > *', '.business-detail > *',
  '.contact-intro', '.contact-workspace > *',
  '.detail-top > *', '.detail-lower',
  '.cart-layout > *', '.checkout-layout > *',
  '.page-heading', '.order-detail-grid > *',
  '.tracking-grid > *', '.tracking-image',
  '.account-workspace > *', '.summary-card',
];

export function MotionEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let observer: IntersectionObserver | null = null;
    const raf = requestAnimationFrame(() => {
      const main = document.querySelector('main');
      if (main) {
        main.classList.remove('v-page-enter');
        // Start once on navigation, never on quantity/tab state updates.
        void (main as HTMLElement).offsetWidth;
        main.classList.add('v-page-enter');
      }

      const targets = Array.from(document.querySelectorAll<HTMLElement>(revealTargets.join(',')));
      if (!('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver((entries, instance) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('v-is-visible');
            instance.unobserve(entry.target);
          }
        });
      }, { threshold: 0.05, rootMargin: '0px 0px -5% 0px' });

      targets.forEach((el, index) => {
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * .93) return; // Already on screen: no flash.
        el.style.setProperty('--v-delay', `${Math.min(index % 3, 2) * 65}ms`);
        if (el.matches('.story-image, .business-image, .tracking-image')) {
          el.classList.add('v-editorial-photo');
        }
        el.classList.add('v-reveal');
        observer?.observe(el);
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
