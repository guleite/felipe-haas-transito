/* Felipe Raúl Haas | Movimento
   Revelações ao rolar, luz que segue o cursor, paralaxe das fotos, números que contam,
   frases que acendem, luz âmbar na linha do prazo e o retrato fixo da seção Na mídia. */
(function () {
  'use strict';

  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ponteiroFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var temIO = 'IntersectionObserver' in window;

  function $$(sel, raiz) { return Array.prototype.slice.call((raiz || document).querySelectorAll(sel)); }
  function limita(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ---------- Progresso da leitura ---------- */
  var lido = document.querySelector('[data-progresso-pagina]');

  /* ---------- Revelação ao rolar ---------- */
  if (!reduz && temIO) {
    var ALVOS = [
      '.falas__abre', '.falas__fecha', '.falas .acoes',
      '.cab', '.destaque', '.indice li',
      '.prazo h2', '.prazo__lead', '.linha li', '.prazo__nota', '.prazo .btn',
      '.diag__app',
      '.etapas li',
      '.midia__cab', '.recorte', '.midia__mais h3', '.midia__mais li', '.midia__mais .link',
      '.sobre__texto > *',
      '.depo__item',
      '.faq__cab', '.faq__lista details',
      '.final__texto > *',
      '.contato__grade > *', '.rodape__in > *'
    ];
    var FOTOS = ['.prazo__foto', '.sobre__foto', '.final__foto'];

    var revelar = [];
    ALVOS.forEach(function (sel) {
      $$(sel).forEach(function (el) {
        if (el.hasAttribute('data-revela')) return;
        el.setAttribute('data-revela', '');
        revelar.push(el);
      });
    });
    FOTOS.forEach(function (sel) {
      $$(sel).forEach(function (el) { el.setAttribute('data-revela', 'foto'); revelar.push(el); });
    });

    /* irmãos entram em sequência */
    revelar.forEach(function (el) {
      if (el.getAttribute('data-revela') === 'foto') return;
      var irmaos = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute('data-revela'); });
      var i = irmaos.indexOf(el);
      if (i > 0) el.style.setProperty('--atraso', Math.min(i, 6) * 0.09 + 's');
    });

    var ioRevela = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visivel');
        ioRevela.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revelar.forEach(function (el) { ioRevela.observe(el); });
  }

  /* ---------- Números que contam (O que está em jogo) ---------- */
  var contadores = $$('[data-conta]');
  contadores.forEach(function (dt) {
    var final = dt.textContent;
    dt.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = final;
    var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true'); vis.textContent = final;
    dt.appendChild(sr); dt.appendChild(vis);
    dt._vis = vis; dt._final = final;
  });

  function formata(dt, v) {
    var casas = Number(dt.getAttribute('data-casas') || 0);
    return (dt.getAttribute('data-prefixo') || '') +
      v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) +
      (dt.getAttribute('data-sufixo') || '');
  }
  function conta(dt) {
    var alvo = Number(dt.getAttribute('data-conta'));
    var dur = 1700, t0 = null;
    function passo(t) {
      if (!t0) t0 = t;
      var p = limita((t - t0) / dur, 0, 1);
      var e = 1 - Math.pow(2, -10 * p);           /* desacelera no fim */
      dt._vis.textContent = p < 1 ? formata(dt, alvo * e) : dt._final;
      if (p < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }
  if (!reduz && temIO && contadores.length) {
    contadores.forEach(function (dt) { dt._vis.textContent = formata(dt, 0); });
    var ioConta = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (!e.isIntersecting) return;
        conta(e.target);
        ioConta.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    contadores.forEach(function (dt) { ioConta.observe(dt); });
  }

  /* ---------- Luz que segue o cursor (topo e CTA final) ---------- */
  if (!reduz && ponteiroFino) {
    $$('[data-luz]').forEach(function (secao) {
      var luz = secao.querySelector('.luz-cursor');
      if (!luz) return;
      var caixa = luz.parentNode;
      var foto = caixa.querySelector('img');
      var pendente = null;
      secao.addEventListener('pointermove', function (ev) {
        pendente = ev;
        if (secao._raf) return;
        secao._raf = requestAnimationFrame(function () {
          secao._raf = null;
          var r = caixa.getBoundingClientRect();
          var x = pendente.clientX - r.left, y = pendente.clientY - r.top;
          caixa.style.setProperty('--mx', x + 'px');
          caixa.style.setProperty('--my', y + 'px');
          if (foto) {
            foto.style.setProperty('--px', ((x / r.width) - 0.5) * -16 + 'px');
            foto.style.setProperty('--pq', ((y / r.height) - 0.5) * -10 + 'px');
          }
          secao.classList.add('is-luz');
        });
      });
      secao.addEventListener('pointerleave', function () {
        secao.classList.remove('is-luz');
        if (foto) { foto.style.setProperty('--px', '0px'); foto.style.setProperty('--pq', '0px'); }
      });
    });

    /* recortes de jornal inclinam na direção do cursor */
    $$('.recorte').forEach(function (rec) {
      var papel = rec.querySelector('.recorte__papel');
      rec.addEventListener('pointermove', function (ev) {
        var r = papel.getBoundingClientRect();
        var nx = (ev.clientX - r.left) / r.width, ny = (ev.clientY - r.top) / r.height;
        rec.classList.add('is-inclinado');
        papel.style.setProperty('--ry', (nx - 0.5) * 9 + 'deg');
        papel.style.setProperty('--rx', (0.5 - ny) * 7 + 'deg');
        papel.style.setProperty('--gx', nx * 100 + '%');
        papel.style.setProperty('--gy', ny * 100 + '%');
      });
      rec.addEventListener('pointerleave', function () {
        rec.classList.remove('is-inclinado');
        papel.style.setProperty('--rx', '0deg');
        papel.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Tudo o que depende da rolagem, num só quadro ---------- */
  var paralaxe = reduz ? [] : $$('[data-paralaxe]');
  var falas = document.querySelector('.falas__lista');
  var falasItens = falas ? $$('li', falas) : [];
  var linha = document.querySelector('[data-linha-prazo]');
  var linhaItens = linha ? $$('li', linha) : [];
  var midia = document.querySelector('.midia');
  var midiaFoto = document.querySelector('[data-midia-foto]');
  var midiaFeixe = document.querySelector('.midia__feixe');
  var mobile = window.matchMedia('(max-width: 899px)');
  var agendado = false;

  function quadro() {
    agendado = false;
    var vh = window.innerHeight;
    var doc = document.documentElement;

    if (lido) {
      var total = doc.scrollHeight - vh;
      lido.style.setProperty('--lido', total > 0 ? limita(window.scrollY / total, 0, 1).toFixed(4) : 0);
    }

    paralaxe.forEach(function (img) {
      var r = img.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var fator = Number(img.getAttribute('data-paralaxe')) || 0.1;
      var desvio = (r.top + r.height / 2) - vh / 2;
      img.style.setProperty('--py', (-desvio * fator).toFixed(1) + 'px');
    });

    /* a frase mais perto do centro da tela acende */
    if (falas && !reduz) {
      var rf = falas.getBoundingClientRect();
      var ativa = rf.top < vh * 0.75 && rf.bottom > vh * 0.25;
      falas.classList.toggle('tem-foco', ativa);
      if (ativa) {
        var melhor = null, dist = Infinity;
        falasItens.forEach(function (li) {
          var r = li.getBoundingClientRect();
          var d = Math.abs(r.top + r.height / 2 - vh * 0.5);
          if (d < dist) { dist = d; melhor = li; }
        });
        falasItens.forEach(function (li) { li.classList.toggle('is-foco', li === melhor); });
      }
    }

    /* luz âmbar descendo pela linha do prazo */
    if (linha && linhaItens.length) {
      var rl = linha.getBoundingClientRect();
      var primeiro = linhaItens[0].getBoundingClientRect().top + 18;
      var ultimo = linhaItens[linhaItens.length - 1].getBoundingClientRect().top + 18;
      var fim = reduz ? ultimo : limita(vh * 0.62, primeiro, ultimo);
      if (!reduz && !mobile.matches) linha.style.setProperty('--luz-h', Math.max(0, fim - primeiro).toFixed(1) + 'px');
      linhaItens.forEach(function (li) {
        var cy = li.getBoundingClientRect().top + 18;
        li.classList.toggle('is-passou', reduz ? rl.top < vh : cy <= Math.max(fim, primeiro) + 1 && rl.top < vh * 0.62);
      });
    }

    /* retrato da seção Na mídia: aproxima devagar e a luz atravessa */
    if (midia && midiaFoto && !reduz) {
      var rm = midia.getBoundingClientRect();
      if (rm.bottom > 0 && rm.top < vh) {
        var curso = mobile.matches ? rm.height + vh : Math.max(1, rm.height - vh);
        var p = mobile.matches ? limita((vh - rm.top) / curso, 0, 1) : limita(-rm.top / curso, 0, 1);
        midiaFoto.style.setProperty('--zoom', (1.12 - 0.12 * p).toFixed(4));
        if (midiaFeixe) midiaFeixe.style.setProperty('--feixe', (-45 + 90 * p).toFixed(2) + '%');
      }
    }
  }

  function agenda() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(quadro);
  }
  window.addEventListener('scroll', agenda, { passive: true });
  window.addEventListener('resize', agenda);
  window.addEventListener('load', agenda);
  quadro();
})();
