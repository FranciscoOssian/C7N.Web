/**
 * Textos da landing pública (marketing). Ficam em arquivo próprio para não poluir o dicionário do app;
 * `dictionaries.ts` faz o spread e o tipo `DictKey` continua cobrindo as duas línguas.
 */
export const landingEn = {
  "landing.meta.title": "C7N: workflows that fire when the data is ready",
  "landing.meta.description":
    "C7N is a workflow orchestration and automation engine with a visual editor. Every node chooses when to run, templates keep their types, and every execution streams live.",

  "landing.nav.playground": "Playground",
  "landing.nav.why": "Why C7N",
  "landing.nav.roadmap": "Roadmap",
  "landing.nav.github": "GitHub",
  "landing.nav.home": "C7N home",

  "landing.hero.badge": "Self-hosted today. Cloud coming soon.",
  "landing.hero.title":
    "Orchestrate workflows that fire only when the data is ready.",
  "landing.hero.subtitle":
    "C7N is a workflow orchestration and automation engine with a visual editor. Each node decides when to run, templates keep real types, and you watch every step as it happens.",
  "landing.cta.playground": "Try the playground",
  "landing.cta.github": "View on GitHub",

  "landing.stage.label": "Interactive flow simulation",
  "landing.stage.run": "Run",
  "landing.stage.running": "Running",
  "landing.stage.rerun": "Run again",
  "landing.stage.events": "Live events",
  "landing.stage.eventsShort": "Events",
  "landing.stage.eventsEmpty":
    "Run the flow and the events appear here, one by one.",
  "landing.stage.inspectHint": "Click any node to inspect its data.",
  "landing.stage.outTrue": "true",
  "landing.stage.outFalse": "false",

  "landing.node.trigger.summary": "Manual start",
  "landing.node.http.summary": "GET /orders",
  "landing.node.set.summary": "3 keys",
  "landing.node.if.summary": "statusCode == 200",
  "landing.node.play": "Run the flow",

  "landing.insp.input": "Input",
  "landing.insp.params": "Parameters",
  "landing.insp.output": "Output",
  "landing.insp.noParams": "This node has no parameters.",
  "landing.insp.noInput":
    "The trigger starts the flow, so it receives no data.",
  "landing.insp.waiting": "Run the flow to see the data of this node.",
  "landing.insp.channel": "Output channel",
  "landing.insp.templateHint": "Template",
  "landing.insp.resolvedHint": "Resolved",

  "landing.status.pending": "Pending",
  "landing.status.running": "Running",
  "landing.status.completed": "Completed",
  "landing.status.failed": "Failed",
  "landing.status.cancelled": "Cancelled",

  "landing.lab.title": "Same flow, three policies.",
  "landing.lab.intro":
    "In most workflow tools, when two paths converge on one node, that node fires as soon as the first path arrives, often before the full data exists. In C7N every node carries its own firing rule. Pick one and watch the same execution change.",
  "landing.lab.label": "Firing policy demo",
  "landing.lab.policy": "Firing policy",
  "landing.lab.every.desc":
    "Fires on every token that arrives. Ideal for straight flows and loops: cycles are allowed natively.",
  "landing.lab.waitAll.desc":
    "Waits for every incoming path (1/2, then 2/2) and runs once with the combined data.",
  "landing.lab.onDemand.desc":
    "Fires as soon as every placeholder in this node's own parameters can be resolved.",
  "landing.lab.fire": "Fire A and C",
  "landing.lab.firing": "Running",
  "landing.lab.refire": "Fire again",
  "landing.lab.nodeA": "Get order",
  "landing.lab.nodeC": "Get customer",
  "landing.lab.nodeB": "Create invoice",
  "landing.lab.nodeA.summary": "Node A",
  "landing.lab.nodeC.summary": "Node C",
  "landing.lab.nodeB.summary": "Node B",
  "landing.lab.arrived": "{n}/2 paths arrived",
  "landing.lab.ran": "Ran {n}×",
  "landing.lab.waiting": "Waiting",
  "landing.lab.v.idle": "Press fire to send a token from A and another from C.",
  "landing.lab.v.every1":
    "B already ran once, with incomplete data: customer.id does not exist yet.",
  "landing.lab.v.every2":
    "B ran twice. The first run happened before the data was complete.",
  "landing.lab.v.waitAll1": "B waits: 1/2 paths arrived.",
  "landing.lab.v.waitAll2": "B ran once, with the combined data of both paths.",
  "landing.lab.v.onDemand1": "B waits: customer.id is still unresolved.",
  "landing.lab.v.onDemand2":
    "B ran once, as soon as both placeholders were resolved.",

  "landing.why.title": "What changes when each node decides when to run",
  "landing.why.templates.title": "Templates that keep their types",
  "landing.why.templates.body":
    "Expressions like << body[0].userId >> walk objects, arrays and headers. A lone placeholder keeps the real number, boolean or JSON instead of flattening everything into broken text.",
  "landing.why.templates.note":
    "Inside a longer string, the value becomes text. Alone, it keeps its type.",
  "landing.why.live.title": "Every execution, live",
  "landing.why.live.body":
    "Follow each step from Pending to Completed, Failed or Cancelled. Inspect the exact merged payload that went into and came out of every node, and cancel running executions safely.",
  "landing.why.open.title": "Four nodes to get you started",
  "landing.why.open.body":
    "Start the flow, call an API, shape the data and choose the path. Connect the nodes in the visual editor and follow every output.",

  "landing.hz.title": "Two ways to run C7N",
  "landing.hz.self.badge": "Available today",
  "landing.hz.self.title": "Self-hosted",
  "landing.hz.self.body":
    "Run the engine and the visual editor on your own infrastructure.",
  "landing.hz.self.note":
    "Today, workflows are not saved in a database: they live only in the engine's memory. PostgreSQL persistence is on the roadmap.",
  "landing.hz.cloud.badge": "Coming soon",
  "landing.hz.cloud.title": "C7N Cloud / Platform",
  "landing.hz.cloud.body":
    "Hosted instances with managed accounts and workspaces.",
  "landing.hz.cloud.note":
    "Still in development. There is no sign-in and there are no active plans today.",

  "landing.rm.title": "Public roadmap",
  "landing.rm.intro":
    "Built in public. No promised dates, just what exists, what is in progress and what comes next.",
  "landing.rm.done": "Shipped",
  "landing.rm.doing": "In progress",
  "landing.rm.next": "Next",
  "landing.rm.d1": "Workflow execution with safe cancellation",
  "landing.rm.d2": "Per-node policies: EveryToken, WaitAll and OnDemand",
  "landing.rm.d3": "Typed templates with << ... >>",
  "landing.rm.d4": "Live step-by-step tracking and per-node data inspection",
  "landing.rm.d5": "Visual editor to build and connect nodes",
  "landing.rm.g1": "Workflow persistence in PostgreSQL",
  "landing.rm.g2": "Docker containers with a single command",
  "landing.rm.n1": "New node types",
  "landing.rm.n2": "C7N Cloud / Platform: managed accounts and workspaces",
  "landing.rm.a11y.done": "Done",
  "landing.rm.a11y.doing": "In progress",
  "landing.rm.a11y.next": "Planned",

  "landing.close.title": "Build a flow, run it, inspect every step.",

  "landing.lic.title": "License transparency",
  "landing.lic.body":
    "C7N is Source-Available under the PolyForm Shield License 1.0.0, with a CLA for contributions. You can read, run and modify the code, but the license restricts offering a competing product. It is not an OSI-approved open-source license.",
  "landing.lic.license": "Read the license",
  "landing.lic.cla": "Read the CLA",
  "landing.footer.rights": "© 2026 C7N — Created by Francisco Ossian.",

  "landing.nav.getStarted": "Get Started",
  "landing.cta.getStarted": "Get Started",
  "landing.why.open.trigger": "Starts a flow manually, with one click.",
  "landing.why.open.http":
    "Calls an API and hands you status, headers and body.",
  "landing.why.open.set":
    "Defines the data the next step needs, using typed templates.",
  "landing.why.open.if": "Chooses the path: true or false.",
  "landing.rm.n3":
    "Workflow as a node: turn a whole workflow into a reusable node inside other flows",
  "landing.gs.meta.title": "Get started with C7N",
  "landing.gs.meta.description":
    "How to run C7N on your own machine or infrastructure: start the engine, start the visual editor and build your first flow.",
  "landing.gs.back": "Back to home",
  "landing.gs.title": "Get started",
  "landing.gs.intro":
    "C7N runs self-hosted today. The engine and the visual editor live in two repositories and run on your own machine or infrastructure. Follow the four steps below.",
  "landing.gs.s1.title": "Install the requirements",
  "landing.gs.s1.body":
    "You need Git, the .NET 10 SDK for the engine and a recent LTS version of Node.js (with npm) for the editor.",
  "landing.gs.s2.title": "Start the engine",
  "landing.gs.s2.body":
    "Clone the engine repository and run the API. By default it listens on http://localhost:5195.",
  "landing.gs.s3.title": "Start the visual editor",
  "landing.gs.s3.body":
    "In another terminal, clone the editor and point it at the API by setting NEXT_PUBLIC_API_URL to http://localhost:5195 in .env.local.",
  "landing.gs.s4.title": "Build your first flow",
  "landing.gs.s4.body":
    "Open http://localhost:3000, create a workflow, connect Manual Trigger, HTTP Request, Set and If, then run it and watch every step live.",
  "landing.gs.note.title": "Good to know",
  "landing.gs.note.body":
    "Workflows are kept only in the engine's memory, so they are lost when it restarts. PostgreSQL persistence and Docker containers started with a single command are on the roadmap.",
  "landing.gs.repos": "Repositories",
  "landing.gs.repoEngine": "Engine and API",
  "landing.gs.repoWeb": "Visual editor",
  "landing.gs.copy": "Copy",
  "landing.gs.copied": "Copied",
} as const;

export const landingPt: Record<keyof typeof landingEn, string> = {
  "landing.meta.title":
    "C7N: workflows que disparam quando os dados estão prontos",
  "landing.meta.description":
    "O C7N é um motor de orquestração e automação de workflows com editor visual. Cada nó escolhe quando executar, templates preservam tipos e cada execução é transmitida ao vivo.",

  "landing.nav.playground": "Playground",
  "landing.nav.why": "Diferenciais",
  "landing.nav.roadmap": "Roadmap",
  "landing.nav.github": "GitHub",
  "landing.nav.home": "Início do C7N",

  "landing.hero.badge": "Self-hosted hoje. Cloud em breve.",
  "landing.hero.title":
    "Orquestre workflows que só disparam quando os dados estão prontos.",
  "landing.hero.subtitle":
    "O C7N é um motor de orquestração e automação de workflows com editor visual. Cada nó decide quando executar, templates preservam tipos reais e você acompanha cada passo enquanto acontece.",
  "landing.cta.playground": "Testar playground",
  "landing.cta.github": "Ver no GitHub",

  "landing.stage.label": "Simulação interativa de um fluxo",
  "landing.stage.run": "Executar",
  "landing.stage.running": "Executando",
  "landing.stage.rerun": "Executar de novo",
  "landing.stage.events": "Eventos ao vivo",
  "landing.stage.eventsShort": "Eventos",
  "landing.stage.eventsEmpty":
    "Execute o fluxo e os eventos aparecem aqui, um a um.",
  "landing.stage.inspectHint":
    "Clique em qualquer nó para inspecionar seus dados.",
  "landing.stage.outTrue": "true",
  "landing.stage.outFalse": "false",

  "landing.node.trigger.summary": "Início manual",
  "landing.node.http.summary": "GET /orders",
  "landing.node.set.summary": "3 chaves",
  "landing.node.if.summary": "statusCode == 200",
  "landing.node.play": "Executar o fluxo",

  "landing.insp.input": "Entrada",
  "landing.insp.params": "Parâmetros",
  "landing.insp.output": "Saída",
  "landing.insp.noParams": "Este nó não tem parâmetros.",
  "landing.insp.noInput": "O gatilho inicia o fluxo, então não recebe dados.",
  "landing.insp.waiting": "Execute o fluxo para ver os dados deste nó.",
  "landing.insp.channel": "Canal de saída",
  "landing.insp.templateHint": "Template",
  "landing.insp.resolvedHint": "Resolvido",

  "landing.status.pending": "Pendente",
  "landing.status.running": "Executando",
  "landing.status.completed": "Concluído",
  "landing.status.failed": "Falhou",
  "landing.status.cancelled": "Cancelado",

  "landing.lab.title": "Mesmo fluxo, três políticas.",
  "landing.lab.intro":
    "Na maioria das ferramentas de workflow, quando dois caminhos convergem num nó, ele dispara assim que o primeiro chega, muitas vezes antes de os dados completos existirem. No C7N cada nó carrega a própria regra de disparo. Escolha uma e veja a mesma execução mudar.",
  "landing.lab.label": "Demonstração das políticas de disparo",
  "landing.lab.policy": "Política de disparo",
  "landing.lab.every.desc":
    "Dispara a cada token que chega. Ideal para fluxos diretos e loops: ciclos são permitidos nativamente.",
  "landing.lab.waitAll.desc":
    "Espera todos os caminhos de entrada (1/2, depois 2/2) e executa uma única vez com os dados combinados.",
  "landing.lab.onDemand.desc":
    "Dispara assim que todos os placeholders dos parâmetros deste próprio nó puderem ser resolvidos.",
  "landing.lab.fire": "Disparar A e C",
  "landing.lab.firing": "Executando",
  "landing.lab.refire": "Disparar de novo",
  "landing.lab.nodeA": "Buscar pedido",
  "landing.lab.nodeC": "Buscar cliente",
  "landing.lab.nodeB": "Criar fatura",
  "landing.lab.nodeA.summary": "Nó A",
  "landing.lab.nodeC.summary": "Nó C",
  "landing.lab.nodeB.summary": "Nó B",
  "landing.lab.arrived": "{n}/2 caminhos chegaram",
  "landing.lab.ran": "Executou {n}×",
  "landing.lab.waiting": "Aguardando",
  "landing.lab.v.idle":
    "Aperte disparar para enviar um token de A e outro de C.",
  "landing.lab.v.every1":
    "B já executou uma vez, com dados incompletos: customer.id ainda não existe.",
  "landing.lab.v.every2":
    "B executou duas vezes. A primeira rodou antes de os dados estarem completos.",
  "landing.lab.v.waitAll1": "B espera: 1/2 caminhos chegaram.",
  "landing.lab.v.waitAll2":
    "B executou uma vez, com os dados combinados dos dois caminhos.",
  "landing.lab.v.onDemand1": "B espera: customer.id ainda não foi resolvido.",
  "landing.lab.v.onDemand2":
    "B executou uma vez, assim que os dois placeholders foram resolvidos.",

  "landing.why.title": "O que muda quando cada nó decide quando executar",
  "landing.why.templates.title": "Templates que preservam tipos",
  "landing.why.templates.body":
    "Expressões como << body[0].userId >> navegam objetos, arrays e headers. Um placeholder sozinho mantém o número, o booleano ou o JSON real, em vez de transformar tudo em texto quebrado.",
  "landing.why.templates.note":
    "Dentro de um texto maior, o valor vira texto. Sozinho, mantém o tipo.",
  "landing.why.live.title": "Cada execução, ao vivo",
  "landing.why.live.body":
    "Acompanhe cada passo de Pendente até Concluído, Falhou ou Cancelado. Inspecione o payload mesclado exato que entrou e saiu de cada nó e cancele execuções ativas com segurança.",
  "landing.why.open.title": "Quatro nós para começar",
  "landing.why.open.body":
    "Inicie o fluxo, chame uma API, monte os dados e escolha o caminho. Conecte os nós no editor visual e acompanhe cada saída.",

  "landing.hz.title": "Dois jeitos de rodar o C7N",
  "landing.hz.self.badge": "Disponível hoje",
  "landing.hz.self.title": "Self-hosted",
  "landing.hz.self.body":
    "Rode o motor e o editor visual na sua própria infraestrutura.",
  "landing.hz.self.note":
    "Hoje os workflows não são salvos em banco de dados: ficam apenas na memória do motor. A persistência em PostgreSQL está no roadmap.",
  "landing.hz.cloud.badge": "Em breve",
  "landing.hz.cloud.title": "C7N Cloud / Platform",
  "landing.hz.cloud.body":
    "Instâncias hospedadas com contas e workspaces gerenciados.",
  "landing.hz.cloud.note":
    "Ainda em desenvolvimento. Não há login nem planos ativos hoje.",

  "landing.rm.title": "Roadmap público",
  "landing.rm.intro":
    "Construído em público. Sem datas prometidas: só o que existe, o que está em andamento e o que vem depois.",
  "landing.rm.done": "Entregue",
  "landing.rm.doing": "Em andamento",
  "landing.rm.next": "Próximos passos",
  "landing.rm.d1": "Execução de workflows com cancelamento seguro",
  "landing.rm.d2": "Políticas por nó: EveryToken, WaitAll e OnDemand",
  "landing.rm.d3": "Templates tipados com << ... >>",
  "landing.rm.d4":
    "Acompanhamento ao vivo, passo a passo, e inspeção de dados por nó",
  "landing.rm.d5": "Editor visual para montar e conectar nós",
  "landing.rm.g1": "Persistência de workflows em PostgreSQL",
  "landing.rm.g2": "Containers Docker com um único comando",
  "landing.rm.n1": "Novos tipos de nós",
  "landing.rm.n2": "C7N Cloud / Platform: contas e workspaces gerenciados",
  "landing.rm.a11y.done": "Concluído",
  "landing.rm.a11y.doing": "Em andamento",
  "landing.rm.a11y.next": "Planejado",

  "landing.close.title": "Monte um fluxo, execute e inspecione cada passo.",

  "landing.lic.title": "Transparência de licença",
  "landing.lic.body":
    "O C7N é Source-Available sob a PolyForm Shield License 1.0.0, com CLA para contribuições. Você pode ler, rodar e modificar o código, mas a licença restringe oferecer um produto concorrente. Não é uma licença open-source aprovada pela OSI.",
  "landing.lic.license": "Ler a licença",
  "landing.lic.cla": "Ler o CLA",
  "landing.footer.rights": "© 2026 C7N — Created by Francisco Ossian.",

  "landing.nav.getStarted": "Começar",
  "landing.cta.getStarted": "Começar agora",
  "landing.why.open.trigger": "Inicia um fluxo manualmente, com um clique.",
  "landing.why.open.http": "Chama uma API e entrega status, headers e corpo.",
  "landing.why.open.set":
    "Define os dados que o próximo passo precisa, com templates tipados.",
  "landing.why.open.if": "Escolhe o caminho: true ou false.",
  "landing.rm.n3":
    "Workflow como nó: transforme um workflow inteiro em um nó reutilizável dentro de outros fluxos",
  "landing.gs.meta.title": "Primeiros passos com o C7N",
  "landing.gs.meta.description":
    "Como rodar o C7N na sua máquina ou infraestrutura: suba o motor, suba o editor visual e monte seu primeiro fluxo.",
  "landing.gs.back": "Voltar ao início",
  "landing.gs.title": "Primeiros passos",
  "landing.gs.intro":
    "O C7N roda self-hosted hoje. O motor e o editor visual ficam em dois repositórios e rodam na sua máquina ou infraestrutura. Siga os quatro passos abaixo.",
  "landing.gs.s1.title": "Instale os requisitos",
  "landing.gs.s1.body":
    "Você precisa de Git, do SDK .NET 10 para o motor e de uma versão LTS recente do Node.js (com npm) para o editor.",
  "landing.gs.s2.title": "Suba o motor",
  "landing.gs.s2.body":
    "Clone o repositório do motor e rode a API. Por padrão ela escuta em http://localhost:5195.",
  "landing.gs.s3.title": "Suba o editor visual",
  "landing.gs.s3.body":
    "Em outro terminal, clone o editor e aponte para a API definindo NEXT_PUBLIC_API_URL como http://localhost:5195 no .env.local.",
  "landing.gs.s4.title": "Monte seu primeiro fluxo",
  "landing.gs.s4.body":
    "Abra http://localhost:3000, crie um workflow, conecte Manual Trigger, HTTP Request, Set e If, execute e acompanhe cada passo ao vivo.",
  "landing.gs.note.title": "Bom saber",
  "landing.gs.note.body":
    "Os workflows ficam apenas na memória do motor, então se perdem quando ele reinicia. A persistência em PostgreSQL e os containers Docker com um único comando estão no roadmap.",
  "landing.gs.repos": "Repositórios",
  "landing.gs.repoEngine": "Motor e API",
  "landing.gs.repoWeb": "Editor visual",
  "landing.gs.copy": "Copiar",
  "landing.gs.copied": "Copiado",
};
