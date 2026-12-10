export interface PlanInfo {
  id: string;
  name: string;
  maxPages: number | null; // null = unlimited
  maxMembers: number | null;
  dailyAiMessages: number | null; // null = unlimited
}

interface Plan {
  id: string;
  name: string;
  maxPages: number | null;
  maxMembers: number | null;
  dailyAiMessages: number | null;
}

const PLANS: Record<string, Plan> = {
  // Creazione pagine illimitata su tutti i piani (nessun limite maxPages).
  // Chat AI: 5 messaggi/giorno sullo Starter, illimitati sui piani a pagamento.
  starter: { id: "starter", name: "Starter", maxPages: null, maxMembers: 1, dailyAiMessages: 5 },
  pro: { id: "pro", name: "Pro", maxPages: null, maxMembers: 5, dailyAiMessages: null },
  team: { id: "team", name: "Business", maxPages: null, maxMembers: 10, dailyAiMessages: null },
  enterprise: {
    id: "enterprise",
    name: "Enterprise",
    maxPages: null,
    maxMembers: null,
    dailyAiMessages: null,
  },
};

// Stati Stripe che danno ancora diritto al piano (past_due = Stripe sta
// ritentando il pagamento). Status assente = piano assegnato a mano.
const PAID_STATUSES = new Set(["active", "trialing", "past_due"]);

export function getPlan(subscription: any): Plan {
  const status = subscription?.status;
  if (status && !PAID_STATUSES.has(String(status))) return PLANS.starter;
  const planId = String(subscription?.planId || "");
  if (planId.startsWith("enterprise")) return PLANS.enterprise;
  if (planId.startsWith("team")) return PLANS.team;
  if (planId.startsWith("pro")) return PLANS.pro;
  return PLANS.starter;
}