'use client';

import {useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';

/**
 * Quiet, functional enhancements. No external motion library, no layout shifts,
 * and nothing essential is hidden if JavaScript is disabled.
 */
export function ExperienceEnhancements() {
  const pathname = usePathname();
  const progress = useRef<HTMLSpanElement>(null);
  const [canGoUp, setCanGoUp] = useState(false);
  const eligible = pathname === '/' || pathname === '/shop' || pathname === '/our-story' || pathname === '/for-business';

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    const update = () => {
      raf = 0;
      const scrollMax = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      const fraction = scrollMax ? Math.max(0, Math.min(1, window.scrollY / scrollMax)) : 0;
      if (progress.current) progress.current.style.transform = `scaleX(${fraction})`;
      setCanGoUp(eligible && scrollMax > 850 && window.scrollY > 630);
      const hero = document.querySelector<HTMLElement>('.home-hero .hero-photo');
      if (hero && !reduceMotion.matches && window.innerWidth > 690) {
        hero.style.setProperty('--editorial-drift', `${Math.min(14, window.scrollY * 0.024).toFixed(1)}px`);
      }
    };
    const queue = () => { if (!raf) raf = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', queue, {passive: true});
    window.addEventListener('resize', queue, {passive: true});
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [pathname, eligible]);

  return <>
    <div className="v-reading-track" aria-hidden="true"><span ref={progress}/></div>
    {eligible && <button
      type="button"
      className={'v-return-top' + (canGoUp ? ' is-visible' : '')}
      aria-label="Back to top"
      tabIndex={canGoUp ? 0 : -1}
      onClick={() => window.scrollTo({top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})}
    ><span aria-hidden="true">↑</span><span>Top</span></button>}
  </>;
}
