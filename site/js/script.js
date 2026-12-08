document.querySelectorAll('nav a').forEach(link => {
  link.addEventListener('click', (e) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

const graphic = document.querySelector('.hero-graphic');
let hue = 0;
setInterval(() => {
  hue = (hue + 2) % 360;
  graphic.style.filter = `drop-shadow(0 0 25px hsl(${hue},100%,60%))`;
}, 100);
