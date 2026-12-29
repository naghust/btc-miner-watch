# BTC Miner Watch

Monitore suas ASICs na **ViaBTC** e na **AntPool** e acompanhe quanto sobra
da mineração depois dos custos da fazenda. O painel funciona no computador e
no celular, com valores em BTC, satoshis, reais e dólares.

Este fork de [jvxis/btc-miner-watch](https://github.com/jvxis/btc-miner-watch)
permite alternar entre energia pré-paga e divisão da produção, registrar os
repasses diários à fazenda e comparar o rendimento das pools.

**[Instalação](#rodando) · [Custos da fazenda](#custos-da-fazenda) · [Carteira](#carteira) · [Pools](#pools) · [Atalhos](#páginas)**

## Custos da fazenda

Em **Config (F7)**, escolha a modalidade e confira a data de vigência antes de
salvar. A troca pode valer a partir de hoje ou do primeiro dia do próximo mês.
Os dias anteriores conservam a regra que estava em vigor.

| Modalidade | Como a Carteira calcula o custo diário |
|---|---|
| Energia | Usa a tarifa por kWh ou o contrato em USD até o lançamento do pagamento. Depois, rateia o custo corrigido pelos dias do mês de competência. |
| 50/50 | Usa o repasse registrado para a data ou estima 50% da receita bruta minerada. Energia e custo fixo ficam zerados nesse dia. |

### Como registrar um repasse

1. Em **Carteira (F3) → Últimos 30 dias**, localize **Lançar compartilhamento efetivo**.
2. Informe a data do repasse e o valor transferido **em BTC**. Clique em **Gravar**.
3. Para corrigir o valor, grave novamente a mesma data. **Remover dia** devolve o cálculo à modalidade vigente naquela data.

Por exemplo, se a pool creditou 6.922 sats, a estimativa é de 3.461 sats.
Se a fazenda recebeu 3.450 sats, digite `0,00003450`. A Carteira passa a
mostrar 3.472 sats de resultado para esse dia, antes da conversão em moeda.

O lançamento registra uma transferência já realizada pela pool. Ele tem
prioridade sobre a modalidade da data, inclusive quando o valor informado é zero.

### Como registrar energia pré-paga

Em **Carteira → Conta de energia paga em satoshis**, selecione o mês de
consumo. Registre a fatura líquida em USD e, ao pagar, informe os satoshis
transferidos e a data do pagamento. Se a fazenda conceder um desconto por
paralisação, preencha **Abatido nesta fatura** e o mês de origem. Assim, um
crédito de novembro descontado em dezembro reduz o custo histórico de novembro.

## Carteira

- **Receita acumulada** reúne a produção informada pelas pools. Quando os
  pagamentos indicam receita anterior ao histórico disponível, a diferença
  aparece em **Antes do histórico**. Com compartilhamento, a comparação usa
  os registros anteriores ao primeiro repasse ou início da modalidade.
- **Últimos 30 dias** inclui a estimativa do dia em andamento quando o resumo
  da pool supera a soma dos dias registrados. A parcela anterior ao histórico
  fica fora dessa estimativa.
- **Projeção de receita** mostra receita, uma linha de custo e lucro para dia,
  semana, mês e ano. Usa a média dos dias fechados, a cotação atual e a
  modalidade vigente hoje em todos os horizontes.
- **Receita diária x custos da fazenda** mostra os custos confirmados em barras
  mais opacas e as estimativas em barras mais transparentes. A linha acompanha
  o lucro líquido. Os equivalentes em BRL e USD variam com a cotação atual.

## Pools

Em **Pools (F6)**, compare o que cada pool pagou com o rendimento esperado
para o hashrate entregue, considerando a dificuldade e a recompensa média dos
blocos de cada dia. A comparação ajuda a avaliar períodos em que a quantidade
de máquinas ou as condições da rede mudaram.

O coletor registra o hashrate por pool. A comparação pode levar tempo para
aparecer em instalações recentes. Nos dias de migração, uma parcela inferior
a 1% da receita diária é tratada como saldo residual da pool anterior.

## Recursos

- **Painel** com instrumentos analógicos: hashrate contra o nominal, eficiência
  em J/TH, disponibilidade, margem
- **Por máquina**: série temporal própria, uptime, índice de saúde, resultado
  individual e break-even
- **Energia** por tarifa de kWh **ou** contrato fechado em USD, com valor
  distinto por máquina e período de cortesia contado do primeiro hash
- **Modalidade 50/50**: a fazenda recebe metade da receita bruta em BTC; trocas
  podem valer imediatamente ou no dia 1º do mês seguinte e preservam o histórico
- **Indisponibilidade**: detecta quedas, calcula o crédito proporcional e gera
  relatório datado para negociar com o fornecedor
- **P&L** por competência, em satoshis, com o preço efetivo da energia por kWh
- **Cobrança adiantada**: prévia do mês seguinte já com o desconto das paradas
  do mês corrente, pronta para enviar ao fornecedor
- **Payback por máquina**: preço pago, quanto já voltou em satoshis (rateado
  dia a dia pelo hashrate que cada máquina entregou) e a previsão de quitação
- **Lucro projetado estável**: receita, lucro e payback valem o ritmo das
  últimas 24 horas de cada máquina produzindo, então uma parada curta não faz a
  fazenda parecer no prejuízo depois que volta; máquina parada conta zero
- **Duas pools**: ViaBTC, AntPool ou as duas somadas durante uma migração,
  escolhidas na tela de configurações; workers que a pool lista mas não são
  máquinas da fazenda podem ser ignorados
- **Modo de pagamento detectado** (PPS+, PPLNS, SOLO ou misto) a partir do que a
  pool pagou, com a janela de rendimento ajustada ao modo — 7 dias por share,
  14 quando a receita depende de bloco
- **Produção perdida**: o que a conta deixou de receber por paradas e por
  desempenho abaixo do nominal, ao lado do crédito de energia; o abatimento por
  desempenho entra como fração combinada com o fornecedor (50% por padrão)
- **Fatura em planilha**: extrato da competência em `.xlsx`, gerado pelo app
- **Média desde o início** da operação, contra o nominal de cada momento
- **Blocos da pool** na aba Rede, com aviso opcional no Telegram
- **Avisos no Telegram** em três níveis — crítico (máquina parada, fazenda
  parada, falha na pool), degradação prolongada e problema crônico
- **Simulador** de preço do BTC, tarifa e dificuldade
- Três tons de fósforo: P4 branco, P3 âmbar, P1 verde

## Rodando

Requer **Node 24+** — usa o módulo `node:sqlite` nativo, sem dependência de
compilação.

```bash
git clone https://github.com/naghust/btc-miner-watch.git
cd btc-miner-watch
npm ci
cp .env.example .env.local     # preencha a chave da pool que voce usa
npm run dev                    # http://localhost:3000
```

Para acessar pela rede local durante o desenvolvimento, use `npm run dev:lan`.

Para validar a instalação e iniciar em produção, execute

```bash
node --experimental-strip-types --test test/revenueShare.test.mjs
npm run typecheck
npm run lint
npm run build
npm start
```

Deixe rodando: um coletor grava um snapshot de todas as máquinas a cada 60
segundos em SQLite local. É esse histórico que alimenta médias, uptime, detecção
de quedas e gráficos de alta resolução.

### Configuração

`.env.local`:

| Variável | Para que serve |
|---|---|
| `VIABTC_API_KEY` | chave da API, criada na página de configurações da ViaBTC |
| `VIABTC_SECRET_KEY` | usada nos endpoints que exigem assinatura HMAC |
| `VIABTC_BASE_URL` | `https://www.viabtc.net` |
| `VIABTC_COIN` | `BTC` |
| `ANTPOOL_API_KEY` / `ANTPOOL_API_SECRET` | chave da API da AntPool, criada em `antpool.com/userApi` |
| `ANTPOOL_USER_ID` | nome da conta ou subconta, o mesmo prefixo dos workers |
| `ANTPOOL_TIME_OFFSET` | opcional; fuso das datas em texto da AntPool, se o último share sair deslocado |
| `POLL_INTERVAL_SECONDS` | intervalo do coletor, mínimo 30 |
| `DB_PATH` | caminho do banco SQLite |

> **Whitelist de IP**: a ViaBTC só responde a chamadas vindas de IPs liberados na
> página de configurações de mineração. Sem isso a API retorna erro `12004`.

Basta a chave das pools que você usa. A pool lida (ViaBTC, AntPool ou ambas),
tarifa de energia, consumo em watts, hashrate nominal, apelidos e limites de
alerta ficam na página de configurações, gravados no banco local.

### Avisos no Telegram

Crie um bot no `@BotFather`, pegue o token e descubra o seu chat id em
`https://api.telegram.org/bot<TOKEN>/getUpdates` depois de mandar qualquer
mensagem ao bot. Os dois campos ficam na página de configurações, com um botão
de teste. Não há interruptor separado: preenchidos os dois, os avisos estão
ligados; para silenciar, apague o chat id.

Cada condição avisa uma vez quando começa e outra quando normaliza — repetir a
cada leitura ensinaria o operador a ignorar o canal. Pelo mesmo motivo,
condições que começam no mesmo ciclo vão numa mensagem só: uma queda geral não
deve render uma notificação por máquina.

São três níveis, do mais urgente ao mais silencioso:

| nível | dispara quando |
|---|---|
| crítico | máquina sem produzir, fazenda inteira parada, sem contato com a pool |
| degradação | uma máquina abaixo do esperado **e** a fazenda abaixo do limite dela, ambos além do tempo configurado |
| crônico | a média da janela (24h por padrão) abaixo do limite da fazenda, com alguma máquina degradada há o mesmo tempo |

A degradação de uma máquina isolada não vira mensagem: uma unidade oscilando é
rotina e fica no painel. O que interrompe alguém é o conjunto caindo. O aviso
crônico existe porque os outros dois reagem a mudança — nenhum dispara quando a
fazenda simplesmente vive abaixo do contratado por dias, que é o caso que mais
custa dinheiro justamente por não acordar ninguém.

## Páginas

| Rota | Atalho | Conteúdo |
|---|---|---|
| `/` | F1 | Painel geral, grade de máquinas, alertas |
| `/miners` | F2 | Tabela ordenável, filtros, ranking |
| `/miners/[worker]` | | Ficha individual com série temporal |
| `/wallet` | F3 | Receita, repasses, projeções, pagamentos e contas de energia |
| `/pnl` | F4 | Resultado por competência, com gráficos |
| `/network` | F5 | Dificuldade, halving, taxas, simulador |
| `/pools` | F6 | Comparação do rendimento por pool e modo de pagamento |
| `/settings` | F7 | Modalidades, vigências, alertas e parâmetros por máquina |

## Arquitetura

```
app/api/*        rotas internas — a chave da pool nunca chega ao navegador
lib/pools/       uma interface comum e um cliente por pool (ViaBTC, AntPool),
                 com assinatura HMAC, unidades normalizadas e detecção do modo
                 de pagamento
lib/db.ts        SQLite via node:sqlite, sem dependência externa
lib/revenueShare.ts     vigências, repasses diários e estimativa do dia em curso
lib/energyCredits.ts    créditos de energia por competência
lib/receitaAcumulada.ts receita anterior ao histórico por pool
lib/comparacaoPools.ts  rendimento observado em relação à rede
lib/blocks.ts    blocos encontrados pela pool, identificados pelo mempool.space
lib/energyReport.ts  competências de energia, crédito de parada, produção perdida
lib/planilha.ts  extrato da fatura em .xlsx (exceljs)
lib/poller.ts    coletor de snapshots e detecção de quedas
lib/metrics.ts   motor de cálculo: energia, receita, lucro, saúde, alertas
lib/health.ts    critérios de parada e degradação, um só para coletor e tela
lib/notify.ts    avisos no Telegram, com memória do que já foi avisado
lib/payback.ts   retorno do investimento por máquina, rateado pelo hashrate
lib/market.ts    preço (CoinGecko) e rede (mempool.space), com cache e fallback
```

## Observações sobre a API da ViaBTC

Os comportamentos abaixo foram observados durante a operação do coletor.

**Os campos de 24h por máquina são inconsistentes.** Numa mesma leitura, uma
máquina pode reportar dezenas de vezes o hashrate das outras. E o histórico diário
por worker devolve o hashrate da conta inteira, não o da máquina. Apenas
`hashrate_10min` e `hashrate_1hour` são confiáveis — as médias de 24h, o uptime
e os gráficos por máquina saem dos snapshots locais.

**O histórico diário de receita guarda ~30 dias.** Filtrar por data não recupera
nada além disso. O histórico de pagamentos alcança mais longe e serve de fonte
alternativa para meses anteriores.

**A série diária de hashrate vem com padding.** `interval=day&period=90` devolve
90 pontos, mas só cerca de 31 têm dado real; o restante vem zerado. Tratar esses
zeros como queda geraria alarme falso e, num cálculo de crédito, valor indevido.

**`last_active` é republicado a cada ~5 minutos.** Medir parada comparando
coletas de 1 minuto acusaria queda em 4 de cada 5 intervalos. A detecção usa o
intervalo entre shares, com tolerância acima do período de republicação.

**O `worker_status` vira `unactive` com ~10 minutos sem share**, mesmo com a
máquina produzindo normalmente — intervalo de 10 minutos entre shares acontece.
Usar esse campo como critério de parada gera enxurradas de alerta crítico com o
hashrate intacto. Ele não entra na conta.

**A cadência de publicação do `last_active` muda sem aviso.** O normal é a cada
~5 minutos, mas já foi observada em 10 minutos por vários dias seguidos. Um
limite de parada calibrado para a cadência antiga passa a ver a fazenda inteira
"parada" nos minutos antes de cada atualização, e o mês enche de quedas de 1 a 2
minutos que nunca existiram. Por isso **parada exige duas evidências**: o
`last_active` diz *quando* a máquina parou de enviar share, e o hashrate diz
*se* ela realmente parou. Ajustar o limite à cadência medida foi tentado e
descartado — a pool volta a mudar, e o hashrate é a única verdade independente.

**A média de 1 hora demora até 60 minutos para se limpar depois de uma queda.**
Usá-la para status manteria a fazenda inteira marcada como degradada por quase
uma hora depois de já ter voltado. O status usa a mediana das leituras recentes
de 10 minutos, que reage em minutos sem tremer com o ruído. Pelo mesmo motivo, o
lucro projetado não usa a média de 1 hora, e sim o ritmo de 24 horas de cada
máquina produzindo.

**Não há campo com o modo de pagamento.** Nem a conta nem o resumo de receita
dizem se a conta está em PPS+, PPLNS ou SOLO. O app deduz pelas colunas do
histórico diário de receita: o dia em que a maior parte veio de uma delas.
Depois de uma troca, o dia fechado ainda mostra o modo antigo; em PPLNS, a pool
publica também a linha do dia corrente, que ainda cresce.

**Em PPLNS e SOLO, a receita diária depende de bloco.** Ela oscila bem mais de
um dia para o outro sem que o hashrate tenha mudado, então o rendimento por
TH/dia usa uma janela de 14 dias, em vez de 7.

## Deploy

Roda em qualquer máquina com Node 24. Para um servidor dedicado, a receita é
`npm ci && npm run build && npm start` sob um supervisor — systemd, PM2 ou
equivalente — com um usuário de sistema sem privilégios e permissão de escrita
apenas no diretório de dados.

Se o painel não precisa estar exposto na internet, vale servi-lo apenas numa
interface de rede privada (VPN, Tailscale ou similar) em vez de abrir porta no
firewall.

## Licença

[MIT](LICENSE) — use, modifique e distribua à vontade, mantendo o aviso de
copyright. Sem garantia de qualquer espécie.
