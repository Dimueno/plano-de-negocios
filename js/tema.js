/* Aplica o tema (claro/escuro) antes de a página aparecer, para não piscar. */
(function () {
  'use strict';
  var t = null;
  try { t = localStorage.getItem('pn1:tema'); } catch (_) { /* ignora */ }
  if (t !== 'claro' && t !== 'escuro') t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'escuro' : 'claro';
  document.documentElement.setAttribute('data-tema', t);
})();
