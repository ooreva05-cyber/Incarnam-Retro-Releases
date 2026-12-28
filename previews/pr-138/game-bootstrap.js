if (window.location.protocol === 'file:') {
  const base = document.createElement('base');
  base.href = 'aifus-game://current/';
  document.head.prepend(base);
}
