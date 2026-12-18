import type { QualificationFormValues, StepDefinition } from "@/types/form";

export const FORM_STEPS: StepDefinition[] = [
  {
    number: 1,
    id: "contact",
    title: "Seus dados",
    shortTitle: "Seus dados",
    subtitle: "Identificação e canais de contato para envio da proposta.",
  },
  {
    number: 2,
    id: "need",
    title: "Sua necessidade",
    shortTitle: "Necessidade",
    subtitle: "Detalhes técnicos do serviço, superfícies e identidade visual.",
  },
  {
    number: 3,
    id: "investment",
    title: "Investimento",
    shortTitle: "Investimento",
    subtitle: "Alinhamento financeiro e formato de pagamento preferido.",
  },
  {
    number: 4,
    id: "decision",
    title: "Decisão",
    shortTitle: "Decisão",
    subtitle: "Papel na compra, aprovadores e processo de contratação.",
  },
  {
    number: 5,
    id: "deadline",
    title: "Prazo e finalização",
    shortTitle: "Prazo",
    subtitle: "Urgência, disponibilidade e autorização de contato.",
  },
];

export const SEGMENT_OPTIONS = [
  "Pessoa física",
  "Comércio e varejo",
  "Indústria",
  "Transporte e logística",
  "Construção civil",
  "Alimentação",
  "Saúde",
  "Educação",
  "Serviços",
  "Agronegócio",
  "Tecnologia",
  "Agência de publicidade",
  "Setor público",
  "Outros",
] as const;

export const HOW_DID_YOU_HEAR_OPTIONS = [
  "Indicação",
  "Instagram",
  "Google",
  "Vi um veículo envelopado por vocês",
  "Já sou cliente",
  "Outro",
] as const;

export const SERVICE_OPTIONS = [
  "Envelopamento total",
  "Envelopamento parcial / adesivação",
  "Adesivação de frota (padronização)",
  "Plotagem / impressão em grande formato",
  "Fachada, lona ou placa",
  "Ambientação interna",
  "Comunicação corporativa",
  "Outro",
] as const;

export const PROJECT_OBJECTIVE_OPTIONS = [
  "Divulgar a marca / gerar mais clientes",
  "Padronizar a identidade visual da frota",
  "Renovar a aparência / trocar a cor",
  "Proteger a pintura",
  "Atender exigência de contrato ou cliente",
  "Outro",
] as const;

export const SURFACE_TYPE_OPTIONS = [
  "Carro",
  "Utilitário / Van",
  "Caminhão / Baú",
  "Moto",
  "Ônibus / Micro-ônibus",
  "Fachada / Parede / Vitrine externa",
  "Papel de parede / vidros / janelas",
  "Outro",
] as const;

export const VEHICLE_SURFACE_OPTIONS = new Set<string>([
  "Carro",
  "Utilitário / Van",
  "Caminhão / Baú",
  "Moto",
  "Ônibus / Micro-ônibus",
]);

export const QUANTITY_OPTIONS = [
  "1",
  "2 a 5",
  "6 a 20",
  "Mais de 20",
] as const;

export const ARTWORK_STATUS_OPTIONS = [
  "Já tenho a arte pronta para aplicação",
  "Tenho logo, mas preciso criar a arte",
  "Não tenho nada, preciso de tudo",
  "Já tenho o prompt de IA para criação",
] as const;

export const IMPORTANCE_SCALE = [
  { value: 1, label: "Pouco importante" },
  { value: 2, label: "Baixa prioridade" },
  { value: 3, label: "Importância moderada" },
  { value: 4, label: "Alta prioridade" },
  { value: 5, label: "Prioridade máxima" },
] as const;

export const BUDGET_DEFINED_OPTIONS = [
  "Sim, valor definido e aprovado",
  "Tenho uma estimativa, mas não está aprovado",
  "Ainda não pensei em valores",
] as const;

export const INVESTMENT_RANGE_OPTIONS = [
  "Até R$ 2.000",
  "R$ 2.000 a R$ 5.000",
  "R$ 5.000 a R$ 15.000",
  "R$ 15.000 a R$ 50.000",
  "Acima de R$ 50.000",
  "Prefiro receber a proposta primeiro",
] as const;

export const PAYMENT_METHOD_OPTIONS = [
  "À vista (PIX / transferência)",
  "Cartão parcelado",
  "Boleto / faturado para empresa",
  "A definir",
] as const;

export const DECISION_ROLE_OPTIONS = [
  "Eu decido sozinho(a)",
  "Eu decido junto com outra(s) pessoa(s)",
  "Eu levanto orçamentos, mas outra pessoa aprova",
  "Estou apenas pesquisando",
] as const;

export const OTHER_APPROVERS_OPTIONS = [
  "Ninguém, só eu",
  "Sócio / Proprietário",
  "Diretoria / Gerência",
  "Compras",
  "Marketing",
  "Financeiro",
  "Outro",
] as const;

export const FORMAL_HIRING_PROCESS_OPTIONS = [
  "Não, é direto",
  "Sim, precisa de cotação com mais de um fornecedor",
  "Sim, precisa de cadastro de fornecedor / contrato",
] as const;

export const DESIRED_DEADLINE_OPTIONS = [
  "Urgente — até 7 dias",
  "Em até 15 dias",
  "Em até 30 dias",
  "Entre 1 e 3 meses",
  "Sem data definida / projeto futuro",
] as const;

export const DEADLINE_REASON_OPTIONS = [
  "Inauguração / lançamento",
  "Início de contrato com cliente",
  "Evento ou campanha",
  "Chegada de veículos novos",
  "Nenhum motivo específico",
  "Outro",
] as const;

export const VEHICLE_AVAILABILITY_OPTIONS = [
  "Posso deixar a qualquer momento",
  "Só em fins de semana / fora do expediente",
  "Preciso agendar com antecedência (veículo em operação)",
  "Preciso de atendimento no meu local",
] as const;

export const DEFAULT_FORM_VALUES: QualificationFormValues = {
  fullName: "",
  company: "",
  role: "",
  whatsapp: "",
  email: "",
  segment: "",
  segmentOther: "",
  howDidYouHear: "",
  howDidYouHearOther: "",
  services: [],
  servicesOther: "",
  projectObjective: "",
  projectObjectiveOther: "",
  surfaceTypes: [],
  surfaceTypesOther: "",
  quantity: "",
  artworkStatus: "",
  projectDescription: "",
  importance: null,
  hasBudgetDefined: "",
  investmentRange: "",
  paymentMethod: "",
  decisionRole: "",
  otherApprovers: [],
  otherApproversOther: "",
  approverContact: "",
  formalHiringProcess: "",
  desiredDeadline: "",
  deadlineDate: "",
  deadlineReason: "",
  deadlineReasonOther: "",
  vehicleAvailability: "",
  contactAuthorization: false,
  websiteUrl: "",
};

export function projectInvolvesVehicle(surfaceTypes: string[]): boolean {
  return surfaceTypes.some((surface) => VEHICLE_SURFACE_OPTIONS.has(surface));
}

export function requiresApproverContact(
  decisionRole: string,
  otherApprovers: string[],
): boolean {
  if (
    decisionRole &&
    decisionRole !== "Eu decido sozinho(a)"
  ) {
    return true;
  }
  return otherApprovers.some((item) => item !== "Ninguém, só eu");
}
