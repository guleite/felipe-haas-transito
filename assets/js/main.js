/* Felipe Raúl Haas | Trânsito e Lei Seca */
(function () {
  'use strict';

  var WA = 'https://wa.me/5551981079736';
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function linkWA(texto) { return WA + '?text=' + encodeURIComponent(texto); }

  /* ---------- Links de WhatsApp com mensagem pronta ---------- */
  document.querySelectorAll('[data-wa]').forEach(function (a) {
    a.href = linkWA(a.getAttribute('data-wa'));
  });

  /* ---------- Ano no rodapé ---------- */
  var ano = document.querySelector('[data-ano]');
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Cabeçalho sólido ao rolar ---------- */
  var topo = document.querySelector('[data-topo]');
  var barra = document.querySelector('[data-barra]');
  var hero = document.querySelector('.hero');
  var barraBloqueada = false;

  function aoRolar() {
    var y = window.scrollY;
    if (topo) topo.classList.toggle('is-solido', y > 40);
    if (barra && hero) {
      var passouHero = y > hero.offsetHeight * 0.75;
      barra.classList.toggle('is-visivel', passouHero && !barraBloqueada);
    }
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  /* A barra some onde já existe um botão principal na tela */
  if ('IntersectionObserver' in window && barra) {
    var visiveis = new Set();
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target);
      });
      barraBloqueada = visiveis.size > 0;
      aoRolar();
    }, { threshold: 0.15 });
    document.querySelectorAll('#diagnostico, .final, .rodape').forEach(function (el) { io.observe(el); });
  }

  /* ---------- Título do topo termina junto com os botões (computador) ---------- */
  var heroTexto = document.querySelector('.hero__texto');
  var telaGrande = window.matchMedia('(min-width: 900px)');
  function ajustaTitulo() {
    if (!heroTexto) return;
    var h1 = heroTexto.querySelector('h1');
    var botoes = heroTexto.querySelectorAll('.acoes > *');
    h1.style.fontSize = '';
    if (!telaGrande.matches || botoes.length < 2) return;
    var ini = botoes[0].getBoundingClientRect();
    var fim = botoes[botoes.length - 1].getBoundingClientRect();
    if (Math.abs(ini.top - fim.top) > 2) return;          /* botões empilhados: fica o tamanho do CSS */
    var cs = getComputedStyle(h1);
    var fs = parseFloat(cs.fontSize);
    var ls = parseFloat(cs.letterSpacing) || 0;             /* o espaçamento depois do ponto não aparece */
    var maior = 0;
    h1.querySelectorAll('.h-linha > span').forEach(function (s) {
      maior = Math.max(maior, s.getBoundingClientRect().width);
    });
    if (maior > ls) h1.style.fontSize = (fs * (fim.right - ini.left) / (maior - ls)).toFixed(2) + 'px';
  }
  ajustaTitulo();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustaTitulo);
  window.addEventListener('resize', ajustaTitulo);

  /* ==========================================================================
     Ficha do caso (quiz)
     ========================================================================== */
  var quiz = document.querySelector('[data-quiz]');
  if (!quiz) return;

  var form = quiz.querySelector('[data-form]');
  var passos = Array.prototype.slice.call(quiz.querySelectorAll('[data-passo]'));
  var contador = quiz.querySelector('[data-contador]');
  var progresso = quiz.querySelector('[data-progresso]');
  var voltar = quiz.querySelector('[data-voltar]');
  var ficha = quiz.querySelector('.ficha');
  var fichaNum = quiz.querySelector('[data-ficha-num]');
  var fichaData = quiz.querySelector('[data-ficha-data]');
  var aguarda = quiz.querySelector('.ficha__aguarda');
  var waFinal = quiz.querySelector('[data-wa-final]');

  var range = quiz.querySelector('[data-dias]');
  var diasBox = quiz.querySelector('[data-variante="dias"]');
  var quandoBox = quiz.querySelector('[data-variante="quando"]');
  var legendaPrazo = quiz.querySelector('[data-legenda-prazo]');
  var diasNum = quiz.querySelector('[data-dias-num]');
  var diasRot = quiz.querySelector('[data-dias-rot]');
  var diasStatus = quiz.querySelector('[data-dias-status]');
  var chips = Array.prototype.slice.call(quiz.querySelectorAll('[data-prazo-chip]'));
  var inNome = quiz.querySelector('[data-input="nome"]');
  var inCidade = quiz.querySelector('[data-input="cidade"]');
  var erro = quiz.querySelector('[data-erro]');

  var PERGUNTA = { 1: 'Pergunta 1 de 4', 2: 'Pergunta 2 de 4', 3: 'Uma pausa rápida', 4: 'Pergunta 3 de 4', 5: 'Pergunta 4 de 4', 6: 'Ficha concluída' };
  var BARRA = { 1: 4, 2: 26, 3: 44, 4: 56, 5: 80, 6: 100 };

  var estado, historico, atual, chipAtivo, mensagem;

  function novaFicha() {
    fichaNum.textContent = String(Math.floor(1000 + Math.random() * 9000));
    fichaData.textContent = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function escreve(campo, valor) {
    var linha = ficha.querySelector('[data-linha="' + campo + '"]');
    if (!linha) return;
    var dd = linha.querySelector('dd');
    if (dd.textContent === valor) return;
    dd.textContent = valor;
    linha.classList.remove('is-preenchido');
    if (valor) { void linha.offsetWidth; linha.classList.add('is-preenchido'); }
  }

  function irPara(n, semFoco) {
    passos.forEach(function (p) {
      var ativo = Number(p.getAttribute('data-passo')) === n;
      p.hidden = !ativo;
      p.classList.toggle('is-ativo', ativo);
      p.classList.remove('is-entrando');
      if (ativo && !reduz) { void p.offsetWidth; p.classList.add('is-entrando'); }
    });
    atual = n;
    contador.textContent = PERGUNTA[n];
    progresso.style.width = BARRA[n] + '%';
    voltar.hidden = !(n > 1 && n < 6);

    if (semFoco) return;
    var alvo = passos[n - 1];
    var foco = n === 6 ? alvo : alvo.querySelector('[aria-checked="true"], .opcao, input:not([type="range"]), [data-avancar], [data-dias]');
    if (foco) foco.focus({ preventScroll: true });
    var topoPainel = quiz.getBoundingClientRect().top;
    if (topoPainel < 0 || topoPainel > window.innerHeight * 0.6) {
      quiz.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function avancar(n) { historico.push(atual); irPara(n); }

  /* ---------- Opções (radiogroups) ---------- */
  function ligarGrupo(grupo) {
    var campo = grupo.getAttribute('data-campo');
    var opcoes = Array.prototype.slice.call(grupo.querySelectorAll('.opcao'));

    function marca(op) {
      opcoes.forEach(function (o) {
        var sim = o === op;
        o.setAttribute('aria-checked', sim ? 'true' : 'false');
        o.tabIndex = sim ? 0 : -1;
      });
    }
    opcoes.forEach(function (o, i) { o.tabIndex = i === 0 ? 0 : -1; });

    opcoes.forEach(function (op, i) {
      op.addEventListener('click', function () {
        marca(op);
        var valor = op.getAttribute('data-valor');
        estado[campo] = valor;
        escreve(campo, valor);

        var proximo;
        if (campo === 'situacao') proximo = 2;
        else if (campo === 'notificacao') {
          var sem = op.hasAttribute('data-sem-notificacao');
          diasBox.hidden = sem; quandoBox.hidden = !sem;
          legendaPrazo.textContent = sem ? 'Quando aconteceu?' : 'Quantos dias faltam para o prazo?';
          estado.prazo = ''; escreve('prazo', '');
          proximo = 3;
        } else if (campo === 'prazo') proximo = 5;
        setTimeout(function () { avancar(proximo); }, reduz ? 0 : 380);
      });

      op.addEventListener('keydown', function (e) {
        var k = e.key, j = null;
        if (k === 'ArrowDown' || k === 'ArrowRight') j = (i + 1) % opcoes.length;
        if (k === 'ArrowUp' || k === 'ArrowLeft') j = (i - 1 + opcoes.length) % opcoes.length;
        if (j !== null) { e.preventDefault(); opcoes[j].tabIndex = 0; op.tabIndex = -1; opcoes[j].focus(); }
      });
    });

    grupo._limpa = function () {
      opcoes.forEach(function (o, i) { o.setAttribute('aria-checked', 'false'); o.tabIndex = i === 0 ? 0 : -1; });
    };
  }
  var grupos = Array.prototype.slice.call(quiz.querySelectorAll('[data-campo]'));
  grupos.forEach(ligarGrupo);

  quiz.querySelector('[data-avancar]').addEventListener('click', function () { avancar(4); });

  /* ---------- Régua de dias ---------- */
  function textoDias(v) { return v === 0 ? 'Vence hoje' : 'Faltam ' + v + (v === 1 ? ' dia' : ' dias'); }

  function atualizaDias() {
    var v = Number(range.value);
    chipAtivo = null;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    range.style.setProperty('--v', v);
    if (v === 0) { diasNum.textContent = 'Hoje'; diasRot.textContent = ''; }
    else { diasNum.textContent = v; diasRot.textContent = v === 1 ? 'dia' : 'dias'; }
    var urgente = v <= 5;
    diasBox.classList.toggle('is-urgente', urgente);
    diasStatus.textContent = urgente
      ? 'Prazo curto. Fale com o Felipe hoje, antes que esta etapa se feche.'
      : v <= 15
        ? 'Ainda há tempo, mas a defesa precisa começar agora.'
        : 'Dá para preparar a defesa com calma. Só não deixe para a última semana.';
    range.setAttribute('aria-valuetext', textoDias(v));
    escreve('prazo', textoDias(v));
  }
  range.addEventListener('input', atualizaDias);

  chips.forEach(function (chip) {
    chip.setAttribute('aria-pressed', 'false');
    chip.addEventListener('click', function () {
      var valor = chip.getAttribute('data-prazo-chip');
      var ligado = chip.getAttribute('aria-pressed') !== 'true';
      chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      if (!ligado) { atualizaDias(); return; }
      chip.setAttribute('aria-pressed', 'true');
      chipAtivo = valor;
      var venceu = valor === 'O prazo já venceu';
      diasBox.classList.toggle('is-urgente', venceu);
      diasNum.textContent = venceu ? 'Venceu' : '?';
      diasRot.textContent = '';
      diasStatus.textContent = venceu
        ? 'Prazo vencido não encerra o caso. Ainda pode haver etapas seguintes, e vale analisar.'
        : 'Sem problema. Pela foto da notificação, o Felipe confirma a data limite.';
      escreve('prazo', valor);
    });
  });

  quiz.querySelector('[data-confirmar-dias]').addEventListener('click', function () {
    estado.prazo = chipAtivo || textoDias(Number(range.value));
    escreve('prazo', estado.prazo);
    avancar(5);
  });

  /* ---------- Nome e cidade ---------- */
  inNome.addEventListener('input', function () {
    escreve('nome', inNome.value.trim());
    if (inNome.value.trim().length >= 2) { erro.hidden = true; inNome.removeAttribute('aria-invalid'); }
  });
  inCidade.addEventListener('input', function () { escreve('cidade', inCidade.value.trim()); });

  function montaMensagem() {
    var linhas = [
      'Olá, Felipe. Preenchi a ficha do caso no site.',
      '',
      '*Ficha nº ' + fichaNum.textContent + '*',
      'Nome: ' + estado.nome,
      'Ocorrência: ' + estado.situacao,
      'Notificação: ' + estado.notificacao,
      'Prazo: ' + estado.prazo
    ];
    if (estado.cidade) linhas.push('Cidade: ' + estado.cidade);
    linhas.push('', 'Gostaria de uma análise do meu caso.');
    return linhas.join('\n');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var nome = inNome.value.trim();
    if (nome.length < 2) {
      erro.hidden = false;
      inNome.setAttribute('aria-invalid', 'true');
      inNome.setAttribute('aria-describedby', 'erro-nome');
      erro.id = 'erro-nome';
      inNome.focus();
      return;
    }
    estado.nome = nome;
    estado.cidade = inCidade.value.trim();
    escreve('nome', estado.nome);
    escreve('cidade', estado.cidade);

    mensagem = linkWA(montaMensagem());
    waFinal.href = mensagem;
    window.open(mensagem, '_blank', 'noopener');

    ficha.classList.add('is-carimbada');
    aguarda.textContent = 'Ficha enviada para análise';
    avancar(6);
  });

  /* ---------- Voltar e refazer ---------- */
  voltar.addEventListener('click', function () {
    if (!historico.length) return;
    irPara(historico.pop());
  });

  function reinicia(semFoco) {
    estado = { situacao: '', notificacao: '', prazo: '', nome: '', cidade: '' };
    historico = [];
    chipAtivo = null;
    grupos.forEach(function (g) { g._limpa(); });
    ['situacao', 'notificacao', 'prazo', 'nome', 'cidade'].forEach(function (c) { escreve(c, ''); });
    range.value = 15;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    diasBox.hidden = false; quandoBox.hidden = true;
    legendaPrazo.textContent = 'Quantos dias faltam para o prazo?';
    inNome.value = ''; inCidade.value = '';
    erro.hidden = true; inNome.removeAttribute('aria-invalid');
    ficha.classList.remove('is-carimbada');
    aguarda.textContent = 'Aguardando as respostas';
    novaFicha();
    atualizaDias();
    escreve('prazo', '');
    irPara(1, semFoco);
  }

  quiz.querySelector('[data-refazer]').addEventListener('click', function () { reinicia(false); });

  reinicia(true);
})();
