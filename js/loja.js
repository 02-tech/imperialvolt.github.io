/* Loja Imperial Volt: busca, filtro por categoria, ordenação e galeria. Sem JS a página mostra tudo. */
(function () {
  'use strict';
  var norm = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); };

  // Galeria da página de produto
  var principal = document.querySelector('.lj-galeria__principal');
  document.querySelectorAll('[data-foto]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      principal.src = a.getAttribute('data-foto');
      principal.alt = a.getAttribute('data-alt');
      document.querySelectorAll('[data-foto]').forEach(function (x) { x.removeAttribute('aria-current'); });
      a.setAttribute('aria-current', 'true');
    });
  });

  var lista = document.querySelector('[data-lista]');
  if (!lista) return;
  var cards = Array.prototype.slice.call(lista.querySelectorAll('.lj-card'));
  var busca = document.querySelector('[data-busca]');
  var ordem = document.querySelector('[data-ordem]');
  var contagem = document.querySelector('[data-contagem]');
  var vazio = document.querySelector('[data-vazio]');
  var chips = document.querySelectorAll('[data-filtro]');
  var naPaginaGeral = !!document.getElementById('todos');
  var params = new URLSearchParams(location.search);
  var cat = naPaginaGeral ? (params.get('cat') || 'todos') : null;

  function aplicar() {
    var termos = norm(busca && busca.value).split(/\s+/).filter(Boolean);
    var n = 0;
    cards.forEach(function (c) {
      var okCat = !cat || cat === 'todos' || c.dataset.cat === cat;
      var texto = c.dataset.busca;
      var okBusca = termos.every(function (t) { return texto.indexOf(t) >= 0; });
      c.hidden = !(okCat && okBusca);
      if (!c.hidden) n++;
    });
    var tipo = ordem ? ordem.value : 'destaque';
    var ordenados = cards.slice().sort(function (a, b) {
      if (tipo === 'novo') return (b.dataset.novo - a.dataset.novo) || (b.dataset.prio - a.dataset.prio);
      if (tipo === 'preco') { var pa = parseFloat(a.dataset.preco) || Infinity, pb = parseFloat(b.dataset.preco) || Infinity; return pa - pb || a.dataset.nome.localeCompare(b.dataset.nome); }
      if (tipo === 'nome') return a.dataset.nome.localeCompare(b.dataset.nome);
      return b.dataset.prio - a.dataset.prio;
    });
    ordenados.forEach(function (c) { lista.appendChild(c); });
    if (contagem) contagem.textContent = n + (n === 1 ? ' item' : ' itens');
    if (vazio) vazio.hidden = n > 0;
    if (naPaginaGeral) chips.forEach(function (ch) { ch.classList.toggle('is-ativo', ch.dataset.filtro === cat); });
  }

  // Na página geral os chips filtram sem recarregar; nas páginas de categoria são links normais.
  if (naPaginaGeral) {
    chips.forEach(function (ch) {
      ch.addEventListener('click', function (e) {
        e.preventDefault();
        cat = ch.dataset.filtro;
        var u = new URL(location.href);
        if (cat === 'todos') u.searchParams.delete('cat'); else u.searchParams.set('cat', cat);
        history.replaceState(null, '', u.pathname + u.search + '#todos');
        aplicar();
      });
    });
  }
  if (params.get('q') && busca) busca.value = params.get('q');
  if (busca) busca.addEventListener('input', aplicar);
  if (ordem) ordem.addEventListener('change', aplicar);
  aplicar();
})();
