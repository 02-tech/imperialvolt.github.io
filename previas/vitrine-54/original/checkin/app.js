/**
 * Check-in por aproximação — Imperial Volt
 * Demonstração estática da Pousada Serra Alta (Itaipava).
 *
 * Não há servidor. O "tempo real" é o armazenamento local deste navegador:
 * duas janelas do mesmo arquivo se enxergam pelo evento `storage`.
 * Nomes, documentos, telefones e senhas são fictícios.
 */

(function () {
  "use strict";

  var CHAVE = "imperialvolt.checkin.serra-alta.v1";
  /* Manter alinhado à animação `.leitura span` em style.css. */
  var LEITURA_MS = 1400;

  var ROTULO = {
    aguardando: "Aguardando",
    checkin: "Check-in feito",
    checkout: "Check-out"
  };

  var estado = null;
  var ui = {
    rota: "hospede",
    hospedeId: "",
    fase: "aproximar",
    filtro: "todos",
    confirmarSaidaId: "",
    restaurarPendente: false
  };

  var leituraTimer = 0;
  var assinaturaCtl = null;

  function hojeISO() {
    var d = new Date();
    return dataISO(d);
  }

  function dataISO(d) {
    var mes = String(d.getMonth() + 1).padStart(2, "0");
    var dia = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + mes + "-" + dia;
  }

  function somarDias(iso, dias) {
    var partes = iso.split("-").map(Number);
    var dt = new Date(partes[0], partes[1] - 1, partes[2] + dias);
    return dataISO(dt);
  }

  function formatarData(iso) {
    var p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }

  function formatarDataLonga(iso) {
    var p = iso.split("-").map(Number);
    return new Intl.DateTimeFormat("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long"
    }).format(new Date(p[0], p[1] - 1, p[2]));
  }

  function formatarHora(ms) {
    var d = new Date(ms);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(d);
  }

  function esc(valor) {
    return String(valor == null ? "" : valor)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /* Alguns navegadores ignoram preventScroll. A posição é restaurada no quadro seguinte. */
  function focarSemRolar(el) {
    if (!el) return;
    var y = window.scrollY;
    var natural = /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
    if (!natural && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    window.scrollTo(0, y);
    window.requestAnimationFrame(function () { window.scrollTo(0, y); });
  }

  function anunciar(texto) {
    var el = document.getElementById("ao-vivo");
    if (!el) return;
    el.textContent = "";
    window.setTimeout(function () {
      el.textContent = texto;
    }, 30);
  }

  function reservaPorId(id) {
    for (var i = 0; i < estado.reservas.length; i += 1) {
      if (estado.reservas[i].id === id) return estado.reservas[i];
    }
    return null;
  }

  function reservaAtiva() {
    return reservaPorId(ui.hospedeId) || estado.reservas[0];
  }

  function valido(dado) {
    if (!dado || dado.versao !== 1 || dado.dia !== hojeISO()) return false;
    if (!Array.isArray(dado.reservas) || !Array.isArray(dado.eventos)) return false;
    return dado.reservas.every(function (r) {
      return r && typeof r.id === "string" && typeof r.hospede === "string" &&
        (r.status === "aguardando" || r.status === "checkin" || r.status === "checkout");
    });
  }

  /**
   * O dia operacional entra no registro. No dia seguinte a semente recomeça,
   * para a lista continuar sendo "as chegadas de hoje".
   */
  function criarSemente(dia) {
    var agora = Date.now();
    var reservas = [
      reservaBase({
        id: "RSV-1842",
        hospede: "Helena Duarte",
        email: "helena.duarte@exemplo.com",
        contato: "(24) 90000-0001",
        horaPrevista: "14:00",
        quarto: "12",
        acomodacao: "Suíte Laranjeira",
        ocupantes: "2 adultos",
        preferencia: "Travesseiro extra e quarto silencioso.",
        wifiSenha: "Laranja-12-serra",
        noites: 3
      }, dia),
      reservaBase({
        id: "RSV-1847",
        hospede: "Caio Mendonça",
        email: "caio.mendonca@exemplo.com",
        contato: "(24) 90000-0002",
        horaPrevista: "15:30",
        quarto: "03",
        acomodacao: "Chalé Ipê",
        ocupantes: "2 adultos e 1 criança",
        preferencia: "Berço no chalé, se houver.",
        wifiSenha: "Ipe-03-serra",
        noites: 2
      }, dia),
      reservaBase({
        id: "RSV-1855",
        hospede: "Marina Solano",
        email: "marina.solano@exemplo.com",
        contato: "(24) 90000-0003",
        horaPrevista: "18:10",
        quarto: "01",
        acomodacao: "Chalé Quaresmeira",
        ocupantes: "1 adulto",
        preferencia: "Chegada após as 18h.",
        wifiSenha: "Quaresma-01-serra",
        noites: 4
      }, dia),
      reservaBase({
        id: "RSV-1830",
        hospede: "Lívia Pacheco",
        email: "livia.pacheco@exemplo.com",
        contato: "(24) 90000-0004",
        horaPrevista: "11:20",
        quarto: "07",
        acomodacao: "Quarto Jatobá",
        ocupantes: "2 adultos",
        preferencia: "Andar térreo.",
        wifiSenha: "Jatoba-07-serra",
        noites: 2
      }, dia),
      reservaBase({
        id: "RSV-1819",
        hospede: "Bruno Velasques",
        email: "bruno.velasques@exemplo.com",
        contato: "(24) 90000-0005",
        horaPrevista: "12:40",
        quarto: "02",
        acomodacao: "Quarto Araucária",
        ocupantes: "1 adulto",
        preferencia: "Sem preferência anotada.",
        wifiSenha: "Araucaria-02-serra",
        noites: 1
      }, dia),
      reservaBase({
        id: "RSV-1804",
        hospede: "Otávio Neri",
        email: "otavio.neri@exemplo.com",
        contato: "(24) 90000-0006",
        horaPrevista: "09:00",
        quarto: "04",
        acomodacao: "Suíte Bromélia",
        ocupantes: "2 adultos",
        preferencia: "Day use, saída no fim da tarde.",
        wifiSenha: "Bromelia-04-serra",
        noites: 0
      }, dia)
    ];

    marcarFeito(reservas[3], agora - 3 * 60 * 60 * 1000);
    marcarFeito(reservas[4], agora - 50 * 60 * 1000);
    marcarFeito(reservas[5], agora - 5 * 60 * 60 * 1000);
    reservas[5].status = "checkout";
    reservas[5].checkoutEm = new Date(agora - 70 * 60 * 1000).toISOString();

    var eventos = [
      evento(null, "abertura", "Recepção abriu o dia na Pousada Serra Alta.", agora - 8 * 60 * 60 * 1000)
    ];
    eventos = eventos.concat(eventosDeCheckin(reservas[3], reservas[3].checkinEm));
    eventos = eventos.concat(eventosDeCheckin(reservas[4], reservas[4].checkinEm));
    eventos = eventos.concat(eventosDeCheckin(reservas[5], reservas[5].checkinEm));
    eventos.push(evento(
      reservas[5],
      "checkout",
      "Otávio Neri fez o check-out da Suíte Bromélia.",
      Date.parse(reservas[5].checkoutEm)
    ));
    eventos.push(evento(
      reservas[5],
      "integracao",
      "Sistema da pousada atualizado: quarto 04 liberado para arrumação.",
      Date.parse(reservas[5].checkoutEm) + 1
    ));

    return {
      versao: 1,
      dia: dia,
      atualizadoEm: new Date(agora).toISOString(),
      reservas: reservas,
      eventos: eventos
    };
  }

  function reservaBase(parcial, dia) {
    return {
      id: parcial.id,
      hospede: parcial.hospede,
      documento: "mascarado · fictício",
      email: parcial.email,
      contato: parcial.contato,
      chegada: dia,
      saida: somarDias(dia, parcial.noites),
      horaPrevista: parcial.horaPrevista,
      quarto: parcial.quarto,
      acomodacao: parcial.acomodacao,
      ocupantes: parcial.ocupantes,
      preferencia: parcial.preferencia,
      status: "aguardando",
      wifiRede: "SerraAlta-Hospedes",
      wifiSenha: parcial.wifiSenha,
      termosEm: null,
      checkinEm: null,
      checkoutEm: null,
      assinatura: null
    };
  }

  function marcarFeito(reserva, ms) {
    reserva.status = "checkin";
    reserva.termosEm = new Date(ms).toISOString();
    reserva.checkinEm = reserva.termosEm;
  }

  function evento(reserva, tipo, texto, ms) {
    return {
      id: String(ms) + "-" + tipo + "-" + (reserva ? reserva.id : "geral"),
      ts: ms,
      tipo: tipo,
      reservaId: reserva ? reserva.id : null,
      texto: texto
    };
  }

  function eventosDeCheckin(reserva, iso) {
    var ms = Date.parse(iso);
    return [
      evento(reserva, "checkin", reserva.hospede + " concluiu o check-in. " + reserva.acomodacao + ", quarto " + reserva.quarto + ".", ms),
      evento(reserva, "aviso", "Aviso automático de boas-vindas enviado ao celular de " + reserva.hospede + ".", ms + 1),
      evento(reserva, "integracao", "Sistema da pousada atualizado: quarto " + reserva.quarto + " ocupado.", ms + 2)
    ];
  }

  function adicionarEvento(reserva, tipo, texto, ms) {
    estado.eventos.push(evento(reserva, tipo, texto, ms));
    if (estado.eventos.length > 80) {
      estado.eventos.splice(0, estado.eventos.length - 80);
    }
  }

  function carregar() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      if (bruto) {
        var dado = JSON.parse(bruto);
        if (valido(dado)) return dado;
      }
    } catch (erro) {
      /* Registro ilegível ou armazenamento bloqueado: a semente segue na memória. */
    }
    var semente = criarSemente(hojeISO());
    try {
      localStorage.setItem(CHAVE, JSON.stringify(semente));
    } catch (erro) {
      /* Modo privado: a aba funciona, mas não guarda ao fechar. */
    }
    return semente;
  }

  function salvar() {
    estado.atualizadoEm = new Date().toISOString();
    try {
      localStorage.setItem(CHAVE, JSON.stringify(estado));
    } catch (erro) {
      /* Cota cheia ou armazenamento bloqueado: o estado continua nesta aba. */
    }
  }

  function rotaDe(hash) {
    if (hash === "#painel" || hash === "#como-funciona") return hash.slice(1);
    return "hospede";
  }

  function aplicarRota(rolar) {
    ui.rota = rotaDe(location.hash);
    if (!location.hash) history.replaceState(null, "", "#hospede");
    document.documentElement.dataset.rota = ui.rota;
    var titulos = {
      hospede: "Hóspede · Check-in por aproximação",
      painel: "Painel · Check-in por aproximação",
      "como-funciona": "Como funciona · Check-in por aproximação"
    };
    document.title = titulos[ui.rota];
    var links = document.querySelectorAll(".nav a");
    for (var i = 0; i < links.length; i += 1) {
      if (links[i].getAttribute("href") === "#" + ui.rota) {
        links[i].setAttribute("aria-current", "page");
      } else {
        links[i].removeAttribute("aria-current");
      }
    }
    /* A ficha fica no DOM ao ir ao painel. Repintar aqui apagaria a assinatura. */
    if (ui.rota === "hospede" && !(ui.fase === "ficha" && document.getElementById("ficha"))) {
      pintarHospede();
    }
    if (ui.rota === "painel") pintarPainel();
    /* O foco no título rolava a página por baixo do menu fixo. O link da navegação permanece focado. */
    if (rolar) {
      window.scrollTo(0, 0);
      window.requestAnimationFrame(function () { window.scrollTo(0, 0); });
    }
  }

  function preencherSelecao() {
    var sel = document.getElementById("selecao-hospede");
    sel.innerHTML = estado.reservas.map(function (r) {
      return "<option value=\"" + esc(r.id) + "\">" + esc(r.hospede) + "</option>";
    }).join("");
    if (!reservaPorId(ui.hospedeId)) ui.hospedeId = estado.reservas[0].id;
    sel.value = ui.hospedeId;
  }

  function soltarAssinatura() {
    if (assinaturaCtl) {
      assinaturaCtl.destruir();
      assinaturaCtl = null;
    }
  }

  function passos(fase) {
    var indice = fase === "ficha" ? 2 : (fase === "concluido" || fase === "encerrada" ? 3 : 1);
    var nomes = ["Aproximar", "Ficha", "Concluído"];
    return "<ol class=\"passos\">" + nomes.map(function (nome, i) {
      var n = i + 1;
      var classe = n < indice ? "feito" : (n === indice ? "ativo" : "");
      return "<li class=\"" + classe + "\"" + (n === indice ? " aria-current=\"step\"" : "") + ">" + nome + "</li>";
    }).join("") + "</ol>";
  }

  function iconeNfc() {
    return "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\" focusable=\"false\">" +
      "<path d=\"M10 21c2-2 4.6-2 6.6 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path>" +
      "<path d=\"M7.4 17.6c3.2-3.4 7.8-3.4 11 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path>" +
      "<path d=\"M4.8 14.2c4.6-5 11.6-5 16.2 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path>" +
      "<circle cx=\"10\" cy=\"23.2\" r=\"1.2\" fill=\"currentColor\"></circle></svg>";
  }

  function pintarHospede() {
    soltarAssinatura();
    var palco = document.getElementById("palco-hospede");
    var reserva = reservaAtiva();
    palco.setAttribute("aria-busy", ui.fase === "lendo" ? "true" : "false");
    if (ui.fase === "aproximar" || ui.fase === "lendo") {
      palco.innerHTML = htmlAproximar(reserva);
      return;
    }
    if (ui.fase === "ficha") {
      palco.innerHTML = htmlFicha(reserva);
      var quadro = document.getElementById("quadro");
      assinaturaCtl = prepararAssinatura(quadro);
      return;
    }
    if (ui.fase === "concluido") {
      palco.innerHTML = htmlConcluido(reserva);
      return;
    }
    palco.innerHTML = htmlEncerrada(reserva);
  }

  function htmlAproximar(reserva) {
    var lendo = ui.fase === "lendo";
    return "<div class=\"entrada aproximar\">" +
      passos(ui.fase) +
      "<div class=\"nfc" + (lendo ? " lendo" : "") + "\" aria-hidden=\"true\">" +
        "<span class=\"onda\"></span><span class=\"onda\"></span><span class=\"onda\"></span>" +
        "<div class=\"nfc-nucleo\">" + iconeNfc() + "</div>" +
      "</div>" +
      "<p class=\"nfc-legenda\">" + (lendo
        ? "Lendo a tag da recepção…"
        : "A tag abre a reserva " + esc(reserva.id) + " de " + esc(reserva.hospede) + ".") + "</p>" +
      (lendo ? "<div class=\"leitura\" aria-hidden=\"true\"><span></span></div>" : "") +
      "<button type=\"button\" class=\"botao botao-primario\" data-acao=\"aproximar\"" +
        (lendo ? " aria-disabled=\"true\"" : "") + ">" +
        (lendo ? "Lendo a tag…" : "Simular aproximação") +
      "</button></div>";
  }

  function htmlFicha(reserva) {
    return "<form id=\"ficha\" class=\"entrada ficha\" novalidate>" +
      passos("ficha") +
      "<h3 tabindex=\"-1\">Ficha de " + esc(reserva.hospede) + "</h3>" +
      "<p class=\"meta\">Reserva <span class=\"codigo\">" + esc(reserva.id) + "</span>. Os dados vieram da reserva, já preenchidos.</p>" +
      "<dl class=\"ficha-dados\">" +
        dado("Documento", reserva.documento) +
        dado("Contato", reserva.contato) +
        dado("E-mail", reserva.email) +
        dado("Ocupantes", reserva.ocupantes) +
        dado("Chegada", formatarData(reserva.chegada) + " · " + reserva.horaPrevista) +
        dado("Saída", formatarData(reserva.saida)) +
      "</dl>" +
      "<div class=\"campo\">" +
        "<label for=\"preferencia\">Pedidos para a estadia</label>" +
        "<textarea id=\"preferencia\" name=\"preferencia\" maxlength=\"240\" autocomplete=\"off\">" + esc(reserva.preferencia) + "</textarea>" +
      "</div>" +
      "<fieldset class=\"grupo\">" +
        "<legend>Termos da hospedagem</legend>" +
        "<div class=\"termos\" tabindex=\"0\">" +
          "<p>A pousada guarda o horário do aceite e a assinatura desta tela pelo tempo da estadia, só para a recepção conferir a chegada.</p>" +
          "<p>O quarto informado na reserva pode ser ajustado na recepção se a arrumação ainda não tiver terminado. A senha do Wi-Fi mostrada ao final é fictícia e não abre rede alguma.</p>" +
          "<p>Esta página é uma demonstração. Nenhum dado sai deste navegador.</p>" +
        "</div>" +
        "<label class=\"aceite\" for=\"termos\">" +
          "<input id=\"termos\" name=\"termos\" type=\"checkbox\" required>" +
          "<span>Li e aceito os termos da Pousada Serra Alta.</span>" +
        "</label>" +
      "</fieldset>" +
      "<fieldset class=\"grupo\">" +
        "<legend>Assinatura</legend>" +
        "<p id=\"ajuda-assinatura\" class=\"nota\">Desenhe com o dedo ou o mouse. Se não puder desenhar, digite o nome no campo abaixo.</p>" +
        "<div class=\"assinatura-caixa\">" +
          "<canvas id=\"quadro\" class=\"assinatura-area\" tabindex=\"-1\" aria-describedby=\"ajuda-assinatura\" aria-label=\"Quadro para assinar com o dedo\"></canvas>" +
        "</div>" +
        "<div class=\"linha-assinatura\">" +
          "<button type=\"button\" class=\"botao\" data-acao=\"limpar-assinatura\">Limpar assinatura</button>" +
        "</div>" +
        "<div class=\"campo\">" +
          "<label for=\"assinatura-texto\">Nome como assinatura, se não puder desenhar</label>" +
          "<input id=\"assinatura-texto\" name=\"assinaturaTexto\" type=\"text\" autocomplete=\"name\" maxlength=\"80\" placeholder=\"Nome completo\">" +
        "</div>" +
      "</fieldset>" +
      "<p class=\"erro\" role=\"alert\"></p>" +
      "<button type=\"submit\" class=\"botao botao-primario\">Concluir check-in</button>" +
    "</form>";
  }

  function dado(rotulo, valor) {
    return "<div><dt>" + esc(rotulo) + "</dt><dd>" + esc(valor) + "</dd></div>";
  }

  function htmlConcluido(reserva) {
    var nome = reserva.hospede.split(" ")[0];
    var assinatura = assinaturaConfiavel(reserva.assinatura)
      ? "<img class=\"assinatura-mini\" alt=\"Assinatura registrada de " + esc(reserva.hospede) + "\" src=\"" + reserva.assinatura + "\">"
      : "";
    return "<div class=\"entrada voucher\">" +
      passos("concluido") +
      "<p class=\"olho\">Check-in concluído</p>" +
      "<p class=\"quarto-num\">" + esc(reserva.quarto) + "</p>" +
      "<h3 class=\"quarto-nome\" tabindex=\"-1\">" + esc(reserva.acomodacao) + "</h3>" +
      "<p>Olá, " + esc(nome) + ". A recepção já vê esta chegada. A senha abaixo é fictícia e só existe nesta demonstração.</p>" +
      "<div class=\"credenciais\">" +
        "<div class=\"campo\"><label for=\"rede\">Rede</label>" +
          "<input id=\"rede\" readonly value=\"" + esc(reserva.wifiRede) + "\"></div>" +
        "<div class=\"campo\"><label for=\"senha\">Senha do Wi-Fi</label>" +
          "<div class=\"copiavel\">" +
            "<input id=\"senha\" readonly value=\"" + esc(reserva.wifiSenha) + "\">" +
            "<button type=\"button\" class=\"botao\" data-acao=\"copiar\" data-alvo=\"senha\">Copiar</button>" +
          "</div></div>" +
      "</div>" +
      assinatura +
      "<div class=\"acoes-fim\">" +
        "<a class=\"botao\" href=\"#painel\">Abrir o painel</a>" +
        "<button type=\"button\" class=\"botao\" data-acao=\"aproximar\">Ler a tag de novo</button>" +
      "</div></div>";
  }

  function htmlEncerrada(reserva) {
    return "<div class=\"entrada encerrada\">" +
      passos("encerrada") +
      "<h3 tabindex=\"-1\">Estadia encerrada</h3>" +
      "<p>" + esc(reserva.hospede) + " já fez o check-out do quarto " + esc(reserva.quarto) +
        " (" + esc(reserva.acomodacao) + "). A tag não reabre esta reserva.</p>" +
      "<a class=\"botao\" href=\"#painel\">Ver no painel</a></div>";
  }

  function assinaturaConfiavel(src) {
    return typeof src === "string" && /^data:image\/png;base64,[a-z0-9+/=]+$/i.test(src);
  }

  /**
   * O quadro usa a resolução do dispositivo para o traço não ficar serrilhado.
   * Um toque curto já conta como assinatura. O campo de texto cobre quem não desenha.
   */
  function prepararAssinatura(canvas) {
    var ctx = canvas.getContext("2d");
    var temTraco = false;
    var desenhando = false;
    var ultimo = null;
    var observador = null;

    function ponto(ev) {
      var ret = canvas.getBoundingClientRect();
      return { x: ev.clientX - ret.left, y: ev.clientY - ret.top };
    }

    function definirTamanho() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var largura = canvas.clientWidth;
      var altura = canvas.clientHeight;
      if (largura < 2 || altura < 2) return;
      var pxW = Math.round(largura * dpr);
      var pxH = Math.round(altura * dpr);
      if (canvas.width === pxW && canvas.height === pxH) return;
      var copia = temTraco ? canvas.toDataURL("image/png") : "";
      canvas.width = pxW;
      canvas.height = pxH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineWidth = 2.25;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#f6f1e7";
      ctx.fillStyle = "#f6f1e7";
      if (copia && assinaturaConfiavel(copia)) {
        var img = new Image();
        img.onload = function () {
          ctx.drawImage(img, 0, 0, largura, altura);
        };
        img.src = copia;
      }
    }

    definirTamanho();
    window.requestAnimationFrame(definirTamanho);
    if (typeof ResizeObserver === "function") {
      observador = new ResizeObserver(definirTamanho);
      observador.observe(canvas);
    }

    canvas.addEventListener("pointerdown", function (ev) {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      /* Captura evita que o traço pare se o dedo sair do quadro. Evento sem ponteiro real não captura. */
      try { canvas.setPointerCapture(ev.pointerId); } catch (erro) { /* segue o traço mesmo assim */ }
      desenhando = true;
      ultimo = ponto(ev);
      ctx.beginPath();
      ctx.arc(ultimo.x, ultimo.y, 0.9, 0, Math.PI * 2);
      ctx.fill();
      temTraco = true;
    });

    canvas.addEventListener("pointermove", function (ev) {
      if (!desenhando || !ultimo) return;
      var p = ponto(ev);
      ctx.beginPath();
      ctx.moveTo(ultimo.x, ultimo.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ultimo = p;
      temTraco = true;
    });

    function soltar(ev) {
      desenhando = false;
      try {
        if (canvas.hasPointerCapture(ev.pointerId)) canvas.releasePointerCapture(ev.pointerId);
      } catch (erro) { /* ponteiro já encerrado */ }
      ultimo = null;
    }

    canvas.addEventListener("pointerup", soltar);
    canvas.addEventListener("pointercancel", soltar);

    return {
      temTraco: function () { return temTraco; },
      dados: function () { return temTraco ? canvas.toDataURL("image/png") : ""; },
      limpar: function () {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
        temTraco = false;
        desenhando = false;
        ultimo = null;
      },
      destruir: function () {
        if (observador) observador.disconnect();
      }
    };
  }

  function desenharTexto(texto) {
    var c = document.createElement("canvas");
    c.width = 640;
    c.height = 200;
    var ctx = c.getContext("2d");
    ctx.fillStyle = "#f6f1e7";
    ctx.font = "64px system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(texto.slice(0, 42), 24, 100);
    return c.toDataURL("image/png");
  }

  function simularAproximacao() {
    if (ui.fase === "lendo") return;
    var id = ui.hospedeId;
    ui.fase = "lendo";
    pintarHospede();
    anunciar("Lendo a tag da recepção.");
    var botao = document.querySelector("[data-acao='aproximar']");
    if (botao) botao.focus();
    window.clearTimeout(leituraTimer);
    var reduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    leituraTimer = window.setTimeout(function () {
      if (ui.hospedeId !== id || ui.fase !== "lendo") return;
      var reserva = reservaAtiva();
      if (reserva.status === "aguardando") ui.fase = "ficha";
      else if (reserva.status === "checkin") ui.fase = "concluido";
      else ui.fase = "encerrada";
      pintarHospede();
      focarSemRolar(document.querySelector("#palco-hospede h3"));
      if (ui.fase === "ficha") anunciar("Ficha de " + reserva.hospede + " aberta.");
      else if (ui.fase === "concluido") anunciar("Check-in já concluído. Quarto " + reserva.quarto + ".");
      else anunciar("Estadia de " + reserva.hospede + " já encerrada.");
    }, reduzido ? 350 : LEITURA_MS);
  }

  function concluirCheckin(form) {
    var reserva = reservaAtiva();
    if (reserva.status !== "aguardando") {
      ui.fase = reserva.status === "checkin" ? "concluido" : "encerrada";
      pintarHospede();
      return;
    }
    var termos = form.querySelector("#termos").checked;
    var texto = form.querySelector("#assinatura-texto").value.trim();
    var desenhou = assinaturaCtl && assinaturaCtl.temTraco();
    var erro = form.querySelector(".erro");
    if (!termos || (!desenhou && texto.length < 3)) {
      var mensagem = !termos
        ? "Aceite os termos para concluir o check-in."
        : "Assine no quadro ou digite o nome com pelo menos 3 letras.";
      erro.textContent = "";
      window.setTimeout(function () { erro.textContent = mensagem; }, 30);
      (termos ? form.querySelector("#assinatura-texto") : form.querySelector("#termos")).focus();
      return;
    }
    var imagem = desenhou ? assinaturaCtl.dados() : desenharTexto(texto);
    var agora = Date.now();
    reserva.status = "checkin";
    reserva.termosEm = new Date(agora).toISOString();
    reserva.checkinEm = reserva.termosEm;
    reserva.preferencia = form.querySelector("#preferencia").value.trim().slice(0, 240);
    reserva.assinatura = assinaturaConfiavel(imagem) ? imagem : null;
    reserva.checkoutEm = null;
    adicionarEvento(reserva, "checkin", reserva.hospede + " concluiu o check-in. " + reserva.acomodacao + ", quarto " + reserva.quarto + ".", agora);
    adicionarEvento(reserva, "aviso", "Aviso automático de boas-vindas enviado ao celular de " + reserva.hospede + ".", agora + 1);
    adicionarEvento(reserva, "integracao", "Sistema da pousada atualizado: quarto " + reserva.quarto + " ocupado por " + reserva.hospede + ".", agora + 2);
    salvar();
    ui.fase = "concluido";
    anunciar("Check-in concluído. Quarto " + reserva.quarto + ". A senha do Wi-Fi está na tela.");
    pintarHospede();
    focarSemRolar(document.querySelector("#palco-hospede h3"));
  }

  function contar() {
    var totais = { aguardando: 0, checkin: 0, checkout: 0 };
    estado.reservas.forEach(function (r) {
      totais[r.status] += 1;
    });
    return totais;
  }

  function pintarPainel() {
    var totais = contar();
    document.getElementById("subtitulo-dia").textContent =
      formatarDataLonga(estado.dia) + " · Pousada Serra Alta, Itaipava. Outra janela deste navegador acompanha na hora.";
    document.getElementById("kpis").innerHTML = [
      kpi("aguardando", totais.aguardando, "Aguardando"),
      kpi("checkin", totais.checkin, "Check-in feito"),
      kpi("checkout", totais.checkout, "Check-out")
    ].join("");

    var filtros = document.querySelectorAll("[data-filtro]");
    for (var i = 0; i < filtros.length; i += 1) {
      filtros[i].setAttribute("aria-pressed", filtros[i].dataset.filtro === ui.filtro ? "true" : "false");
    }

    var restaurar = document.getElementById("botao-restaurar");
    var cancelar = document.getElementById("cancelar-restaurar");
    restaurar.textContent = ui.restaurarPendente ? "Confirmar restauração" : "Restaurar demonstração";
    restaurar.classList.toggle("botao-perigo", ui.restaurarPendente);
    if (ui.restaurarPendente) restaurar.setAttribute("aria-describedby", "atualizado");
    else restaurar.removeAttribute("aria-describedby");
    cancelar.hidden = !ui.restaurarPendente;

    var lista = estado.reservas.filter(function (r) {
      return ui.filtro === "todos" || r.status === ui.filtro;
    }).slice().sort(function (a, b) {
      return a.horaPrevista.localeCompare(b.horaPrevista, "pt-BR");
    });

    var cabeca = lista.length
      ? "<div class=\"tabela-head\" aria-hidden=\"true\"><span>Hóspede</span><span>Quarto</span><span>Status</span><span>Ação</span></div>"
      : "";
    var corpo = lista.length
      ? "<ul class=\"lista\">" + lista.map(htmlChegada).join("") + "</ul>"
      : "<p class=\"vazio\" role=\"status\">Nenhuma chegada com esse status.</p>";
    document.getElementById("lista-chegadas").innerHTML = cabeca + corpo;

    var linha = estado.eventos.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 12);
    document.getElementById("linha-tempo").innerHTML = linha.map(function (item) {
      return "<li class=\"evento\"><p class=\"evento-hora\">" + esc(formatarHora(item.ts)) + "</p><p>" + esc(item.texto) + "</p></li>";
    }).join("");

    var quando = estado.atualizadoEm ? formatarHora(Date.parse(estado.atualizadoEm)) : formatarHora(Date.now());
    document.getElementById("atualizado").textContent = ui.restaurarPendente
      ? "A restauração apaga os check-ins feitos nesta demonstração e volta à semente do dia. Confirme ao lado."
      : "Atualizado às " + quando + ".";
  }

  function kpi(filtro, numero, rotulo) {
    return "<button type=\"button\" class=\"kpi\" data-filtro=\"" + filtro + "\" aria-pressed=\"" +
      (ui.filtro === filtro ? "true" : "false") + "\">" +
      "<span class=\"kpi-num\">" + numero + "</span>" +
      "<span class=\"kpi-rotulo\">" + rotulo + "</span></button>";
  }

  function htmlChegada(reserva) {
    var acao = "";
    if (reserva.status === "checkin") {
      var confirmando = ui.confirmarSaidaId === reserva.id;
      acao = "<button type=\"button\" class=\"botao" + (confirmando ? " botao-perigo" : "") +
        "\" data-acao=\"saida\" data-id=\"" + esc(reserva.id) + "\">" +
        (confirmando ? "Confirmar saída" : "Registrar saída") + "</button>";
    } else if (reserva.status === "aguardando") {
      acao = "<button type=\"button\" class=\"botao\" data-acao=\"abrir-hospede\" data-id=\"" + esc(reserva.id) + "\">Abrir no celular</button>";
    } else {
      acao = "<span class=\"meta\">Quarto liberado</span>";
    }
    return "<li class=\"chegada\">" +
      "<div><span class=\"rotulo-campo\">Hóspede</span><h3>" + esc(reserva.hospede) + "</h3>" +
        "<p class=\"meta\"><span class=\"codigo\">" + esc(reserva.id) + "</span> · " + esc(reserva.horaPrevista) +
        " · " + esc(reserva.acomodacao) + "</p></div>" +
      "<p><span class=\"rotulo-campo\">Quarto</span><span class=\"destaque\">" + esc(reserva.quarto) + "</span></p>" +
      "<p><span class=\"rotulo-campo\">Status</span><span class=\"selo selo-" + reserva.status + "\">" + ROTULO[reserva.status] + "</span></p>" +
      "<div class=\"acoes-linha\">" + acao + "</div>" +
    "</li>";
  }

  function idSeguro(id) {
    return /^RSV-\d{4}$/.test(id);
  }

  function registrarSaida(id) {
    if (!idSeguro(id)) return;
    if (ui.confirmarSaidaId !== id) {
      ui.confirmarSaidaId = id;
      pintarPainel();
      var botao = document.querySelector("[data-acao='saida'][data-id='" + id + "']");
      if (botao) botao.focus();
      return;
    }
    var reserva = reservaPorId(id);
    if (!reserva || reserva.status !== "checkin") return;
    var agora = Date.now();
    reserva.status = "checkout";
    reserva.checkoutEm = new Date(agora).toISOString();
    adicionarEvento(reserva, "checkout", reserva.hospede + " fez o check-out do quarto " + reserva.quarto + ".", agora);
    adicionarEvento(reserva, "integracao", "Sistema da pousada atualizado: quarto " + reserva.quarto + " liberado para arrumação.", agora + 1);
    ui.confirmarSaidaId = "";
    salvar();
    anunciar("Check-out de " + reserva.hospede + " registrado.");
    pintarPainel();
    focarSemRolar(document.getElementById("lista-chegadas"));
  }

  /**
   * CSV com BOM e ponto e vírgula para abrir direto em planilha em português.
   * Célula que começa com =, +, - ou @ ganha apóstrofo, para não virar fórmula.
   * Senha e documento ficam de fora de propósito.
   */
  function exportarCsv() {
    var cabeca = ["reserva", "hospede", "acomodacao", "quarto", "chegada", "saida", "hora_prevista", "status", "checkin", "checkout"];
    var linhas = [cabeca];
    estado.reservas.forEach(function (r) {
      linhas.push([
        r.id,
        r.hospede,
        r.acomodacao,
        r.quarto,
        formatarData(r.chegada),
        formatarData(r.saida),
        r.horaPrevista,
        ROTULO[r.status],
        r.checkinEm ? formatarHora(Date.parse(r.checkinEm)) : "",
        r.checkoutEm ? formatarHora(Date.parse(r.checkoutEm)) : ""
      ]);
    });
    var csv = "\uFEFF" + linhas.map(function (cols) {
      return cols.map(celulaCsv).join(";");
    }).join("\r\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "serra-alta-chegadas-" + estado.dia + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    adicionarEvento(null, "exportacao", "Planilha do dia exportada pela recepção.", Date.now());
    salvar();
    anunciar("Planilha das chegadas exportada.");
    if (ui.rota === "painel") pintarPainel();
  }

  function celulaCsv(valor) {
    var texto = String(valor == null ? "" : valor);
    if (/^[=+\-@\t\r]/.test(texto)) texto = "'" + texto;
    return "\"" + texto.replace(/"/g, "\"\"") + "\"";
  }

  function restaurar() {
    if (!ui.restaurarPendente) {
      ui.restaurarPendente = true;
      pintarPainel();
      document.getElementById("botao-restaurar").focus();
      return;
    }
    estado = criarSemente(hojeISO());
    salvar();
    ui.restaurarPendente = false;
    ui.confirmarSaidaId = "";
    ui.hospedeId = estado.reservas[0].id;
    ui.fase = "aproximar";
    ui.filtro = "todos";
    preencherSelecao();
    anunciar("Demonstração restaurada.");
    pintarPainel();
  }

  function copiar(botao) {
    var campo = document.getElementById(botao.dataset.alvo);
    if (!campo) return;
    var texto = campo.value;
    var pronto = function () {
      botao.textContent = "Copiado";
      anunciar("Senha copiada para a área de transferência.");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(pronto).catch(function () {
        campo.focus();
        campo.select();
        anunciar("Não foi possível copiar sozinho. O texto da senha está selecionado.");
      });
      return;
    }
    campo.focus();
    campo.select();
    anunciar("Selecione a senha e copie manualmente.");
  }

  function abrirNoCelular(id) {
    if (!idSeguro(id) || !reservaPorId(id)) return;
    ui.hospedeId = id;
    ui.fase = "aproximar";
    window.clearTimeout(leituraTimer);
    preencherSelecao();
    location.hash = "#hospede";
  }

  function aoClicar(ev) {
    var filtro = ev.target.closest("[data-filtro]");
    if (filtro) {
      var valor = filtro.dataset.filtro;
      if (valor !== "todos" && valor !== "aguardando" && valor !== "checkin" && valor !== "checkout") return;
      var eraKpi = filtro.classList.contains("kpi");
      ui.filtro = valor;
      ui.confirmarSaidaId = "";
      pintarPainel();
      if (eraKpi) {
        var novoKpi = document.querySelector(".kpi[data-filtro='" + valor + "']");
        if (novoKpi) novoKpi.focus();
      }
      return;
    }
    var alvo = ev.target.closest("[data-acao]");
    if (!alvo || alvo.getAttribute("aria-disabled") === "true") return;
    var acao = alvo.dataset.acao;
    if (acao === "aproximar") simularAproximacao();
    else if (acao === "limpar-assinatura" && assinaturaCtl) assinaturaCtl.limpar();
    else if (acao === "copiar") copiar(alvo);
    else if (acao === "exportar") exportarCsv();
    else if (acao === "restaurar") restaurar();
    else if (acao === "cancelar-restaurar") {
      ui.restaurarPendente = false;
      pintarPainel();
      document.getElementById("botao-restaurar").focus();
    } else if (acao === "saida") registrarSaida(alvo.dataset.id);
    else if (acao === "abrir-hospede") abrirNoCelular(alvo.dataset.id);
  }

  function aoEnviar(ev) {
    if (ev.target.id !== "ficha") return;
    ev.preventDefault();
    concluirCheckin(ev.target);
  }

  function aoMudarHospede(ev) {
    ui.hospedeId = ev.target.value;
    ui.fase = "aproximar";
    window.clearTimeout(leituraTimer);
    pintarHospede();
  }

  /**
   * Outra janela grava o mesmo localStorage. Não redesenha a ficha no meio
   * da assinatura, a menos que a reserva ativa tenha mudado de status.
   */
  function aoStorage(ev) {
    if (ev.key !== CHAVE || !ev.newValue) return;
    var novo;
    try {
      novo = JSON.parse(ev.newValue);
    } catch (erro) {
      return;
    }
    if (!valido(novo)) return;
    var statusAntes = reservaAtiva() ? reservaAtiva().status : "";
    estado = novo;
    if (!reservaPorId(ui.hospedeId)) ui.hospedeId = estado.reservas[0].id;
    preencherSelecao();
    if (ui.rota === "painel") pintarPainel();
    if (ui.rota !== "hospede") return;
    var statusAgora = reservaAtiva().status;
    if (ui.fase === "ficha" && statusAntes === "aguardando" && statusAgora !== "aguardando") {
      ui.fase = statusAgora === "checkin" ? "concluido" : "encerrada";
      anunciar("Esta reserva foi atualizada em outra janela.");
      pintarHospede();
    } else if (ui.fase !== "ficha" && ui.fase !== "lendo") {
      pintarHospede();
    }
  }

  function iniciar() {
    estado = carregar();
    ui.hospedeId = estado.reservas[0].id;
    preencherSelecao();
    document.getElementById("selecao-hospede").addEventListener("change", aoMudarHospede);
    document.body.addEventListener("click", aoClicar);
    document.body.addEventListener("submit", aoEnviar);
    window.addEventListener("hashchange", function () { aplicarRota(true); });
    window.addEventListener("storage", aoStorage);
    aplicarRota();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
