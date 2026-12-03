// Leave navigation visible when JavaScript is unavailable.
const menuButton = document.querySelector('#menu-toggle');
const menu = document.querySelector('#site-menu');
const compact = matchMedia('(max-width: 760px)');

function setMenu(open) {
  menu.hidden = compact.matches && !open;
  menuButton.hidden = !compact.matches;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
}

setMenu(false);
compact.addEventListener('change', () => setMenu(false));
menuButton.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && compact.matches && !menu.hidden) {
    setMenu(false);
    menuButton.focus();
  }
});
