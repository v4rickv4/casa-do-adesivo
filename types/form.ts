export type StepId =
  | "contact"
  | "need"
  | "investment"
  | "decision"
  | "deadline";

export interface StepDefinition {
  number: 1 | 2 | 3 | 4 | 5;
  id: StepId;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export interface QualificationFormValues {
  // Step 1 — Seus dados
  fullName: string;
  company: string;
  role: string;
  whatsapp: string;
  email: string;
  segment: string;
  segmentOther: string;
  howDidYouHear: string;
  howDidYouHearOther: string;

  // Step 2 — Sua necessidade
  services: string[];
  servicesOther: string;
  projectObjective: string;
  projectObjectiveOther: string;
  surfaceTypes: string[];
  surfaceTypesOther: string;
  quantity: string;
  artworkStatus: string;
  projectDescription: string;
  importance: number | null;

  // Step 3 — Investimento
  hasBudgetDefined: string;
  investmentRange: string;
  paymentMethod: string;

  // Step 4 — Decisão
  decisionRole: string;
  otherApprovers: string[];
  otherApproversOther: string;
  approverContact: string;
  formalHiringProcess: string;

  // Step 5 — Prazo e finalização
  desiredDeadline: string;
  deadlineDate: string;
  deadlineReason: string;
  deadlineReasonOther: string;
  vehicleAvailability: string;
  contactAuthorization: boolean;

  // Anti-spam / Submission metadata
  websiteUrl: string; // Honeypot field
}

export interface SubmissionMetadata {
  submissionId: string;
  eventId: string;
  submittedAt: string;
  authorizationAt: string;
  authorizationTermVersion: string;
  formVersion: string;
  turnstileToken?: string;
  recoveryToken?: string;
}

export interface LeadSubmissionPayload {
  form: QualificationFormValues;
  tracking: import("./tracking").AttributionSnapshot;
  meta: SubmissionMetadata;
}

export interface LeadSubmissionResponse {
  success: boolean;
  mode: "production" | "development_mock";
  protocol: string;
  clientName: string;
  submissionId: string;
  eventId: string;
  recovered: boolean;
  noteCreated: boolean;
  warning?: string;
  nextSteps: string[];
}

export interface LeadSubmissionErrorResponse {
  success: false;
  code: string;
  message: string;
  recoveryToken?: string;
  fieldErrors?: Record<string, string[]>;
}
