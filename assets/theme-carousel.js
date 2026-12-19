(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canHover = matchMedia('(hover: hover) and (pointer: fine)');
  let cleanup;

  function mount() {
    const el = document.querySelector('.blog-slider');
    if (!el || el.swiper || typeof Swiper !== 'function') return;

    const multiple = el.querySelectorAll('.swiper-slide').length > 1;
    const swiper = new Swiper(el, {
      speed: motion.matches ? 0 : 360,
      effect: 'fade',
      fadeEffect: { crossFade: true },
      loop: multiple,
      autoplay: multiple ? { delay: 5500, disableOnInteraction: false } : false,
      pagination: { el: '.blog-slider__pagination', clickable: true },
      a11y: {
        enabled: true,
        paginationBulletMessage: '切换到第 {{index}} 张推荐',
        slideLabelMessage: '第 {{index}} 张，共 {{slidesLength}} 张',
      },
    });
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let hovering = canHover.matches && el.matches(':hover');

    function syncAutoplay() {
      swiper.params.speed = motion.matches ? 0 : 360;
      if (!multiple || !swiper.autoplay) return;
      const pause = motion.matches || document.hidden || hovering || el.contains(document.activeElement);
      if (pause && swiper.autoplay.running) swiper.autoplay.stop();
      else if (!pause && !swiper.autoplay.running) swiper.autoplay.start();
    }

    el.addEventListener('pointerenter', event => {
      hovering = event.pointerType === 'mouse';
      syncAutoplay();
    }, options);
    el.addEventListener('pointerleave', () => {
      hovering = false;
      syncAutoplay();
    }, options);
    el.addEventListener('focusin', syncAutoplay, options);
    el.addEventListener('focusout', () => queueMicrotask(() => {
      if (!controller.signal.aborted) syncAutoplay();
    }), options);
    document.addEventListener('visibilitychange', syncAutoplay, options);
    motion.addEventListener('change', syncAutoplay, options);
    syncAutoplay();

    cleanup = () => {
      controller.abort();
      swiper.destroy(true, true);
      cleanup = undefined;
    };
  }

  document.addEventListener('DOMContentLoaded', mount, { once: true });
  document.addEventListener('pjax:success', mount);
  document.addEventListener('pjax:send', () => cleanup?.());
})();
