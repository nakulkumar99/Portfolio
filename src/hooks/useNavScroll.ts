import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollToPlugin, ScrollTrigger);

// -----------------------------------------------------------------------------
// Tweakable constants
// -----------------------------------------------------------------------------

/** Fallback when the real navbar height cannot be measured. */
export const NAV_OFFSET_FALLBACK = 80;

/** Pixels per second used to derive the scroll duration from the distance. */
export const SCROLL_SPEED_DIVISOR = 2200;

/** Duration bounds in seconds, regardless of distance. */
export const SCROLL_MIN_DURATION = 0.7;
export const SCROLL_MAX_DURATION = 1.6;

/** GSAP ease for the scroll animation. */
export const SCROLL_EASE = 'power3.inOut' as const;

/** Debounce for ScrollTrigger.refresh() after a resize/orientation change. */
export const RESIZE_REFRESH_DEBOUNCE = 150;

/** Breathing room below the navbar for a section's designated landing content. */
export const LANDING_CONTENT_GAP = 24;

type ScrollDestination = {
  target: HTMLElement | null;
  home: boolean;
  hashToPush: string | null;
  skipMobileMenuClose: boolean;
};

const decodeHashId = (hash: string): string => {
  const rawId = hash.startsWith('#') ? hash.slice(1) : hash;
  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
};

/**
 * One delegated smooth-scroll handler for every `<a href="#...">` on the page.
 * Uses GSAP ScrollToPlugin together with the existing ScrollTrigger instance.
 */
export function useNavScroll(): void {
  useEffect(() => {
    let activeTween: ReturnType<typeof gsap.to> | null = null;
    let activeDestination: ScrollDestination | null = null;
    let animationToken = 0;
    let resizeTimer: number | undefined;
    let disposed = false;
    let userNavigated = false;

    const prefersReducedMotion = (): boolean =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getNavOffset = (): number => {
      const navbar = document.querySelector<HTMLElement>('nav');
      const measured = navbar?.offsetHeight ?? 0;
      return measured > 0 ? measured : NAV_OFFSET_FALLBACK;
    };

    /**
     * The navbar shrinks from py-4 to py-2 once the page scrolls past its
     * threshold. Landing offsets use that settled height so a section lands in
     * the same place whether the click starts at the top or mid-page.
     */
    const getSettledNavOffset = (): number => {
      const navbar = document.querySelector<HTMLElement>('nav');
      const measured = navbar?.getBoundingClientRect().height ?? 0;
      if (!navbar || measured <= 0) return NAV_OFFSET_FALLBACK;

      const styles = window.getComputedStyle(navbar);
      const paddingY = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
      const contentHeight = measured - paddingY;
      // Settled navbar uses py-2 (8px top + 8px bottom).
      return contentHeight > 0 ? contentHeight + 16 : measured;
    };

    const focusTarget = (target: HTMLElement | null): void => {
      if (!target) return;
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
    };

    // The existing Navbar renders the mobile panel as the header row's next sibling.
    const getToggleAndMobilePanel = (): {
      toggle: HTMLButtonElement;
      panel: HTMLElement;
    } | null => {
      const toggle = document.querySelector<HTMLButtonElement>(
        'button[aria-label="Toggle menu"]',
      );
      if (!toggle || toggle.getClientRects().length === 0) return null;

      const panel = toggle.parentElement?.nextElementSibling;
      if (!(panel instanceof HTMLElement) || panel.getClientRects().length === 0) {
        return null;
      }

      return { toggle, panel };
    };

    const closeMobileMenuIfOpen = (): void => {
      const state = getToggleAndMobilePanel();
      if (!state) return;
      state.toggle.click();
    };

    const cancelActiveTween = (): void => {
      if (!activeTween) return;
      animationToken += 1;
      activeTween.kill();
      activeTween = null;
      activeDestination = null;
    };

    // Always measure live; never cache a target's page position across scroll/resize.
    const getDestinationY = (destination: ScrollDestination): number => {
      if (destination.home || !destination.target) return 0;
      const target = destination.target;

      // A section can nominate the exact content that should sit just below
      // the navbar when landed on (e.g. Skills, past its top padding).
      const landingContent = target.querySelector<HTMLElement>('[data-nav-landing]');
      if (landingContent) {
        const landingTop = landingContent.getBoundingClientRect().top + window.scrollY;
        return Math.max(0, landingTop - getSettledNavOffset() - LANDING_CONTENT_GAP);
      }

      const navOffset = getNavOffset();
      const targetTop = target.getBoundingClientRect().top + window.scrollY;
      return Math.max(0, targetTop - navOffset);
    };

    const scrollToDestination = (destination: ScrollDestination): void => {
      cancelActiveTween();
      const token = ++animationToken;
      activeDestination = destination;

      const y = getDestinationY(destination);
      const distance = Math.abs(y - window.scrollY);
      const duration = prefersReducedMotion()
        ? 0
        : Math.min(
            SCROLL_MAX_DURATION,
            Math.max(SCROLL_MIN_DURATION, distance / SCROLL_SPEED_DIVISOR),
          );

      const tween = gsap.to(window, {
        scrollTo: { y, autoKill: true },
        duration,
        ease: SCROLL_EASE,
        overwrite: true,
        onUpdate: () => {
          // Keep ScrollTrigger's scrubbed timelines in sync without touching scrub.
          ScrollTrigger.update();
        },
        onComplete: () => {
          if (token !== animationToken) return;
          activeTween = null;
          activeDestination = null;

          if (destination.hashToPush && window.location.hash !== destination.hashToPush) {
            window.history.pushState(null, '', destination.hashToPush);
          }
          if (!destination.skipMobileMenuClose) {
            closeMobileMenuIfOpen();
          }
          focusTarget(destination.target);
        },
        onInterrupt: () => {
          if (token === animationToken) {
            activeTween = null;
            activeDestination = null;
          }
        },
      });

      activeTween = tween;
    };

    const handleClick = (event: MouseEvent): void => {
      if (event.defaultPrevented) return;
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (!(event.target instanceof Element)) return;

      const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;

      const href = link.getAttribute('href');
      if (!href) return;

      const id = decodeHashId(href);
      event.preventDefault();
      userNavigated = true;

      // "Home" and "#" always go to the very top of the page.
      if (id === '' || id === 'home') {
        const homeTarget = id === 'home' ? document.getElementById(id) : null;
        ScrollTrigger.refresh();
        scrollToDestination({
          target: homeTarget,
          home: true,
          hashToPush: id === 'home' ? `#${id}` : null,
          skipMobileMenuClose: false,
        });
        return;
      }

      const target = document.getElementById(id);
      if (!target) return;

      // Navbar's mobile links already close the menu via React; don't risk
      // toggling it back open while Framer Motion's exit animation is running.
      const mobileState = getToggleAndMobilePanel();
      const clickedInsideMobileMenu = mobileState?.panel.contains(link) ?? false;

      // Refresh before measuring so pinned/tall sections report current positions.
      ScrollTrigger.refresh();

      scrollToDestination({
        target,
        home: false,
        hashToPush: `#${id}`,
        skipMobileMenuClose: clickedInsideMobileMenu,
      });
    };

    const handleResize = (): void => {
      if (resizeTimer !== undefined) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = undefined;
        if (disposed) return;

        ScrollTrigger.refresh();

        // If a scroll is still in flight, re-measure its destination for the new viewport.
        if (activeTween && activeDestination) {
          scrollToDestination(activeDestination);
        }
      }, RESIZE_REFRESH_DEBOUNCE);
    };

    const waitForAssets = async (): Promise<void> => {
      const imagePromises = Array.from(document.images).map(
        (image) =>
          new Promise<void>((resolve) => {
            if (image.complete) {
              resolve();
              return;
            }
            const done = (): void => resolve();
            image.addEventListener('load', done, { once: true });
            image.addEventListener('error', done, { once: true });
          }),
      );

      const windowLoad =
        document.readyState === 'complete'
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              window.addEventListener('load', () => resolve(), { once: true });
            });

      await Promise.all([document.fonts.ready, ...imagePromises, windowLoad]);

      // Let layout settle after fonts/images before measuring anything.
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => resolve());
      });
    };

    const scrollToInitialHash = async (): Promise<void> => {
      const initialHash = window.location.hash;
      if (!initialHash || initialHash === '#') return;

      await waitForAssets();
      if (disposed || userNavigated || window.location.hash !== initialHash) return;

      const id = decodeHashId(initialHash);
      if (id === '' || id === 'home') {
        const homeTarget = document.getElementById('home');
        ScrollTrigger.refresh();
        scrollToDestination({
          target: homeTarget,
          home: true,
          hashToPush: null,
          skipMobileMenuClose: true,
        });
        return;
      }

      const target = document.getElementById(id);
      if (!target) return;

      ScrollTrigger.refresh();

      scrollToDestination({
        target,
        home: false,
        hashToPush: null,
        skipMobileMenuClose: true,
      });
    };

    document.addEventListener('click', handleClick);
    window.addEventListener('wheel', cancelActiveTween, { passive: true });
    window.addEventListener('touchstart', cancelActiveTween, { passive: true });
    window.addEventListener('touchmove', cancelActiveTween, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    void scrollToInitialHash().catch(() => {
      // Ignore pending asset waits if the page is unmounted or navigated away.
    });

    return () => {
      disposed = true;
      userNavigated = true;
      document.removeEventListener('click', handleClick);
      window.removeEventListener('wheel', cancelActiveTween);
      window.removeEventListener('touchstart', cancelActiveTween);
      window.removeEventListener('touchmove', cancelActiveTween);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (resizeTimer !== undefined) {
        window.clearTimeout(resizeTimer);
      }
      animationToken += 1;
      activeTween?.kill();
      activeTween = null;
      activeDestination = null;
    };
  }, []);
}
