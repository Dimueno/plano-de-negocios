/* Utilitários: escape de HTML, números no formato brasileiro, acesso por caminho. */
(function (root) {
  'use strict';

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // "1.234,56" -> 1234.56 ; "12,5" -> 12.5 ; "abc" -> 0
  function parseBR(s) {
    if (typeof s === 'number') return isFinite(s) ? s : 0;
    s = String(s || '').trim().replace(/[^\d,.\-]/g, '');
    if (!s) return 0;
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');   // "3.000" e "1.234.567" = milhares (padrão brasileiro)
    else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
    var v = parseFloat(s);
    return isFinite(v) ? v : 0;
  }

  var nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  var nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var nfBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function brl(v) { return nfBRL.format(isFinite(v) ? v : 0); }
  function num2(v) { return nf2.format(isFinite(v) ? v : 0); }
  function num0(v) { return nf0.format(isFinite(v) ? v : 0); }
  function num1(v) { return nf1.format(isFinite(v) ? v : 0); }
  function pct(v) { return nf2.format(isFinite(v) ? v : 0) + '%'; }

  // valor para dentro de um <input>: zero vira vazio (placeholder mostra o formato)
  function paraInput(v, tipo) {
    if (!v) return '';
    if (tipo === 'int') return String(Math.round(v));
    return nf2.format(v);
  }

  function getPath(o, path) {
    var parts = String(path).split('.');
    for (var i = 0; i < parts.length; i++) {
      if (o === null || o === undefined) return undefined;
      o = o[parts[i]];
    }
    return o;
  }
  function setPath(o, path, val) {
    var parts = String(path).split('.');
    var proibido = ['__proto__', 'constructor', 'prototype'];
    for (var j = 0; j < parts.length; j++) if (proibido.indexOf(parts[j]) >= 0) return false;
    for (var i = 0; i < parts.length - 1; i++) {
      if (o[parts[i]] === undefined || o[parts[i]] === null) return false;
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = val;
    return true;
  }

  function debounce(fn, ms) {
    var t;
    return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  }

  function dataBR(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  var api = { esc: esc, parseBR: parseBR, brl: brl, num0: num0, num1: num1, num2: num2, pct: pct, paraInput: paraInput, getPath: getPath, setPath: setPath, debounce: debounce, dataBR: dataBR, uid: uid };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PNUtil = api;
})(typeof self !== 'undefined' ? self : this);
