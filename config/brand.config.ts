export const brandConfig = {
  clientKey: "casa-do-adesivo",
  brandName: "CASA DO ADESIVO",
  partnerName: "Em Foco",
  displayName: "Casa do Adesivo / Em Foco",
  formId: "casa-do-adesivo-qualificacao",
  formName: "Formulário de Qualificação Comercial",
  formVersion: "1.0.0",
  authorizationTermVersion: "2026-12-v1",
  colors: {
    primaryBlack: "#111111",
    secondaryBlack: "#181818",
    darkGray: "#292929",
    lightGray: "#F5F5F5",
    white: "#FFFFFF",
    metallicGray: "#A3A3A3",
    successGreen: "#16A34A",
    errorRed: "#DC2626",
  },
  typography: {
    heading: "Montserrat",
    body: "Inter",
  },
  hero: {
    headline: "Transforme sua ideia em um projeto de impacto.",
    description:
      "Conte um pouco sobre o que você precisa. Nossa equipe irá analisar suas informações e preparar uma proposta personalizada para o seu projeto.",
    highlights: [
      "Preenchimento rápido",
      "Proposta personalizada",
      "Atendimento especializado",
    ],
    highlightsLine:
      "Preenchimento rápido • Proposta personalizada • Atendimento especializado",
  },
  confirmation: {
    title: "Recebemos sua solicitação!",
    description:
      "Obrigado por compartilhar os detalhes do seu projeto. Nossa equipe irá analisar suas informações e entrar em contato para preparar uma proposta personalizada.",
    nextSteps: [
      "Nossa equipe técnica analisa o escopo, superfície e prazo do seu projeto.",
      "Entramos em contato pelo WhatsApp ou e-mail informado para alinhar detalhes de arte ou medidas.",
      "Apresentamos uma proposta comercial personalizada para aprovação.",
    ],
    whatsappCtaLabel: "Conversar pelo WhatsApp",
    returnHomeLabel: "Retornar ao início",
  },
  authorizationText:
    "Autorizo a Casa do Adesivo / Em Foco a entrar em contato pelos dados informados para atendimento da minha solicitação e elaboração de proposta.",
  submitButtonLabel: "Solicitar minha proposta",
  whatsappMessageTemplate:
    "Olá! Acabei de enviar o formulário de qualificação da Casa do Adesivo (Protocolo: {protocol}) e gostaria de conversar sobre meu projeto.",
} as const;

export function getPublicBrandEnv() {
  return {
    whatsappNumber: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(
      /\D/g,
      "",
    ),
    privacyPolicyUrl:
      process.env.NEXT_PUBLIC_PRIVACY_POLICY_URL?.trim() || "/privacidade",
  };
}
