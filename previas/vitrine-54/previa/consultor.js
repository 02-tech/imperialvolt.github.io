/* Consultor Imperial Volt: assistente de descoberta e venda com motor de conversa local em pt-BR (sem serviço externo, custo zero). */
(() => {
  'use strict';
  if (window.__ivConsultor) return; window.__ivConsultor = true;
  const WA = '5524992144995', CHAVE = 'ivc:conversa:v1', VISTO = 'ivc:visto';
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');

  // catálogo (cópia de segurança; o valor oficial vem de /api/pacotes)
  let PAC = {
    'agenda-essencial': { nome: 'Agenda com Pix, plano Essencial', aPartir: 4900, mensal: 290 },
    'agenda-profissional': { nome: 'Agenda com Pix, plano Profissional', aPartir: 9800, mensal: 490 },
    'atendente-essencial': { nome: 'Atendente 24h, plano Essencial', aPartir: 2900, mensal: 490 },
    'atendente-profissional': { nome: 'Atendente 24h, plano Profissional', aPartir: 5900, mensal: 990 },
    'site-assinatura': { nome: 'Site de assinatura, uma página', aPartir: 6900, mensal: 190 },
    'site-institucional': { nome: 'Site de assinatura, institucional', aPartir: 14900, mensal: 290 },
    'checkin-nfc': { nome: 'Check-in por aproximação', aPartir: 12900, mensal: 590 },
    'sob-medida': { nome: 'Projeto sob medida', aPartir: null, mensal: null }
  };
  let SINAL = 490;
  const CURTO = { 'agenda-essencial': 'Agenda com Pix Essencial', 'agenda-profissional': 'Agenda com Pix Profissional', 'atendente-essencial': 'Atendente 24h Essencial', 'atendente-profissional': 'Atendente 24h Profissional', 'site-assinatura': 'Site de uma página', 'site-institucional': 'Site institucional', 'checkin-nfc': 'Check-in por aproximação', 'sob-medida': 'Automação sob medida' };
  const DEMO_DE = id => id.startsWith('agenda') ? 'agenda' : id.startsWith('atendente') ? 'atendente' : id.startsWith('site') ? 'site' : id === 'checkin-nfc' ? 'checkin' : 'servicos';
  const DEMOS = { agenda: { alvo: '#ao-vivo' }, atendente: { alvo: '.atend' }, site: { alvo: '#projetos' }, checkin: { url: '/checkin/' }, servicos: { alvo: '#servicos' }, produtos: { alvo: '#produtos' }, loja: { alvo: '#loja' } };
  const reais = v => 'R$ ' + Number(v).toLocaleString('pt-BR');
  const precoTxt = id => { const p = PAC[id]; return p && p.aPartir ? `a partir de **${reais(p.aPartir)}** + ${reais(p.mensal)}/mês` : 'orçado depois de uma conversa'; };
  const precoHtml = id => { const p = PAC[id]; return p && p.aPartir ? `a partir de <b>${reais(p.aPartir)}</b> + ${reais(p.mensal)} por mês` : 'orçado depois de meia hora de conversa'; };

  // ---------- entendimento de texto ----------
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9$ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const lev = (a, b) => {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let ant = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(ant[j] + 1, cur[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      ant = cur;
    }
    return ant[b.length];
  };
  // palavra com "=" na frente: só exata ou prefixo (sem tolerância a erro); com espaço: trecho exato
  const tem = (q, kws) => kws.some(kw => {
    if (kw.includes(' ')) return (' ' + q.n + ' ').includes(' ' + kw);
    const exato = kw[0] === '=', k = exato ? kw.slice(1) : kw;
    return q.t.some(t => t === k || (k.length >= 4 && t.startsWith(k)) || (!exato && k.length >= 4 && t.length >= 4 && lev(t, k) <= (k.length >= 8 ? 2 : 1)));
  });
  const Q = txt => { const n = norm(txt); return { n, t: n.split(' ').filter(Boolean) }; };

  const NEG = {
    barbearia: { rot: 'Barbearia', nome: 'barbearia', art: 'uma barbearia', na: 'na barbearia', p: 'cliente', unid: 'profissionais', kw: ['barbearia', 'barbeiro', 'barber', '=barba', 'barbershop'] },
    salao: { rot: 'Salão de beleza', nome: 'salão de beleza', art: 'um salão de beleza', na: 'no salão', p: 'cliente', unid: 'profissionais', kw: ['salao', 'cabeleireir', 'cabelo', 'manicure', '=unha', 'nail', 'beleza', 'cabeleleir'] },
    clinica: { rot: 'Clínica ou consultório', nome: 'clínica', art: 'uma clínica', na: 'na clínica', p: 'paciente', unid: 'profissionais', kw: ['clinica', '=consultorio', 'dentista', 'odonto', 'medico', 'medica', 'psicolog', 'fisioterap', 'nutricion', 'veterinar', '=pet', 'fono', 'terapeuta'] },
    estetica: { rot: 'Estética', nome: 'espaço de estética', art: 'um espaço de estética', na: 'no espaço', p: 'cliente', unid: 'profissionais', kw: ['estetica', 'esteticist', 'depila', 'sobrancelha', '=lash', 'cilios', 'massag', '=spa', 'tatuag', 'tattoo', 'micropigment', 'harmoniza'] },
    restaurante: { rot: 'Restaurante ou bar', nome: 'restaurante', art: 'um restaurante', na: 'no restaurante', p: 'cliente', unid: 'atendimentos por dia', kw: ['restaurante', '=bar', 'lanchonete', 'pizzaria', 'hamburgu', '=cafe', 'cafeteria', '=padaria', 'delivery', 'comida', 'bistro', 'sushi', 'churrascaria', 'confeitaria', 'doceria'] },
    pousada: { rot: 'Pousada ou hotel', nome: 'pousada', art: 'uma pousada', na: 'na pousada', p: 'hóspede', unid: 'quartos', kw: ['pousada', 'hotel', 'hostel', '=chale', 'hospedagem', 'airbnb', 'resort', 'hospede'] },
    academia: { rot: 'Academia ou estúdio', nome: 'academia', art: 'uma academia', na: 'na academia', p: 'aluno', unid: 'profissionais', kw: ['academia', 'crossfit', 'pilates', '=yoga', 'treino', '=luta', '=danca', 'natacao', '=funcional', 'jiujitsu', 'muay'] },
    loja: { rot: 'Loja', nome: 'loja', art: 'uma loja', na: 'na loja', p: 'cliente', unid: 'pessoas na equipe', kw: ['=loja', 'comercio', 'varejo', 'boutique', 'roupa', '=moda', 'ecommerce', '=mercado', 'farmacia', '=otica', 'papelaria', 'floricultura', 'petshop'] },
    escritorio: { rot: 'Escritório', nome: 'escritório', art: 'um escritório', na: 'no escritório', p: 'cliente', unid: 'pessoas na equipe', kw: ['escritorio', 'advoca', 'advogad', 'contabil', '=contador', 'imobiliaria', '=consultoria', '=corretor', 'arquitet', 'engenhari'] },
    prestador: { rot: 'Prestador de serviço', nome: 'prestador de serviço', art: 'um prestador de serviço', na: 'no seu serviço', p: 'cliente', unid: 'profissionais', kw: ['prestador', 'autonomo', 'eletricista', 'encanador', 'reforma', 'manutencao', 'limpeza', 'fotograf', 'professor', 'transfer', 'motorista', 'oficina', 'mecanic', '=personal', 'diarista', 'pintor'] },
    outro: { rot: 'Outro', nome: 'negócio', art: 'o seu negócio', na: 'no seu negócio', p: 'cliente', unid: 'pessoas na equipe', kw: [] }
  };
  const AGENDAVEL = ['barbearia', 'salao', 'clinica', 'estetica', 'prestador', 'academia'];
  const DOR = {
    faltas: { rot: 'Clientes que faltam', txt: 'sofre com faltas', kw: ['falta', 'faltam', 'faltou', 'faltando', '=furo', '=furam', 'nao aparece', 'nao vem', 'no show', 'noshow', 'desmarca', 'cancelam', 'da bolo', 'dao bolo'] },
    demora: { rot: 'Demoro para responder', txt: 'perde tempo respondendo mensagens', kw: ['demoro', 'demora para responder', 'responder', '=resposta', 'whatsapp', 'atendimento', 'mensage', '=zap', 'madrugada', 'sem resposta', 'perder tempo', 'perco tempo'] },
    clientes: { rot: 'Poucos clientes novos', txt: 'quer atrair mais clientes novos', kw: ['cliente novo', 'clientes novos', 'poucos clientes', 'mais clientes', 'vender mais', 'vendas', 'movimento', 'divulga', 'google', 'instagram', 'ninguem me acha', 'parado'] },
    manual: { rot: 'Muito trabalho manual', txt: 'gasta tempo com trabalho manual', kw: ['manual', 'planilha', '=papel', 'caderno', 'burocra', 'rotina', 'relatorio', 'cadastro', 'nota fiscal', 'controle', 'organiza', 'a mao'] },
    site: { rot: 'Não tenho site ou ele não ajuda', txt: 'precisa de um site que passe credibilidade', kw: ['site', '=sit', 'pagina', 'credibilidade', 'internet', 'online', 'landing', 'sitio'] }
  };
  const TOPICO = { agenda: ['agenda', 'agendamento', 'marcar horario', 'reserva online'], atendente: ['atendente', 'chatbot', '=robo', '=bot', '=zap', 'whatsapp'], site: ['site', '=sit', 'pagina', 'sitio'], checkin: ['checkin', 'check in', '=nfc', 'aproxima', 'recepcao', 'catraca'] };
  const FAQ = {
    humano: ['falar com uma pessoa', 'falar com alguem', 'falar com pessoa', 'humano', 'pessoa real', 'atendente humano', 'guilherme', 'telefone', 'ligar para', 'me liga', 'numero de voces', '=contato'],
    prazo: ['quanto tempo', 'prazo', 'fica pronto', 'quando fica', 'quantos dias', 'em quanto tempo', 'demora quanto', 'demora para ficar', 'leva quanto', 'quando comeca'],
    reserva: ['=490', 'reserva', 'abatid', 'descontad', 'devolv', 'reembols', 'como funciona o sinal', 'sinal de'],
    mensal: ['mensalidade', 'mensal', 'por mes', 'fidelidade', 'o que cobre', 'cobre o que', 'manutencao inclui'],
    fora: ['=fora', 'remoto', 'remota', 'distancia', 'outra cidade', 'outro estado', 'brasil', '=longe', 'atendem em', 'sao paulo', 'minha cidade'],
    produtos: ['produto', 'brinde', '=3d', 'impress', 'chaveiro', 'placa', 'plaquinha', 'presente', 'lembranc', 'fisico', 'magnet', '=ima', 'personalizad'],
    app: ['aplicativo', '=app', '=apps', 'android', 'iphone', 'play store'],
    automacao: ['automac', 'automatiz', 'robo', 'publicac', 'postagem', '=posts', 'integra', 'sistema de gestao', 'conciliac', 'nota fiscal'],
    real: ['de verdade', 'funciona mesmo', 'e real', 'eh real', 'golpe', 'confiavel', 'confiar', 'demonstra', '=demo', 'testar', 'ver funcionando', 'exemplo', 'portfolio', 'ja fizeram'],
    contrato: ['contrato', 'garantia', 'dados no meu nome', 'dominio', 'seguro'],
    trocar: ['trocar de sistema', 'ja uso', 'ja tenho sistema', 'trocar o sistema', 'meu sistema'],
    quem: ['quem e voce', 'quem sao', 'voces sao', 'cnpj', 'onde fica', 'endereco', 'quem faz', 'empresa de onde'],
    oque: ['o que voces fazem', 'o que voce faz', 'oque voces fazem', 'o que fazem', 'quais servicos', 'que servicos', 'o que vendem', 'como funciona'],
    preco: ['=quanto', 'qnto', '=qto', 'qunto', 'quato', 'quantu', 'preco', 'precos', 'valor', 'valores', 'custa', 'custo', 'caro', 'barato', 'orcamento', 'investimento', 'tabela'],
    contratar: ['contratar', 'quero fechar', 'fechar negocio', 'comprar', 'como contrato', 'quero comecar', 'pagar agora', 'assinar'],
    oi: ['=oi', '=ola', 'bom dia', 'boa tarde', 'boa noite', '=eai', '=opa', '=hey', '=salve'],
    obrigado: ['obrigad', 'valeu', '=vlw', 'brigad', 'agradec', '=show', 'perfeito']
  };

  const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, quinze: 15, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, cem: 100 };
  const UNID = /(profission|barbeir|cabeleir|funcion|pessoa|cadeira|quarto|suite|chale|atendiment|dentista|medic|colaborador|manicure|esteticist|instrutor|personal|mesa|aluno|cliente)/;
  const numero = (q, exigeUnidade) => {
    for (let i = 0; i < q.t.length; i++) {
      const v = /^\d{1,4}$/.test(q.t[i]) ? +q.t[i] : NUM[q.t[i]];
      if (!v) continue;
      const prox = (q.t[i + 1] || '') + ' ' + (q.t[i + 2] || '');
      if ((!exigeUnidade && (v !== 1 || /^d/.test(q.t[i]))) || UNID.test(prox)) return v;
    }
    if (tem(q, ['so eu', 'sozinh', 'apenas eu', 'somente eu', 'eu mesmo', 'eu mesma'])) return 1;
    return 0;
  };
  const grandeDe = unid => unid === 'quartos' ? 11 : unid === 'atendimentos por dia' ? 60 : 4;
  const fraseTam = (unid, n, rot) => {
    if (unid === 'profissionais' && n === 1) return ' em que você atende sozinho';
    return ` com ${rot || n} ${unid}`;
  };

  // ---------- estado ----------
  let S = carregar() || novo();
  function novo() { return { etapa: 'inicio', neg: null, negTxt: '', dor: null, tam: null, rec: null, msgs: [], chips: [] }; }
  function carregar() { try { const s = JSON.parse(sessionStorage.getItem(CHAVE)); return s && Array.isArray(s.msgs) ? s : null; } catch (_) { return null; } }
  function salvar() { try { sessionStorage.setItem(CHAVE, JSON.stringify(S)); } catch (_) {} }

  const CH_INICIO = [{ l: 'Tenho um negócio e quero vender mais', v: 'int:vender' }, { l: 'Quero parar de perder tempo no atendimento', v: 'int:atend' }, { l: 'Quero um site', v: 'int:site' }, { l: 'Só estou conhecendo', v: 'int:conhecer' }];
  const CH_GERAL = [{ l: 'Me ajude a escolher', v: 'int:escolher' }, { l: 'Ver preços', v: 'faq:preco' }, { l: 'É sistema de verdade?', v: 'faq:real' }, { l: 'Produtos e brindes', v: 'faq:produtos' }];
  const CH_POS = [{ l: 'Ver outra opção', v: 'outra' }, { l: 'Quanto tempo leva?', v: 'faq:prazo' }, { l: 'Como funciona a reserva de R$ 490?', v: 'faq:reserva' }, { l: 'O que a mensalidade cobre?', v: 'faq:mensal' }, { l: 'Recomeçar', v: 'reiniciar' }];
  const negInfo = () => NEG[S.neg] || NEG.outro;

  function perguntaAtual() {
    if (!S.neg) return { m: { k: 'b', t: 'Que tipo de negócio você tem? Pode escolher abaixo ou escrever do seu jeito.' }, c: Object.entries(NEG).map(([id, n]) => ({ l: n.rot, v: 'neg:' + id })), e: 'neg' };
    if (!S.dor) return { m: { k: 'b', t: `E o que mais pesa hoje ${negInfo().na}?` }, c: Object.entries(DOR).map(([id, d]) => ({ l: d.rot, v: 'dor:' + id })), e: 'dor' };
    if (!S.tam) {
      const u = negInfo().unid;
      if (u === 'quartos') return { m: { k: 'b', t: 'Quantos quartos a pousada tem, mais ou menos?' }, c: [{ l: 'Até 10', v: 'tam:6:até 10' }, { l: '11 a 30', v: 'tam:20:11 a 30' }, { l: 'Mais de 30', v: 'tam:40:mais de 30' }], e: 'tam' };
      if (u === 'atendimentos por dia') return { m: { k: 'b', t: 'Quantos atendimentos por dia, mais ou menos?' }, c: [{ l: 'Até 30', v: 'tam:20:até 30' }, { l: '30 a 100', v: 'tam:60:30 a 100' }, { l: 'Mais de 100', v: 'tam:150:mais de 100' }], e: 'tam' };
      const tx = u === 'profissionais' ? 'Quantas pessoas atendem aí, contando com você?' : 'Quantas pessoas trabalham aí, contando com você?';
      return { m: { k: 'b', t: tx }, c: [{ l: 'Só eu', v: 'tam:1:1' }, { l: '2 a 3', v: 'tam:3:2 a 3' }, { l: '4 a 8', v: 'tam:6:4 a 8' }, { l: 'Mais de 8', v: 'tam:10:mais de 8' }], e: 'tam' };
    }
    return null;
  }

  // ---------- recomendação ----------
  function recomendar(alternativa) {
    const n = S.neg || 'outro', d = S.dor || 'clientes', t = S.tam ? S.tam.n : 2, u = negInfo().unid, grande = t >= grandeDe(u), ag = AGENDAVEL.includes(n);
    const agenda = grande ? 'agenda-profissional' : 'agenda-essencial', site = grande || n === 'loja' ? 'site-institucional' : 'site-assinatura';
    let main, comp;
    if (d === 'faltas') { main = agenda; comp = 'atendente-essencial'; }
    else if (d === 'demora') { main = ag || grande ? 'atendente-profissional' : 'atendente-essencial'; comp = ag ? 'agenda-essencial' : 'site-assinatura'; }
    else if (d === 'clientes') { main = site; comp = ag ? 'agenda-essencial' : 'atendente-essencial'; }
    else if (d === 'manual') { main = ag ? agenda : 'sob-medida'; comp = ag ? 'atendente-essencial' : 'atendente-essencial'; }
    else { main = site; comp = ag ? 'agenda-essencial' : 'atendente-essencial'; }
    if (n === 'pousada') {
      if (d === 'demora') { main = 'atendente-profissional'; comp = 'checkin-nfc'; }
      else if (d === 'clientes' || d === 'site') { main = 'site-institucional'; comp = 'checkin-nfc'; }
      else { main = 'checkin-nfc'; comp = 'atendente-profissional'; }
    } else if (n === 'academia' && (d === 'manual' || d === 'faltas')) { main = 'checkin-nfc'; comp = 'atendente-essencial'; }
    else if (n === 'restaurante' && d === 'faltas') { main = 'atendente-profissional'; comp = 'site-assinatura'; }
    else if (n === 'restaurante' && d === 'manual') { main = 'sob-medida'; comp = 'atendente-essencial'; }
    if (alternativa && S.rec) {
      const par = { 'agenda-essencial': 'agenda-profissional', 'agenda-profissional': 'agenda-essencial', 'atendente-essencial': 'atendente-profissional', 'atendente-profissional': 'atendente-essencial', 'site-assinatura': 'site-institucional', 'site-institucional': 'site-assinatura' };
      if (S.rec.main === main && par[main]) main = par[main];
      else { const x = S.rec.comp; comp = S.rec.main; main = x; }
    }
    if (comp === main) comp = main.startsWith('site') ? 'atendente-essencial' : 'site-assinatura';
    S.rec = { main, comp };
    const ni = negInfo(), p = ni.p, nome = S.neg === 'outro' && S.negTxt ? S.negTxt : ni.nome;
    const quem = S.neg === 'outro' ? (S.negTxt ? `o seu negócio (${S.negTxt})` : 'o seu negócio') : ni.art;
    const tamF = S.tam ? S.tam.frase : '';
    const intro = alternativa ? `Outra forma de resolver, também pensada para ${quem}${tamF}:` : `Para ${quem}${tamF} que ${DOR[d].txt}, eu começaria assim:`;
    return { k: 'card', intro, main, comp, porque: porque(main, { p, nome, t, u }), comPorque: porqueCurto(comp, { p, nome }) };
  }
  function porque(id, c) {
    const P = c.p, Pp = c.p === 'hóspede' ? 'hóspedes' : c.p + 's';
    if (id === 'agenda-profissional') return `O ${P} marca sozinho, a qualquer hora, e paga um sinal no Pix para garantir o horário. Quem paga aparece; se faltar, o sinal fica com você. Com uma equipe desse tamanho, o plano Profissional não tem limite de profissionais, manda lembrete no WhatsApp e mostra quem mais falta.`;
    if (id === 'agenda-essencial') return `O ${P} marca sozinho, a qualquer hora, e paga um sinal no Pix para garantir o horário. Quem paga aparece; se faltar, o sinal fica com você. O Essencial atende até 3 profissionais, o tamanho certo para começar.`;
    if (id === 'atendente-profissional') return `Responde na hora, inclusive de madrugada, com os seus preços, horários e regras. E vai além: ${c.p === 'hóspede' ? 'tira dúvidas de reserva, passa disponibilidade' : 'marca o horário e cobra o sinal dentro da própria conversa'} e recupera quem parou de responder. Você só entra quando precisa.`;
    if (id === 'atendente-essencial') return `Responde na hora, inclusive de madrugada, com horário, endereço, preços e as dúvidas de sempre. Quando a pergunta foge do roteiro, passa para você com o histórico.`;
    if (id === 'site-institucional') return `Um site com várias páginas, galeria e ${c.p === 'hóspede' ? 'busca de disponibilidade' : 'reserva, orçamento ou loja'} integrados, desenhado do zero para a sua marca e com painel para você atualizar sozinho. Quem procura ${c.nome} no Google confia antes de ligar.`;
    if (id === 'site-assinatura') return `Uma página desenhada para a sua marca, rápida no celular, encontrada no Google e com botão de WhatsApp. Quem procura ${c.nome} na sua cidade confia antes de ligar.`;
    if (id === 'checkin-nfc') return `O ${P} encosta o celular na etiqueta, preenche a ficha e o termo antes de chegar, e a recepção acompanha cada chegada na tela. Menos fila, menos papel e ${Pp} recebidos com boas-vindas automáticas.`;
    return 'Meia hora de conversa para mapear o que hoje é feito à mão. Depois, relatórios, cadastros, conciliações e avisos passam a rodar sozinhos, ligados ao que você já usa.';
  }
  function porqueCurto(id) {
    if (id.startsWith('agenda')) return 'Para o cliente marcar sozinho e pagar o sinal no Pix.';
    if (id.startsWith('atendente')) return 'Para ninguém ficar sem resposta no WhatsApp, nem de madrugada.';
    if (id.startsWith('site')) return 'Para ser encontrado no Google e passar confiança antes do primeiro contato.';
    if (id === 'checkin-nfc') return 'Para a chegada virar um toque do celular na etiqueta.';
    return 'Para tirar as rotinas manuais da sua mão.';
  }
  function resumo() {
    const ni = negInfo(), partes = [];
    if (S.neg) partes.push(S.neg === 'outro' && S.negTxt ? S.negTxt : ni.nome);
    if (S.tam) partes.push(S.tam.frase.trim().replace(/^com /, '').replace(/^em que /, ''));
    if (S.dor) partes.push('principal problema: ' + { faltas: 'clientes que faltam', demora: 'demora para responder mensagens', clientes: 'poucos clientes novos', manual: 'muito trabalho manual', site: 'falta de um site que passe credibilidade' }[S.dor]);
    let t = partes.length ? partes.join(', ') + '.' : '';
    if (S.rec) t += ` Indicação do consultor: ${CURTO[S.rec.main]} + ${CURTO[S.rec.comp]}.`;
    t = t.trim(); return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 380);
  }

  // ---------- respostas livres ----------
  function faq(tipo, q) {
    const m = [], A = (l, act, id) => ({ l, act, id });
    switch (tipo) {
      case 'humano': m.push({ k: 'b', t: 'Claro. Toque abaixo e a conversa abre no WhatsApp já com o resumo do que falamos. Você fala direto com quem constrói, e a resposta chega em até 24 horas, normalmente bem antes.', a: [A('Abrir o WhatsApp', 'humano')] }); break;
      case 'prazo': m.push({ k: 'b', t: 'Agenda e atendente ficam no ar **entre 7 e 15 dias**. Site de uma página, **cerca de 10 dias**. Projeto sob medida tem cronograma por escrito antes de começar. E nada vai ao ar sem você aprovar.' }); break;
      case 'reserva': m.push({ k: 'b', t: `A reserva é de **R$ ${SINAL} no Pix** e garante a sua vaga na agenda de implantação. Ela é **abatida integralmente** do valor do projeto.\nFunciona assim: você escolhe o pacote, paga o Pix e manda o comprovante no WhatsApp. A gente confirma o pedido e a implantação começa. Se na primeira conversa a gente concluir que não é o caso, devolvemos.` }); break;
      case 'mensal': m.push({ k: 'b', t: 'A mensalidade cobre hospedagem, manutenção, segurança, ajustes do dia a dia e suporte direto pelo WhatsApp, falando com quem construiu. Sem fidelidade longa, e o domínio e os dados ficam no nome da sua empresa.' }); break;
      case 'fora': m.push({ k: 'b', t: 'Atendemos o Brasil todo. A implantação é feita a distância, com reuniões por vídeo. Na região serrana do Rio, também vamos pessoalmente.' }); break;
      case 'produtos': m.push({ k: 'b', t: 'Também fazemos o que se pega na mão: peças impressas em 3D aqui em Petrópolis, como a **placa de Pix magnética** para o balcão, presentes com NFC que abrem uma mensagem no celular e **brindes com a sua marca** (chaveiros que abrem o seu Instagram, plaquinhas de mesa, peças em lote). A primeira peça vai para você aprovar antes de produzir.', a: [A('Ver os produtos', 'demo', 'produtos'), A('Orçamento de brindes', 'brindes')] }); break;
      case 'app': m.push({ k: 'b', t: 'Fazemos aplicativos sob medida para a equipe: funcionam sem internet, tiram foto, colhem assinatura e conversam com o computador do escritório. O orçamento sai depois de meia hora de conversa.', a: [A('Falar sobre o aplicativo', 'contratar', 'sob-medida'), A('Falar com uma pessoa', 'humano')] }); break;
      case 'automacao': m.push({ k: 'b', t: 'Dá para tirar muita coisa da sua mão: relatórios, conciliações, cadastros e notas rodando sozinhos todo dia, publicações agendadas com a cara da marca e Pix com baixa automática ligado ao que você já usa. Não precisa trocar de sistema.', a: [A('Ver o que mais fazemos', 'demo', 'servicos'), A('Falar sobre o projeto', 'contratar', 'sob-medida')] }); break;
      case 'real': m.push({ k: 'b', t: 'É sistema de verdade, sim. As demonstrações desta página estão no ar: reserve um horário na barbearia de exemplo e veja a reserva aparecer no painel do dono na mesma hora, converse com o atendente ou teste o check-in. A barbearia é fictícia; o sistema é o mesmo que vai para o seu negócio.', a: [A('Ver a agenda ao vivo', 'demo', 'agenda'), A('Testar o check-in', 'demo', 'checkin')] }); break;
      case 'contrato': m.push({ k: 'b', t: 'Tudo com contrato por escrito. O domínio, o código e os dados ficam no nome da sua empresa, você aprova antes de ir ao ar e o suporte é direto, sem central de atendimento.' }); break;
      case 'trocar': m.push({ k: 'b', t: 'Na maioria dos casos você não precisa trocar nada. A gente liga o que faz ao que você já usa: WhatsApp, planilha, sistema de gestão ou banco.' }); break;
      case 'quem': m.push({ k: 'b', t: 'A Imperial Volt é uma empresa de software de Petrópolis, RJ (CNPJ 60.179.279/0001-44). Você fala direto com quem constrói: Guilherme Carvalho, o fundador. Pedidos respondidos em até 24 horas.' }); break;
      case 'oque': m.push({ k: 'b', t: 'Em resumo, a gente constrói sistemas que trabalham enquanto você atende: **agenda que cobra sinal no Pix**, **atendente que responde o WhatsApp 24 horas**, **check-in por aproximação**, **sites** que passam confiança, automações sob medida e até produtos físicos com NFC. Quer que eu indique o que faz sentido para o seu negócio?' }); break;
      case 'oi': m.push({ k: 'b', t: 'Oi! Me conta o que você procura, ou escolha uma opção abaixo.' }); break;
      case 'obrigado': m.push({ k: 'b', t: 'Eu que agradeço. Qualquer dúvida, é só chamar por aqui.' }); break;
      case 'preco': {
        const top = q ? Object.keys(TOPICO).find(k => tem(q, TOPICO[k])) : null;
        const lista = { agenda: ['agenda-essencial', 'agenda-profissional'], atendente: ['atendente-essencial', 'atendente-profissional'], site: ['site-assinatura', 'site-institucional'], checkin: ['checkin-nfc', 'sob-medida'] }[top];
        if (lista) {
          const linhas = lista.map(id => `• **${CURTO[id]}**: ${precoTxt(id)}`).join('\n');
          const extra = top === 'site' ? 'O de uma página fica pronto em cerca de 10 dias.' : top === 'checkin' ? 'As etiquetas NFC e QR Code são produzidas por nós.' : 'Fica no ar entre 7 e 15 dias.';
          m.push({ k: 'b', t: `${linhas}\n${extra} O valor final depende do tamanho do negócio.`, a: lista.filter(id => PAC[id] && PAC[id].aPartir).map(id => A('Contratar ' + CURTO[id], 'contratar', id)) });
          if (!S.dor) S.dor = top === 'site' ? 'site' : top === 'atendente' ? 'demora' : top === 'agenda' ? 'faltas' : S.dor;
          if (top === 'checkin' && !S.neg) S.neg = 'pousada';
        } else {
          const linhas = [['Agenda com Pix', 'agenda-essencial'], ['Atendente 24h', 'atendente-essencial'], ['Site de assinatura', 'site-assinatura'], ['Check-in por aproximação', 'checkin-nfc']].map(([n, id]) => `• **${n}**: ${reais(PAC[id].aPartir)} + ${reais(PAC[id].mensal)}/mês`).join('\n');
          m.push({ k: 'b', t: `Os pacotes começam assim (implantação a partir de, mais a mensalidade):\n${linhas}\nO valor final depende do tamanho do negócio. A reserva de R$ ${SINAL} no Pix é abatida do projeto.`, a: [A('Ver todos os pacotes', 'demo', 'loja')] });
        }
        break;
      }
    }
    return m;
  }

  // ---------- cérebro ----------
  function pensar(txt, v) {
    const out = [];
    const continuar = (prefixo) => {
      const p = perguntaAtual();
      if (p) { if (prefixo) p.m.t = prefixo + ' ' + (prefixo.endsWith(':') ? p.m.t.charAt(0).toLowerCase() + p.m.t.slice(1) : p.m.t); out.push(p.m); S.etapa = p.e; return p.c; }
      out.push(recomendar()); S.etapa = 'fim'; return CH_POS;
    };
    const chipsDaEtapa = () => { if (S.etapa === 'fim') return CH_POS; if (S.etapa === 'livre' || S.etapa === 'inicio') return CH_GERAL; return continuar('Voltando:'); };

    if (v) {
      const [tipo, a, b] = v.split(':');
      if (tipo === 'reiniciar') { S = novo(); out.push({ k: 'b', t: 'Vamos do começo. O que você procura?' }); return { m: out, c: CH_INICIO }; }
      if (tipo === 'int') {
        if (a === 'vender') { out.push({ k: 'b', t: 'Boa. Para eu indicar o que realmente faz sentido, preciso entender três coisas rápidas.' }); return { m: out, c: continuar() }; }
        if (a === 'atend') { S.dor = 'demora'; out.push({ k: 'b', t: 'Entendi. Responder mensagem o dia inteiro come o tempo de quem devia estar atendendo. Duas perguntas e eu te mostro o caminho.' }); return { m: out, c: continuar() }; }
        if (a === 'site') { S.dor = 'site'; out.push({ k: 'b', t: 'Ótimo. A gente desenha cada site do zero, nada de modelo pronto. Para indicar o formato certo:' }); return { m: out, c: continuar() }; }
        if (a === 'escolher') return { m: out, c: continuar() };
        S.etapa = 'livre'; out.push(...faq('oque')); return { m: out, c: CH_GERAL };
      }
      if (tipo === 'neg') { S.neg = a; if (a === 'outro') { S.etapa = 'negtxt'; out.push({ k: 'b', t: 'Me conta em poucas palavras o que vocês fazem.' }); return { m: out, c: [] }; } return { m: out, c: continuar() }; }
      if (tipo === 'dor') { S.dor = a; return { m: out, c: continuar() }; }
      if (tipo === 'tam') { const u = negInfo().unid; S.tam = { n: +a, frase: fraseTam(u, +a, b) }; return { m: out, c: continuar() }; }
      if (tipo === 'outra') { out.push(recomendar(true)); S.etapa = 'fim'; return { m: out, c: CH_POS }; }
      if (tipo === 'faq') { out.push(...faq(a)); return { m: out, c: chipsDaEtapa() }; }
    }

    const q = Q(txt);
    if (!q.n) return { m: [{ k: 'b', t: 'Pode escrever do seu jeito, eu entendo.' }], c: S.chips };
    if (S.etapa === 'negtxt') { S.neg = 'outro'; S.negTxt = txt.trim().replace(/[.!?]+$/, '').slice(0, 50); return { m: out, c: continuar('Entendi.') }; }

    // extrair informações da frase
    let pegou = false;
    const dono = /\b(tenho|temos|sou|minha|meu|trabalho|dono|dona|abri|vou abrir|uma|um)\b/.test(q.n) || S.etapa === 'neg';
    if (!S.neg || S.etapa === 'neg') {
      const achou = dono && Object.keys(NEG).find(k => NEG[k].kw.length && tem(q, NEG[k].kw));
      if (achou) { S.neg = achou; pegou = true; }
      else if (S.etapa === 'neg' && tem(q, ['servico', 'prestad'])) { S.neg = 'prestador'; pegou = true; }
    }
    if (!S.dor || S.etapa === 'dor') {
      const ordem = ['faltas', 'demora', 'manual', 'clientes', 'site'];
      const achou = ordem.find(k => tem(q, DOR[k].kw));
      if (achou && (S.etapa === 'dor' || S.neg || pegou || achou !== 'site' || !tem(q, FAQ.preco))) { S.dor = achou; pegou = true; }
    }
    if (S.neg && (!S.tam || S.etapa === 'tam')) {
      const n = numero(q, S.etapa !== 'tam');
      if (n) { S.tam = { n, frase: fraseTam(negInfo().unid, n) }; pegou = true; }
      else if (S.etapa === 'tam' && tem(q, ['pequen', 'pouca gente', 'poucos'])) { S.tam = { n: 2, frase: ' com equipe pequena' }; pegou = true; }
      else if (S.etapa === 'tam' && tem(q, ['grande', 'muita gente', 'muitos'])) { S.tam = { n: 12, frase: ' com equipe grande' }; pegou = true; }
    }

    // perguntas livres
    const ordemFaq = ['humano', 'prazo', 'reserva', 'mensal', 'fora', 'produtos', 'app', 'automacao', 'real', 'contrato', 'trocar', 'quem', 'oque', 'preco', 'contratar', 'oi', 'obrigado'];
    const tipo = ordemFaq.find(k => tem(q, FAQ[k]));
    if (tipo === 'contratar') {
      if (S.rec) { out.push({ k: 'b', t: `Perfeito. Toque em contratar e o pedido abre já com o resumo da nossa conversa. Você reserva com R$ ${SINAL} no Pix, abatidos do projeto.`, a: [{ l: 'Contratar ' + CURTO[S.rec.main], act: 'contratar', id: S.rec.main }] }); return { m: out, c: CH_POS }; }
      out.push({ k: 'b', t: 'Fechado. Para eu te mandar para o pacote certo, só preciso de três respostas rápidas.' }); return { m: out, c: continuar() };
    }
    if (tipo && !(pegou && (tipo === 'oi' || tipo === 'obrigado'))) {
      out.push(...faq(tipo, q));
      if (tipo === 'preco' && (S.dor || S.neg) && S.etapa !== 'fim') { const p = perguntaAtual(); if (p) { p.m.t = 'Para eu dizer qual faz mais sentido para você: ' + p.m.t.charAt(0).toLowerCase() + p.m.t.slice(1); out.push(p.m); S.etapa = p.e; return { m: out, c: p.c }; } }
      if (pegou) return { m: out, c: continuar() };
      if (tipo === 'oi' && S.etapa === 'inicio') return { m: out, c: CH_INICIO };
      return { m: out, c: chipsDaEtapa() };
    }
    if (pegou) {
      if (S.etapa === 'fim') { out.push(recomendar()); return { m: out, c: CH_POS }; }
      return { m: out, c: continuar(pegou && !S.tam ? 'Anotado.' : '') };
    }
    if (S.etapa === 'neg' && q.t.length <= 6) { S.neg = 'outro'; S.negTxt = txt.trim().replace(/[.!?]+$/, '').slice(0, 50); return { m: out, c: continuar('Entendi.') }; }
    out.push({ k: 'b', t: 'Essa eu prefiro não chutar. Posso te passar para uma pessoa da equipe com o resumo da conversa, ou você escolhe um assunto abaixo.', a: [{ l: 'Falar com uma pessoa', act: 'humano' }] });
    return { m: out, c: S.etapa === 'neg' || S.etapa === 'dor' || S.etapa === 'tam' ? ((perguntaAtual() || {}).c || CH_GERAL) : (S.etapa === 'fim' ? CH_POS : CH_GERAL) };
  }

  // ---------- interface ----------
  const RAIO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 1.5L4 13.5h6.5L9 22.5l10-13h-6.5z" fill="#dff04f"/></svg>';
  const raiz = document.createElement('div'); raiz.className = 'ivc';
  raiz.innerHTML = `
    <button type="button" class="ivc-lancador" aria-haspopup="dialog" aria-expanded="false" aria-controls="ivcPainel"><span class="ivc-bola">${RAIO}</span><span class="ivc-rotulo">Consultor <i>tire suas dúvidas</i></span><span class="ivc-sr">Abrir o consultor Imperial Volt</span></button>
    <div class="ivc-painel" id="ivcPainel" role="dialog" aria-modal="true" aria-labelledby="ivcTitulo" hidden>
      <div class="ivc-topo"><span class="ivc-marca">${RAIO}</span><div class="ivc-id"><h2 id="ivcTitulo">Consultor Imperial Volt</h2><p>Responde na hora</p></div>
        <button type="button" class="ivc-reiniciar" aria-label="Recomeçar a conversa" title="Recomeçar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>
        <button type="button" class="ivc-fechar" aria-label="Fechar o consultor" title="Fechar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="ivc-log" tabindex="-1" role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversa com o consultor"></div>
      <div class="ivc-chips" role="group" aria-label="Sugestões de resposta"></div>
      <form class="ivc-form" autocomplete="off"><label class="ivc-sr" for="ivcCampo">Escreva sua mensagem</label><input id="ivcCampo" type="text" maxlength="300" placeholder="Escreva do seu jeito…" enterkeyhint="send"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
      <p class="ivc-rodape">Atendimento humano a um toque, pelo WhatsApp.</p>
    </div>`;
  document.body.appendChild(raiz);
  const $ = s => raiz.querySelector(s);
  const lanc = $('.ivc-lancador'), painel = $('.ivc-painel'), log = $('.ivc-log'), chipsEl = $('.ivc-chips'), form = $('.ivc-form'), campo = $('#ivcCampo');
  let fila = Promise.resolve(), ocupado = false;

  function htmlMsg(m) {
    if (m.k === 'u') return `<div class="ivc-msg ivc-eu"><p>${esc(m.t)}</p></div>`;
    if (m.k === 'card') {
      const demo = DEMO_DE(m.main);
      return `<div class="ivc-msg ivc-card"><p class="ivc-intro">${fmt(m.intro)}</p><p class="ivc-olho">Recomendação principal</p><h3>${esc(PAC[m.main] ? PAC[m.main].nome : CURTO[m.main])}</h3><div class="ivc-preco" data-ivc-preco="${m.main}">${precoHtml(m.main)}</div><p class="ivc-porque">${fmt(m.porque)}</p>
        <div class="ivc-comp"><span class="ivc-olho">Para completar</span><strong>${esc(CURTO[m.comp])}</strong><div class="ivc-preco" data-ivc-preco="${m.comp}">${precoHtml(m.comp)}</div><p>${fmt(m.comPorque)}</p></div>
        <div class="ivc-botoes"><button type="button" class="ivc-b-forte" data-ivc-act="contratar" data-ivc-id="${m.main}">Contratar agora</button><div class="ivc-b-duo"><button type="button" class="ivc-b-linha" data-ivc-act="demo" data-ivc-id="${demo}">Ver funcionando</button><button type="button" class="ivc-b-linha" data-ivc-act="humano">Falar com uma pessoa</button></div><button type="button" class="ivc-b-leve" data-ivc-act="contratar" data-ivc-id="${m.comp}">Contratar só ${esc(CURTO[m.comp])}</button></div></div>`;
    }
    const acts = (m.a || []).map(x => `<button type="button" data-ivc-act="${esc(x.act)}"${x.id ? ` data-ivc-id="${esc(x.id)}"` : ''}>${esc(x.l)}</button>`).join('');
    return `<div class="ivc-msg ivc-bot"><p>${fmt(m.t)}</p>${acts ? `<div class="ivc-acts">${acts}</div>` : ''}</div>`;
  }
  const rolarFim = () => { log.scrollTop = log.scrollHeight; };
  function pintarChips(c) {
    S.chips = c || []; salvar();
    chipsEl.innerHTML = S.chips.map((x, i) => `<button type="button" data-ivc-chip="${i}">${esc(x.l)}</button>`).join('');
    // o botão tocado some ao redesenhar: devolve o foco para dentro do painel
    rolarFim();
    if (!painel.hidden && !painel.contains(document.activeElement)) (chipsEl.querySelector('button') || campo).focus({ preventScroll: true });
  }
  function poe(m) { S.msgs.push(m); if (S.msgs.length > 80) S.msgs = S.msgs.slice(-80); salvar(); log.insertAdjacentHTML('beforeend', htmlMsg(m)); rolarFim(); }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  function responderBot(r) {
    ocupado = true; chipsEl.innerHTML = '';
    fila = fila.then(async () => {
      for (const m of r.m) {
        const dig = document.createElement('div'); dig.className = 'ivc-digitando'; dig.setAttribute('aria-label', 'Consultor digitando'); dig.innerHTML = '<span></span><span></span><span></span>';
        log.appendChild(dig); rolarFim();
        const tam = m.k === 'card' ? 260 : (m.t || '').length;
        await espera(reduz() ? 120 : Math.min(1300, 420 + tam * 4));
        dig.remove(); poe(m);
      }
      pintarChips(r.c); ocupado = false;
    });
    return fila;
  }
  function enviar(txt, v) {
    txt = String(txt || '').trim(); if (!txt) return;
    poe({ k: 'u', t: txt });
    let r; try { r = pensar(txt, v); } catch (e) { r = { m: [{ k: 'b', t: 'Tive um tropeço aqui. Posso te passar para uma pessoa da equipe agora mesmo.', a: [{ l: 'Falar com uma pessoa', act: 'humano' }] }], c: CH_GERAL }; }
    return responderBot(r);
  }

  // ações
  function abrirWhats() {
    const txt = `Olá! Vim pelo consultor da vitrine Imperial Volt. ${resumo()} Quero conversar.`.replace(/\s+/g, ' ');
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
  }
  function irDemo(id) {
    const d = DEMOS[id] || DEMOS.loja;
    if (d.url) { window.open(d.url, '_blank', 'noopener'); return; }
    fechar(false);
    const alvo = document.querySelector(d.alvo); if (!alvo) return;
    alvo.scrollIntoView({ behavior: reduz() ? 'auto' : 'smooth', block: 'start' });
  }
  function contratar(id) {
    fechar(false);
    const obs = resumo() ? 'Pelo consultor: ' + resumo() : '';
    if (typeof window.IVabrirPedido === 'function') window.IVabrirPedido(id);
    else { const b = document.querySelector(`[data-pacote="${id}"]`); if (b) b.click(); else return irDemo('loja'); }
    const f = document.getElementById('fObs'); if (f && obs && !f.value.trim()) f.value = obs;
  }
  painel.addEventListener('click', e => {
    const chip = e.target.closest('[data-ivc-chip]');
    if (chip) { if (ocupado) return; const c = S.chips[+chip.dataset.ivcChip]; if (c) { log.focus({ preventScroll: true }); enviar(c.l, c.v); } return; }
    const b = e.target.closest('[data-ivc-act]'); if (!b) return;
    const act = b.dataset.ivcAct, id = b.dataset.ivcId;
    if (act === 'humano') abrirWhats();
    else if (act === 'demo') irDemo(id);
    else if (act === 'contratar') contratar(id);
    else if (act === 'brindes') window.open(`https://wa.me/${WA}?text=${encodeURIComponent('Olá! Vim pelo consultor do site. Quero um orçamento de brindes personalizados com a minha marca.')}`, '_blank', 'noopener');
  });
  form.addEventListener('submit', e => { e.preventDefault(); const t = campo.value; if (!t.trim()) return; campo.value = ''; enviar(t); });
  $('.ivc-fechar').addEventListener('click', () => fechar(true));
  $('.ivc-reiniciar').addEventListener('click', () => { if (ocupado) return; S = novo(); log.innerHTML = ''; boasVindas(); campo.focus(); });

  // abrir e fechar, com foco preso dentro do painel
  let focoAntes = null;
  const pequeno = () => matchMedia('(max-width: 600px)').matches;
  function boasVindas() { responderBot({ m: [{ k: 'b', t: 'Oi! Sou o consultor da Imperial Volt. Em um minuto eu entendo o seu negócio e te mostro o que faz sentido, com preço e demonstração ao vivo.' }, { k: 'b', t: 'Por onde a gente começa?' }], c: CH_INICIO }); }
  function abrir() {
    focoAntes = document.activeElement;
    painel.hidden = false; lanc.hidden = true; lanc.setAttribute('aria-expanded', 'true'); lanc.classList.remove('ivc-mostra');
    try { sessionStorage.setItem(VISTO, '1'); } catch (_) {}
    if (pequeno()) document.documentElement.style.overflow = 'hidden';
    if (!log.childElementCount) { if (S.msgs.length) { log.innerHTML = S.msgs.map(htmlMsg).join(''); pintarChips(S.chips); } else boasVindas(); }
    rolarFim(); setTimeout(() => campo.focus(), 30);
  }
  function fechar(devolverFoco) {
    if (painel.hidden) return;
    painel.hidden = true; lanc.hidden = false; lanc.setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = '';
    if (devolverFoco) (focoAntes && document.contains(focoAntes) && focoAntes !== document.body ? focoAntes : lanc).focus();
  }
  lanc.addEventListener('click', abrir);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !painel.hidden) { e.stopPropagation(); fechar(true); } }, true);
  painel.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [...painel.querySelectorAll('button, input, a[href]')].filter(x => !x.disabled && x.offsetParent !== null);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });

  // preços oficiais
  fetch('/api/pacotes').then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.pacotes) return; PAC = d.pacotes; SINAL = d.sinal || SINAL;
    raiz.querySelectorAll('[data-ivc-preco]').forEach(el => { el.innerHTML = precoHtml(el.dataset.ivcPreco); });
  }).catch(() => {});

  // rótulo discreto depois de alguns segundos, só até a primeira abertura
  let visto = false; try { visto = sessionStorage.getItem(VISTO) === '1'; } catch (_) {}
  if (!visto) setTimeout(() => { if (painel.hidden) lanc.classList.add('ivc-mostra'); }, 4500);

  window.IVConsultor = { abrir, fechar: () => fechar(true) };
})();
