// carousel.js — свайп-карусель без зависимостей
// Тег: <x-carousel images="a.jpg, b.jpg" ratio="1/1" loop autoplay="3000"></x-carousel>
(function () {
  const STYLE_ID = 'x-carousel-styles';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      x-carousel {
        display: block;
        position: relative;
        overflow: hidden;
        touch-action: pan-y;
        user-select: none;
        -webkit-user-select: none;
      }
      x-carousel .cs-track {
        display: flex;
        height: 100%;
        transition: transform .35s ease;
        will-change: transform;
      }
      x-carousel .cs-track.is-dragging { transition: none; }
      x-carousel .cs-slide {
        flex: 0 0 100%;
        height: 100%;
      }
      x-carousel .cs-slide img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
      }
      x-carousel .cs-dots {
        position: absolute;
        bottom: 10px;
        left: 0;
        right: 0;
        display: flex;
        justify-content: center;
        gap: 6px;
        z-index: 2;
      }
      x-carousel .cs-dot {
        width: 8px;
        height: 8px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: rgba(255,255,255,.45);
        cursor: pointer;
      }
      x-carousel .cs-dot.is-active { background: #fff; }
    `;
    document.head.appendChild(style);
  }

  class CarouselElement extends HTMLElement {
    connectedCallback() {
      if (this._ready) return;
      this._ready = true;

      const srcs = (this.getAttribute('images') || '')
        .split(',').map(s => s.trim()).filter(Boolean);
      if (!srcs.length) return;

      const loop = this.hasAttribute('loop');
      const autoplay = parseInt(this.getAttribute('autoplay') || '0', 10);
      if (this.getAttribute('ratio')) {
        this.style.aspectRatio = this.getAttribute('ratio');
      }

      const track = document.createElement('div');
      track.className = 'cs-track';
      srcs.forEach(src => {
        const s = document.createElement('div');
        s.className = 'cs-slide';
        const img = document.createElement('img');
        img.src = src;
        img.alt = '';
        s.appendChild(img);
        track.appendChild(s);
      });
      this.appendChild(track);

      let index = 0;
      const dots = [];

      if (srcs.length > 1) {
        const dotsBox = document.createElement('div');
        dotsBox.className = 'cs-dots';
        srcs.forEach((_, i) => {
          const d = document.createElement('button');
          d.className = 'cs-dot';
          d.setAttribute('aria-label', `Слайд ${i + 1}`);
          d.onclick = () => go(i);
          dotsBox.appendChild(d);
          dots.push(d);
        });
        this.appendChild(dotsBox);
      }

      const update = () => {
        track.style.transform = `translateX(-${index * 100}%)`;
        dots.forEach((d, n) => d.classList.toggle('is-active', n === index));
      };
      const go = i => {
        if (loop) {
          index = (i + srcs.length) % srcs.length;
        } else {
          index = Math.max(0, Math.min(srcs.length - 1, i));
        }
        update();
      };

      // Свайп пальцем
      let startX = 0, startY = 0, dragging = false, horizontal = null;
      this.addEventListener('touchstart', e => {
        const t = e.touches[0];
        startX = t.clientX; startY = t.clientY;
        dragging = true; horizontal = null;
        track.classList.add('is-dragging');
      }, { passive: true });

      this.addEventListener('touchmove', e => {
        if (!dragging) return;
        const t = e.touches[0];
        const dx = t.clientX - startX;
        const dy = t.clientY - startY;
        if (horizontal === null) horizontal = Math.abs(dx) > Math.abs(dy);
        if (horizontal) {
          e.preventDefault();
          track.style.transform = `translateX(calc(-${index * 100}% + ${dx}px))`;
        }
      }, { passive: false });

      this.addEventListener('touchend', e => {
        if (!dragging) return;
        dragging = false;
        track.classList.remove('is-dragging');
        if (horizontal) {
          const dx = e.changedTouches[0].clientX - startX;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
          else update();
        }
      });

      // Перетаскивание мышью
      let mouseDown = false, mStartX = 0;
      this.addEventListener('mousedown', e => {
        mouseDown = true; mStartX = e.clientX;
        track.classList.add('is-dragging');
      });
      this.addEventListener('mousemove', e => {
        if (!mouseDown) return;
        track.style.transform = `translateX(calc(-${index * 100}% + ${e.clientX - mStartX}px))`;
      });
      this.addEventListener('mouseup', e => {
        if (!mouseDown) return;
        mouseDown = false;
        track.classList.remove('is-dragging');
        const dx = e.clientX - mStartX;
        if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
        else update();
      });
      this.addEventListener('mouseleave', () => {
        if (!mouseDown) return;
        mouseDown = false;
        track.classList.remove('is-dragging');
        update();
      });

      // Клавиатура
      this.tabIndex = 0;
      this.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') go(index - 1);
        if (e.key === 'ArrowRight') go(index + 1);
      });

      // Автопрокрутка
      if (autoplay > 0 && srcs.length > 1) {
        const timer = setInterval(() => go(index + 1), autoplay);
        this.addEventListener('pointerdown', () => clearInterval(timer));
      }

      update();
    }
  }

  injectStyles();
  if (!customElements.get('x-carousel')) {
    customElements.define('x-carousel', CarouselElement);
  }
})();