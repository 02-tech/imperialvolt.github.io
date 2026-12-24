// Catálogo da prévia da E-Cell. Formato do motor da loja #177: [sku, nome, categoria, preço em centavos ou null, foto, descrição, nota].
// Sem preço confirmado pelo dono: null = "Sob consulta" (o pedido vira orçamento no WhatsApp). Não inventar preço.
const CATALOGO=[
 ['conserto-celular','Conserto de celular','Assistência técnica',null,'conserto-celular.jpg','Tela quebrada, bateria fraca, não carrega ou não liga. Diga o modelo e o defeito.','A loja avalia o aparelho e confirma o valor antes de fazer o serviço.'],
 ['troca-de-tela','Troca de tela','Assistência técnica',null,'troca-de-tela.jpg','Tela trincada, manchada ou sem toque. Informe a marca e o modelo do celular.','O valor depende do modelo e da peça disponível.'],
 ['troca-de-bateria','Troca de bateria','Assistência técnica',null,'troca-de-bateria.jpg','Celular descarregando rápido ou desligando sozinho.','O valor depende do modelo.'],
 ['conector-de-carga','Conector de carga','Assistência técnica',null,'conector-de-carga.jpg','Celular não carrega ou o cabo fica folgado na entrada.','A loja confere se é o conector, o cabo ou o carregador.'],
 ['conserto-computador','Conserto de computador','Informática',null,'conserto-computador.jpg','Computador ou notebook lento, travando ou sem ligar.','Descreva o problema e o modelo do equipamento.'],
 ['copias','Cópias P&B e coloridas','Impressão e cópias',null,'copias.jpg','Xerox na hora, em preto e branco ou colorido.','Informe a quantidade de páginas.'],
 ['boletos','Impressão de boletos','Impressão e cópias',null,'boletos.jpg','Mande o boleto pelo WhatsApp e retire impresso no balcão.','Envie só o arquivo do boleto. Não mande senhas.'],
 ['impressao-documentos','Impressão de documentos','Impressão e cópias',null,'impressao-documentos.jpg','Currículo, trabalho de escola, PDF ou foto. Mande o arquivo e passe para buscar.','Informe o número de páginas e se é colorido.'],
 ['capas','Capas de celular','Acessórios',null,'capas.jpg','Capas para vários modelos e cores.','Informe a marca e o modelo exato para conferir o encaixe.'],
 ['peliculas','Películas de vidro','Acessórios',null,'peliculas.jpg','Película para proteger a tela do seu celular.','Informe o modelo do celular.'],
 ['carregadores','Cabos e carregadores','Acessórios',null,'carregadores.jpg','USB-C, Lightning e micro USB, com fonte de tomada.','Diga o tipo de entrada do seu aparelho.'],
 ['fones','Fones de ouvido','Acessórios',null,'fones.jpg','Fones com fio e sem fio (bluetooth).','Consulte modelos e cores disponíveis.'],
 ['teclado-mouse','Teclado e mouse','Informática',null,'teclado-mouse.jpg','Com fio ou sem fio, para computador e notebook.','Consulte os modelos disponíveis.'],
 ['controle-remoto','Controle remoto','Acessórios',null,'controle-remoto.jpg','Controles para TV e aparelhos.','Informe a marca e o modelo da TV.']
];
const ECELL={whatsapp:'5524988661766',nome:'E-Cell Estação Celular'};
