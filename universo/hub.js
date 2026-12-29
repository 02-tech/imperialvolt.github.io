
(function(){
const $=id=>document.getElementById(id);
const tips=[
"Dica do Voltz: teste sempre o QR Code e o NFC no local onde a placa vai ficar.",
"Dica do Voltz: mantenha o mesmo horário de atendimento no Google, no site e nas redes sociais.",
"Dica do Voltz: confira nomes e datas antes de aprovar a arte de um presente.",
"Dica do Voltz: peça avaliações honestas, sem oferecer recompensas em troca.",
"Dica do Voltz: faça cópias de segurança das suas fotos e documentos importantes.",
"Bora jogar? Na aba Jogo do Voltz, você ajuda a iluminar a cidade!"
];
let ti=0;
$('voltz-tip').addEventListener('click',()=>{$('voltz-tip').textContent=tips[ti++%tips.length];});
const sectors={
geral:["Mostre três detalhes que o cliente deve observar antes de escolher seu produto.","Apresente os bastidores da preparação de um pedido.","Explique como funciona o passo a passo para comprar.","Reúna as dúvidas mais frequentes recebidas no atendimento."],
beleza:["Compartilhe uma dica simples de cuidados com o cabelo em casa.","Mostre como você organiza e higieniza sua bancada.","Explique a diferença entre dois tipos de corte.","Mostre como o cliente pode agendar um horário."],
comida:["Apresente os ingredientes de um prato do cardápio.","Mostre um detalhe do preparo na cozinha.","Explique quais opções atendem a diferentes preferências alimentares.","Informe horários, formas de entrega e como consultar o cardápio."],
pet:["Compartilhe uma dica de organização para o passeio.","Mostre como higienizar os acessórios do dia a dia.","Apresente um item útil e explique para qual porte ele serve.","Crie uma lista do que separar antes de uma viagem com o pet."],
escritorio:["Responda a uma dúvida comum de quem procura seu serviço.","Explique quais documentos levar ao primeiro atendimento.","Mostre como funciona o agendamento.","Apresente um hábito que ajuda a organizar a rotina do cliente."]
};
const goals={
contato:"Se tiver dúvidas, envie uma mensagem para nossa equipe.",
visita:"Saiba mais no link do nosso perfil ou no nosso site.",
ensinar:"Salve esta dica e compartilhe com quem também precisa dela."
};
const days=["Segunda-feira","Terça-feira","Quarta-feira","Quinta-feira","Sexta-feira","Sábado","Domingo"];
let current='';
function generate(){
 const name=$('business').value.trim(),s=sectors[$('sector').value],g=goals[$('goal').value];
 const ideas=[
 s[0],s[1],
 "Publique uma pergunta para conhecer a preferência do seu público.",
 s[2],s[3],
 "Registre um momento real da semana, pedindo autorização às pessoas que aparecerem.",
 "Prepare uma retrospectiva da semana e informe a programação dos próximos dias."
 ];
 const list=$('plan-list');list.replaceChildren();
 const out=[name?'Planejamento de conteúdo — '+name:'Planejamento de conteúdo',''];
 ideas.forEach((idea,i)=>{
  const li=document.createElement('li'),st=document.createElement('strong'),sp=document.createElement('span');
  st.textContent=days[i];
  const body=idea+(i===3||i===5?' Encerramento sugerido: '+g:'');
  sp.textContent=body;li.append(st,sp);list.appendChild(li);
  out.push(days[i]+': '+body);
 });
 out.push('','Ferramenta gratuita — Imperial Volt — https://imperialvolt.com/universo/#ferramentas');
 current=out.join('\n');
}
$('planner-form').addEventListener('submit',ev=>{ev.preventDefault();generate();});
$('plan-download').addEventListener('click',()=>{
 generate();
 const url=URL.createObjectURL(new Blob(['\ufeff'+current],{type:'text/plain;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='planejamento-imperial-volt.txt';document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
});
generate();
})();
