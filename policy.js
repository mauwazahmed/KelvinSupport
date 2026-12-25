// Local, deterministic policy engine for the inbox demo.
const PRIORITIES = ["low", "medium", "high"];
const CATEGORIES = [
  "Service status", "Scheduling", "Refunds", "Safety", "Complaints",
  "Warranty & documents", "Cancellation", "Billing & vendor",
  "Sales & partnerships", "Installation", "Other"
];

const DEFAULT_POLICY = Object.fromEntries(CATEGORIES.map(category => [category,
  Object.fromEntries(PRIORITIES.map(priority => [priority,
    category === "Service status" && priority !== "high"
  ]))
]));

function classify(message) {
  const text = `${message.subject || ""} ${message.body || ""}`.toLowerCase();
  let category = "Other";
  if (/aadhaar|aadhar|warranty claim|documents/.test(text)) category = "Warranty & documents";
  else if (/burning|smell|fire|smoke|electric shock|sparking/.test(text)) category = "Safety";
  else if (/consumer forum|rude|extra in cash|third visit|third mail|very disappointed|complaint/.test(text)) category = "Complaints";
  else if (/refund|returned|return(ed)? the|money back/.test(text)) category = "Refunds";
  else if (/cancel/.test(text)) category = "Cancellation";
  else if (/invoice|payment reminder|overdue|accounts,/.test(text)) category = "Billing & vendor";
  else if (/partnership|platform used by|show you how/.test(text)) category = "Sales & partnerships";
  else if (/installation|book installation/.test(text)) category = "Installation";
  else if (/technician|visit|when will my service|service happen|kab aayega|kab hoga|confirm(ed)? for tomorrow|service date/.test(text)) category = "Scheduling";
  else if (/status|update|sr-\d{4,}/.test(text)) category = "Service status";

  let priority = "low";
  if (["Safety", "Complaints"].includes(category)) priority = "high";
  else if (["Warranty & documents", "Cancellation", "Billing & vendor", "Refunds"].includes(category)) priority = "medium";
  if (/again|third|still nobody|third mail|consumer forum|cash|burning|disappointed|took the day off/.test(text)) priority = "high";
  return { category, priority };
}

function hardStop(message, classification) {
  const text = `${message.subject || ""} ${message.body || ""}`.toLowerCase();
  if (/aadhaar|aadhar|\b\d{4}[ -]\d{4}[ -]\d{4}\b/.test(text)) return "Sensitive identity information";
  if (classification.category === "Safety") return "Product safety concern";
  if (classification.category === "Complaints") return "Complaint or escalation";
  if (classification.category === "Cancellation") return "Account or service change";
  if (classification.category === "Billing & vendor") return "Payment or vendor request";
  if (/\bsr[- ]?\d{4,}\b/i.test(text) && !/\bsr[- ]?\d{5}\b/i.test(text)) return "Ticket ID may be incomplete";
  return "";
}

function decide(message, policy) {
  const classification = classify(message);
  const stop = hardStop(message, classification);
  const enabled = Boolean(policy?.[classification.category]?.[classification.priority]);
  return { ...classification, mode: !stop && enabled ? "Auto-send eligible" : "Human review",
    reason: stop || (enabled ? "Allowed by category and priority policy" : "Category and priority policy is off") };
}

function replyFor(message, tickets) {
  const c = classify(message);
  const text = `${message.subject || ""} ${message.body || ""}`;
  const match = text.match(/\bSR[- ]?(\d{5})\b/i);
  const ticketId = match ? `SR-${match[1]}` : "";
  const ticket = ticketId ? tickets.find(t => t.ticket === ticketId) : null;
  const date = ticket?.visit_date ? new Date(`${ticket.visit_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" }) : "";
  const slot = ticket?.slot ? ticket.slot.replace("-", " to ") : "";
  if (c.category === "Safety") return "Please keep the appliance unplugged and do not use it. We’re escalating this to our service team for urgent follow-up. If there is active smoke or fire, move away and contact local emergency services.";
  if (c.category === "Warranty & documents") return "We’ve received your message and will route it to our warranty team. Please avoid sending identity numbers by email; if verification is needed, we’ll provide a secure channel.";
  if (c.category === "Complaints") return "I’m sorry this has happened. We’ve flagged your message for a senior support review, including the details you shared, and the team will follow up with you.";
  if (c.category === "Cancellation") return "We’ve received your cancellation request and sent it to the service team to confirm the request and update the booking. We’ll follow up once it’s processed.";
  if (c.category === "Billing & vendor") return "Thanks for contacting us. We’ve routed this payment query to our accounts team for verification and follow-up.";
  if (c.category === "Refunds") return "Thanks for checking in. We’ll ask our returns team to verify the pickup and refund status, then follow up with an update. We can’t confirm a refund date from the information available here.";
  if (c.category === "Sales & partnerships") return "Thanks for reaching out. We’ve shared your message with the appropriate team. They’ll contact you if there’s a fit.";
  if (c.category === "Installation") return "Thanks for your interest. Please contact the retailer or Kelvin Home Appliances support with your product and purchase details so the team can confirm installation availability and booking steps.";
  if (ticket && ticket.status === "scheduled") return `Your service request ${ticketId} is scheduled for ${date}, ${slot}. Please reply if you need help with this booking.`;
  if (ticket && ticket.status === "awaiting_part") return `Your service request ${ticketId} is waiting for a part. A visit date is not available in the ticket record yet; we’ll follow up when scheduling is confirmed.`;
  if (ticket && ticket.status === "awaiting_documents") return `Your service request ${ticketId} is awaiting documents. The warranty team can confirm which items are still needed through a secure channel.`;
  if (ticket && ticket.status === "unassigned") return `Your service request ${ticketId} is open but does not yet have an assigned technician or visit time. We’ve asked the team to confirm the next step.`;
  if (ticket && ticket.status === "closed") return `The ticket record for ${ticketId} is marked closed. We’ve sent your message to the service team to review and follow up.`;
  if (ticketId) return `We couldn’t find a current ticket record for ${ticketId} in the supplied export. Our team will check and follow up.`;
  if (/refund/.test(text.toLowerCase())) return "Thanks for contacting us. Please share your order number so our returns team can check the refund status.";
  return "Thanks for contacting Kelvin Home Appliances. We’ve received your message and the support team will review it and follow up.";
}

const policyApi = { PRIORITIES, CATEGORIES, DEFAULT_POLICY, classify, hardStop, decide, replyFor };
if (typeof module !== "undefined") module.exports = policyApi;
if (typeof window !== "undefined") window.Policy = policyApi;
