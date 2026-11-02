# Desafio Técnico — Spacecom Trainee Tech 2027

## 1. Objetivo

Desenvolver uma solução em JavaScript, utilizando Node.js, para identificar encontros entre pessoas monitoradas por dispositivos de geolocalização.

A aplicação analisa registros de posicionamento e identifica encontros físicos entre duas pessoas, considerando a distância, o horário e as regras de classificação estabelecidas no desafio.

## 2. Tecnologias utilizadas

- JavaScript
- Node.js
- Módulos nativos do Node.js (`fs`, `path` e `readline`)

A solução não depende de bibliotecas externas.

## 3. Regras de detecção

Um encontro é identificado quando:

1. Duas pessoas possuem registros com exatamente o mesmo timestamp.
2. A distância entre suas coordenadas é estritamente inferior a 20 metros.
3. O par ainda não foi registrado naquele timestamp.
4. O encontro atende às regras de classificação.

### Tipos de encontros

**Protetiva:** encontro entre uma vítima com medida protetiva e um monitorado cujo ID consta em sua lista de restrições.

**Facção:** encontro entre dois monitorados pertencentes à mesma facção não vazia.

**Genérico:** encontro entre dois monitorados que não se enquadram nas classificações anteriores.

Na implementação adotada, encontros envolvendo vítimas que não correspondem a uma restrição de medida protetiva são desconsiderados por padrão.

## 4. Cálculo da distância

A aplicação utiliza a fórmula de Haversine para calcular a distância entre duas coordenadas geográficas.

O cálculo considera:

- Latitude e longitude em graus, convertidas para radianos.
- Raio da Terra de 6.371.000 metros.
- Distância estritamente menor que 20 metros.

A função de distância está implementada em `src/haversine.js`.

## 5. Estratégia de desempenho

### Agrupamento por timestamp

As posições são comparadas somente quando pertencem ao mesmo horário.

Isso evita comparar registros de momentos diferentes.

### Grade espacial

Para cada timestamp, o algoritmo distribui os registros em células geográficas.

Cada posição é comparada com outras posições da mesma célula e das células vizinhas relevantes.

Essa estratégia reduz o número de cálculos de distância em comparação com uma abordagem que verifica todos os pares possíveis.

A distância real é confirmada posteriormente pela fórmula de Haversine.

### Leitura em fluxo (streaming)

Para processar datasets grandes, a aplicação utiliza `fs.createReadStream()` e `readline`.

O arquivo é lido progressivamente, sem precisar carregar todo o seu conteúdo em uma única string.

Os registros são agrupados por timestamp e encaminhados ao detector.

A implementação pressupõe que os timestamps estejam agrupados em ordem cronológica. Caso encontre um timestamp anterior ao último processado, a leitura é interrompida com uma mensagem de erro.

Essa estratégia permitiu processar o Dataset 7, com aproximadamente 609 MB, sem ultrapassar o limite de tamanho de strings do Node.js.

## 6. Estrutura do projeto

```text
src/
  detector.js
  haversine.js
  parser.js
  streamParser.js
  streamRunner.js

outputs/
  respostas1.json
  respostas2.json
  respostas3.json
  respostas4.json
  respostas5.json
  respostas6.json
  respostas7.json

README.md
```

### Responsabilidade dos arquivos

- `haversine.js`: cálculo de distâncias geográficas.
- `parser.js`: interpretação de datasets carregados em memória, utilizado durante o desenvolvimento e os testes.
- `detector.js`: classificação dos encontros, grade espacial, verificação de distâncias e prevenção de duplicidades.
- `streamParser.js`: leitura progressiva e agrupamento dos registros por timestamp.
- `streamRunner.js`: execução do processamento e geração dos arquivos JSON.

## 7. Como executar

### Pré-requisito

Ter o Node.js instalado.

### Preparação

Colocar os arquivos `dataset1.txt` até `dataset7.txt` na pasta principal do projeto, junto ao `README.md`.

Os datasets são disponibilizados no enunciado oficial do desafio.

### Execução

Abrir um terminal na pasta principal do projeto e executar:

```bash
node src/streamRunner.js dataset1.txt
```

Para processar outro arquivo, substituir o nome do dataset:

```bash
node src/streamRunner.js dataset7.txt
```

O programa cria automaticamente a pasta `outputs`, caso ela não exista, e gera o arquivo correspondente, como `respostas7.json`.

Para processar todos os datasets no PowerShell:

```powershell
1..7 | ForEach-Object { node src/streamRunner.js "dataset$_.txt" }
```

## 8. Formato da saída

Cada arquivo gerado contém um array JSON com os encontros detectados.

Cada encontro possui:

- `tipo`: classificação do encontro.
- `monitoradosEncontro`: IDs das duas pessoas.
- `timestamp`: horário do encontro.
- `posicoes`: latitude e longitude de cada participante.
- `distanciaMetros`: distância calculada pela fórmula de Haversine.

## 9. Resultados dos testes

Os sete datasets foram processados utilizando a execução em streaming.

| Dataset | Registros | Encontros | Tempo |
|---|---:|---:|---:|
| 1 | 5.000 | 4 | 0,03 s |
| 2 | 25.000 | 6 | 0,09 s |
| 3 | 100.000 | 10 | 0,25 s |
| 4 | 400.020 | 15 | 0,80 s |
| 5 | 1.000.000 | 21 | 1,72 s |
| 6 | 8.000.000 | 27 | 12,85 s |
| 7 | 12.000.000 | 35 | 19,01 s |

**Total:** 21.530.020 registros processados e 118 encontros identificados.

Os encontros dos Datasets 1 e 2 foram comparados com os respectivos gabaritos oficiais, considerando tipo, timestamp e IDs dos participantes.

Também foram realizados testes de proximidade entre células da grade espacial e de distâncias de 19 e 21 metros.

Os sete arquivos de saída passaram na validação de formato JSON, quantidade de encontros e estrutura básica dos registros.

Os tempos apresentados correspondem às execuções locais e podem variar conforme o computador.

## 10. Justificativa da abordagem

A solução foi desenvolvida buscando equilibrar precisão, eficiência e simplicidade de execução.

A fórmula de Haversine permite calcular as distâncias geográficas conforme o requisito do desafio.

O agrupamento por timestamp impede comparações entre registros de horários diferentes.

A grade espacial reduz comparações desnecessárias, enquanto a verificação final pela distância garante a aplicação do limite estabelecido.

A leitura em streaming reduz o consumo de memória e permite processar arquivos grandes sem carregar todos os registros simultaneamente.

A separação em módulos facilita a manutenção, os testes e a compreensão da implementação.

## 11. Considerações finais

O projeto demonstra uma abordagem para processamento de dados de geolocalização em larga escala, utilizando JavaScript e recursos nativos do Node.js.

A solução foi validada com os dois gabaritos fornecidos e executada nos sete datasets disponibilizados.

Os resultados dos datasets sem gabarito público representam os encontros identificados pela implementação e não constituem confirmação externa de acerto integral.