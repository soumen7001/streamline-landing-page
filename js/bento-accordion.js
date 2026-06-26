/**
 * BENTO <-> ACCORDION WRAPPER
 * ---------------------------------------------------------
 * Feature 2: Bento-to-Accordion Wrapper with State Persistence.
 * Zero external dependencies — no Radix/Shadcn/HeadlessUI/Framer Motion.
 * All transitions use native CSS transitions or the native Web Animations API.
 *
 * Behavior:
 *  - Desktop (> 768px): Bento grid. Hover/focus sets "active index" context
 *    (no panel open/close needed — bento panels are always visible on desktop,
 *    hover is purely a context signal).
 *  - Mobile (<= 768px): Accordion. Only one panel open at a time. Opening
 *    height-animates via WAAPI against measured scrollHeight.
 *  - Context Lock Constraint: if the user is hovering/interacting with a
 *    bento node on desktop and resizes past the mobile breakpoint mid-resize,
 *    that exact index is carried over and the corresponding accordion panel
 *    opens smoothly the moment the layout flips to mobile — no flash of
 *    closed state, no loss of context.
 */
(function () {
  'use strict';

  var BREAKPOINT = 768;
  var wrapper = document.getElementById('bentoWrapper');
  if (!wrapper) return;

  var items = Array.prototype.slice.call(wrapper.querySelectorAll('.bento__item'));
  var mql = window.matchMedia('(max-width: ' + BREAKPOINT + 'px)');

  // Single source of truth for "active index" — shared across both layouts.
  var activeIndex = 0;
  var isMobile = mql.matches;
  var openAnimations = new Map(); // item -> running Animation, so we can cancel cleanly

  // ---- Desktop: hover/focus sets active index context (no DOM mutation needed,
  // bento panels are statically visible; we just track which one is "active"
  // for the purpose of breakpoint-crossing context transfer). ----
  function bindDesktopContextTracking() {
    items.forEach(function (item, idx) {
      item.addEventListener('mouseenter', function () { activeIndex = idx; });
      item.addEventListener('focusin', function () { activeIndex = idx; });
    });
  }

  // ---- Accordion mechanics (mobile) ----------------------------------------
  function getPanel(item) {
    return item.querySelector('.bento__panel');
  }
  function getTrigger(item) {
    return item.querySelector('.bento__trigger');
  }

  function openPanel(item, animate) {
    var panel = getPanel(item);
    var trigger = getTrigger(item);
    item.setAttribute('data-open', 'true');
    trigger.setAttribute('aria-expanded', 'true');

    if (!animate) {
      panel.style.height = 'auto';
      return;
    }

    cancelRunningAnimation(item);
    var targetHeight = panel.scrollHeight;
    var anim = panel.animate(
      [{ height: '0px' }, { height: targetHeight + 'px' }],
      { duration: 350, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }
    );
    openAnimations.set(item, anim);
    anim.onfinish = function () {
      panel.style.height = 'auto';
      openAnimations.delete(item);
    };
  }

  function closePanel(item, animate) {
    var panel = getPanel(item);
    var trigger = getTrigger(item);
    item.setAttribute('data-open', 'false');
    trigger.setAttribute('aria-expanded', 'false');

    if (!animate) {
      panel.style.height = '0px';
      return;
    }

    cancelRunningAnimation(item);
    var startHeight = panel.offsetHeight;
    var anim = panel.animate(
      [{ height: startHeight + 'px' }, { height: '0px' }],
      { duration: 350, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', fill: 'forwards' }
    );
    openAnimations.set(item, anim);
    anim.onfinish = function () {
      panel.style.height = '0px';
      openAnimations.delete(item);
    };
  }

  function cancelRunningAnimation(item) {
    var running = openAnimations.get(item);
    if (running) {
      running.cancel();
      openAnimations.delete(item);
    }
  }

  function setAccordionState(targetIndex, animate) {
    items.forEach(function (item, idx) {
      if (idx === targetIndex) {
        openPanel(item, animate);
      } else {
        closePanel(item, animate);
      }
    });
  }

  function bindAccordionTriggers() {
    items.forEach(function (item, idx) {
      var trigger = getTrigger(item);
      trigger.addEventListener('click', function () {
        if (!isMobile) return; // desktop bento has no toggle behavior
        var isOpen = item.getAttribute('data-open') === 'true';
        activeIndex = idx;
        setAccordionState(isOpen ? -1 : idx, true);
      });
    });
  }

  // ---- Context Lock: breakpoint crossing transfer --------------------------
  function enterMobileMode() {
    isMobile = true;
    // Carry over whatever index was last active on desktop (hover/focus),
    // and open that exact panel immediately with a smooth animation —
    // this is the "programmatic context transfer" the brief requires.
    items.forEach(function (item) { item.style.removeProperty('height'); });
    setAccordionState(activeIndex, true);
  }

  function enterDesktopMode() {
    isMobile = false;
    // Reset inline heights set by WAAPI so the desktop grid isn't constrained
    // by leftover mobile panel heights.
    items.forEach(function (item) {
      var panel = getPanel(item);
      cancelRunningAnimation(item);
      panel.style.height = '';
      item.removeAttribute('data-open');
      getTrigger(item).setAttribute('aria-expanded', 'true');
    });
  }

  function handleBreakpointChange(e) {
    if (e.matches) {
      enterMobileMode();
    } else {
      enterDesktopMode();
    }
  }

  // ---- Init ------------------------------------------------------------------
  function init() {
    bindDesktopContextTracking();
    bindAccordionTriggers();

    if (isMobile) {
      // Page loaded directly at mobile width: open the first panel by default
      // (no prior desktop hover context exists yet).
      setAccordionState(activeIndex, false);
    }

    // matchMedia change listener handles live resize crossing the breakpoint,
    // including the case where the user is mid-hover on desktop.
    if (mql.addEventListener) {
      mql.addEventListener('change', handleBreakpointChange);
    } else if (mql.addListener) {
      // Safari < 14 fallback
      mql.addListener(handleBreakpointChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
