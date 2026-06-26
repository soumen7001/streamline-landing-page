/**
 * 3D INTERACTIVE TILT EFFECT
 * ---------------------------------------------------------
 * Zero external dependencies. Uses hardware-accelerated transforms
 * and requestAnimationFrame for high performance (60fps/120fps scrolling/tilt).
 * Motion timing follows hackathon spec: micro-interactions use 175ms ease-out.
 */
(function () {
  'use strict';

  var BREAKPOINT = 768;
  var mql = window.matchMedia('(max-width: ' + BREAKPOINT + 'px)');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function initTilt() {
    var elements = document.querySelectorAll('.price-card, .bento__item');

    elements.forEach(function (el) {
      var maxTilt = el.classList.contains('bento__item--wide') ? 3 : 8;

      el.addEventListener('mouseenter', function () {
        if (mql.matches || reducedMotion.matches) return;
        el.style.transition = 'none';
      });

      el.addEventListener('mousemove', function (e) {
        if (mql.matches || reducedMotion.matches) return;

        var rect = el.getBoundingClientRect();
        var x = e.clientX - rect.left;
        var y = e.clientY - rect.top;

        var w = rect.width;
        var h = rect.height;

        var tiltX = (y / h - 0.5) * -maxTilt;
        var tiltY = (x / w - 0.5) * maxTilt;

        window.requestAnimationFrame(function () {
          el.style.transform = 'perspective(1000px) rotateX(' + tiltX + 'deg) rotateY(' + tiltY + 'deg) scale3d(1.02, 1.02, 1.02)';

          var parallaxElements = el.querySelectorAll('.bento__icon, .price-card__currency, .price-card__value, .price-card__tier');
          parallaxElements.forEach(function (item) {
            item.style.transform = 'translateZ(30px)';
            item.style.transition = 'transform 0.1s ease-out';
          });
        });
      });

      el.addEventListener('mouseleave', function () {
        var snapbackTransition = 'transform 175ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 175ms cubic-bezier(0.16, 1, 0.3, 1), border-color 175ms cubic-bezier(0.16, 1, 0.3, 1)';
        el.style.transition = reducedMotion.matches ? 'none' : snapbackTransition;
        window.requestAnimationFrame(function () {
          el.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';

          var parallaxElements = el.querySelectorAll('.bento__icon, .price-card__currency, .price-card__value, .price-card__tier');
          parallaxElements.forEach(function (item) {
            item.style.transform = '';
            item.style.transition = reducedMotion.matches ? 'none' : 'transform 175ms cubic-bezier(0.16, 1, 0.3, 1)';
          });
        });
      });
    });
  }

  function cleanupTilt() {
    var elements = document.querySelectorAll('.price-card, .bento__item');
    elements.forEach(function (el) {
      el.style.transform = '';
      el.style.transition = '';
      var parallaxElements = el.querySelectorAll('.bento__icon, .price-card__currency, .price-card__value, .price-card__tier');
      parallaxElements.forEach(function (item) {
        item.style.transform = '';
        item.style.transition = '';
      });
    });
  }

  function handleBreakpointChange(e) {
    if (e.matches) {
      cleanupTilt();
    } else {
      initTilt();
    }
  }

  if (!mql.matches) {
    initTilt();
  }

  if (mql.addEventListener) {
    mql.addEventListener('change', handleBreakpointChange);
  } else if (mql.addListener) {
    mql.addListener(handleBreakpointChange);
  }
})();