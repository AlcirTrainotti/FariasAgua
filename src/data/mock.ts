// Dados fictícios apenas para visualização do layout (sem integração real).

export const kpis = {
  faturamentoHoje: "R$ 4.280",
  faturamentoDelta: "+12% vs. ontem",
  entregasHoje: 86,
  entregasSub: "5 rotas ativas",
  estoqueBase: "1.240 un.",
  estoqueDelta: "-8% na semana",
  cascosPendentes: 14,
};

export const vendas7dias = [
  { dia: "Seg", valor: 3200 },
  { dia: "Ter", valor: 3600 },
  { dia: "Qua", valor: 2900 },
  { dia: "Qui", valor: 4100 },
  { dia: "Sex", valor: 4280 },
  { dia: "Sáb", valor: 3900 },
  { dia: "Dom", valor: 2100 },
];

export const vendasPorRegiao = [
  { regiao: "Centro", valor: 312 },
  { regiao: "América", valor: 265 },
  { regiao: "Glória", valor: 198 },
  { regiao: "Bucarein", valor: 176 },
  { regiao: "Iririú", valor: 140 },
  { regiao: "Vila Nova", valor: 121 },
];

export const movimentoEstoque = [
  { hora: "07:12", tipo: "Transferência", produto: "Garrafão 20L retornável", qtd: "40", trajeto: "Base Joinville → Carro 03", resp: "Marcos S." },
  { hora: "07:20", tipo: "Transferência", produto: "Garrafão 10L retornável", qtd: "25", trajeto: "Base Joinville → Carro 01", resp: "João P." },
  { hora: "08:45", tipo: "Entrada", produto: "Garrafão 20L retornável", qtd: "200", trajeto: "Fornecedor Lind'água → Base", resp: "Compra #1042" },
  { hora: "11:02", tipo: "Saída (venda)", produto: "Garrafão 20L retornável", qtd: "2", trajeto: "Carro 03 → Cliente", resp: "Marcos S." },
];

// Fotos de uso livre (Pexels) usadas apenas para ilustrar o layout — substituir por
// fotos reais dos produtos Lind'água assim que o cliente enviar o material próprio.
export const produtos = [
  {
    nome: "Garrafão 20L Retornável",
    meta: "Policarbonato · Caução R$ 20,00",
    preco: "R$ 12,00",
    imagem: "https://images.pexels.com/photos/33957225/pexels-photo-33957225.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    nome: "Garrafão 10L Retornável",
    meta: "Policarbonato · Caução R$ 15,00",
    preco: "R$ 9,00",
    imagem: "https://images.pexels.com/photos/20612772/pexels-photo-20612772.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    nome: "Galão 5L Descartável",
    meta: "PET · Sem retorno",
    preco: "R$ 7,50",
    imagem: "https://images.pexels.com/photos/9171165/pexels-photo-9171165.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    nome: "Água Mineral 1.500ml (pack 6)",
    meta: "PET · Sem retorno",
    preco: "R$ 14,00",
    imagem: "https://images.pexels.com/photos/1540235/pexels-photo-1540235.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    nome: "Gelo em Cubo 2kg",
    meta: "Saco plástico · Sem retorno",
    preco: "R$ 8,00",
    imagem: "https://images.pexels.com/photos/4641426/pexels-photo-4641426.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
];

export const estoqueMovimentos = [
  { data: "25/07 08:45", tipo: "Entrada", produto: "Garrafão 20L", qtd: "+200", origem: "Fornecedor Lind'água", destino: "Base Joinville", resp: "Compra #1042", status: "Confirmado" },
  { data: "25/07 07:12", tipo: "Transferência", produto: "Garrafão 20L", qtd: "40", origem: "Base Joinville", destino: "Carro 03", resp: "Marcos S.", status: "Carregado" },
  { data: "24/07 18:40", tipo: "Transferência", produto: "Cascos vazios", qtd: "+31", origem: "Carro 02", destino: "Base Joinville", resp: "Diego F.", status: "Descarregado" },
  { data: "24/07 18:41", tipo: "Pendência", produto: "Cascos vazios", qtd: "6", origem: "Carro 04", destino: "Base Joinville", resp: "Rafael T.", status: "Não devolvido" },
];

export const comprasHistorico = [
  { data: "25/07/2026", fornecedor: "Lind'água da Serra", nf: "000482", itens: "280 un.", total: "R$ 2.092,00", status: "Recebida" },
  { data: "18/07/2026", fornecedor: "Lind'água da Serra", nf: "000471", itens: "300 un.", total: "R$ 2.235,00", status: "Recebida" },
  { data: "11/07/2026", fornecedor: "Lind'água da Serra", nf: "000459", itens: "260 un.", total: "R$ 1.898,00", status: "Recebida" },
];

export const evolucaoPreco = [
  { mes: "Fev", preco: 6.9 },
  { mes: "Mar", preco: 7.1 },
  { mes: "Abr", preco: 7.2 },
  { mes: "Mai", preco: 7.4 },
  { mes: "Jun", preco: 7.6 },
  { mes: "Jul", preco: 7.8 },
];

export const fornecedores = [
  { sigla: "LA", nome: "Lind'água da Serra", sub: "Fornecedor exclusivo · Joinville" },
  { sigla: "GC", nome: "Gelo Center Ltda", sub: "Gelo em cubo" },
  { sigla: "EP", nome: "Embalagens PET Sul", sub: "Cascos e tampas" },
];

export const vendasRecentes = [
  { hora: "11:02", entregador: "Marcos S.", carro: "Carro 03", cliente: "Sr. Antônio", item: "Garrafão 20L x2", tabela: "R$ 40,00", recebido: "R$ 40,00", local: "Centro", divergente: false },
  { hora: "10:47", entregador: "João P.", carro: "Carro 01", cliente: "Padaria Bom Pão", item: "Garrafão 20L x5", tabela: "R$ 100,00", recebido: "R$ 100,00", local: "América", divergente: false },
  { hora: "10:15", entregador: "Rafael T.", carro: "Carro 04", cliente: "Cliente balcão", item: "Garrafão 20L x1", tabela: "R$ 20,00", recebido: "R$ 10,00", local: "Glória", divergente: true },
  { hora: "09:58", entregador: "Diego F.", carro: "Carro 02", cliente: "Sra. Célia", item: "Galão 5L x3", tabela: "R$ 22,50", recebido: "R$ 22,50", local: "Bucarein", divergente: false },
];

export const filiais = [
  { nome: "Base Joinville", cheios: 1240, vazios: 318, carros: 5 },
  { nome: "Filial Garuva", cheios: 410, vazios: 96, carros: 2 },
];

export const carrosBase = [
  { nome: "Carro 01 — ABC-1D23", motorista: "João P.", status: "rota" as const, transito: 38 },
  { nome: "Carro 03 — QWE-4F56", motorista: "Marcos S.", status: "rota" as const, transito: 52 },
  { nome: "Carro 05 — ZXC-7G89", motorista: "Sem motorista hoje", status: "base" as const, transito: 0 },
];

export const usuarios = [
  { nome: "Alcir Trainotti", perfil: "Administrador" as const, filial: "Todas", status: "Ativo", acesso: "Hoje, 08:02" },
  { nome: "Patrícia Farias", perfil: "Gestor" as const, filial: "Base Joinville", status: "Ativo", acesso: "Hoje, 07:40" },
  { nome: "João P.", perfil: "Entregador" as const, filial: "Base Joinville", status: "Ativo", acesso: "Hoje, 07:15 (app)" },
  { nome: "Marcos S.", perfil: "Entregador" as const, filial: "Base Joinville", status: "Ativo", acesso: "Hoje, 07:18 (app)" },
  { nome: "Rafael T.", perfil: "Entregador" as const, filial: "Base Joinville", status: "Pendência de ontem", acesso: "Ontem, 18:40 (app)" },
];
