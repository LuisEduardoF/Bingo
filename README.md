# Bingo de Aniversário — Isa & Bonella 2026

Aplicação web para conduzir um bingo de aniversário, com sorteio dos números de 1 a 75, painel B–I–N–G–O, controle de prêmios, cadastro de ganhadores e recursos de desempate.

O projeto roda diretamente no navegador, sem etapa de build e sem dependências para instalar.

## Funcionalidades

- sorteio aleatório sem repetição dos números de 1 a 75;
- destaque do número atual e histórico dos últimos números sorteados;
- quadro completo B–I–N–G–O com números chamados e pendentes;
- categorias de prêmio por linha, coluna e cartela cheia;
- cadastro, confirmação e anúncio dos ganhadores;
- desempate por roleta ou, entre duas pessoas, cara ou coroa;
- efeitos sonoros e locução sintetizados pelo navegador;
- controle individual dos sons nas configurações;
- salvamento automático do andamento no `localStorage`;
- registro dos números sorteados em `numeros_sorteados.txt` quando usado o servidor Python;
- layout responsivo para computadores, tablets e celulares.

## Como executar

É necessário ter o Python 3 instalado. O servidor usa apenas a biblioteca padrão, portanto não há pacotes adicionais para baixar.

No terminal, dentro da pasta do projeto, execute:

```powershell
py server.py
```

Se o comando `py` não estiver disponível, use:

```powershell
python server.py
```

Depois, abra [http://localhost:5501](http://localhost:5501) no navegador.

Para usar outra porta:

```powershell
$env:PORT=8080
py server.py
```

> Também é possível abrir o `index.html` diretamente, mas nesse modo o registro em `numeros_sorteados.txt` não funciona. Para a experiência completa, use o servidor Python.

## Como usar

1. Clique em **Sortear Número** para iniciar o bingo.
2. Acompanhe os números chamados no quadro central.
3. Na área **Prêmios**, selecione a categoria e informe o nome do ganhador.
4. Caso haja mais de um nome no mesmo prêmio, use **Desempatar**.
5. Confirme o ganhador para bloquear o prêmio e reproduzir a comemoração.
6. Use o botão de engrenagem para configurar o áudio ou reiniciar a partida.

O estado da partida é restaurado automaticamente ao recarregar a página. A opção de reinício apaga o progresso salvo e limpa o arquivo de números sorteados.

## Personalização

Os principais pontos de personalização são:

- `index.html`: título, data, local e textos do evento;
- `style.css`: cores, tipografia, espaçamentos e comportamento responsivo — os tokens visuais ficam no bloco `:root`;
- `script.js`: prêmios, regras do sorteio, animações e pesos das imagens de estrelas em `STAR_IMAGES`;
- `star-images/`: imagens usadas nas estrelas animadas do plano de fundo;
- `audio.js`: locução e efeitos produzidos com Web Speech API e Web Audio API;
- variável de ambiente `PORT`: porta utilizada pelo servidor local.

As fontes visuais são carregadas do Google Fonts. Sem internet, a aplicação continua funcional usando as fontes alternativas configuradas no CSS.

## Estrutura do projeto

```text
.
├── index.html                # Estrutura da aplicação
├── style.css                 # Estilos, animações e responsividade
├── script.js                 # Sorteio, estado, prêmios e desempates
├── audio.js                  # Locução e efeitos sonoros
├── server.py                 # Servidor local e gravação do histórico
├── numeros_sorteados.txt     # Histórico gerado durante a partida
├── star-images/              # Imagens decorativas do fundo
└── bingo-aniversario.jsx     # Protótipo React anterior, não carregado pela versão atual
```

## Tecnologias

- HTML5;
- CSS3;
- JavaScript puro;
- Web Audio API e Web Speech API;
- Python 3 (`http.server`).

Para áudio e locução mais consistentes, prefira uma versão recente do Chrome ou do Edge. A voz disponível pode variar conforme o navegador e o sistema operacional.
