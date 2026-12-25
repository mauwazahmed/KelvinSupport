const assert = require("node:assert/strict");
const { DEFAULT_POLICY, classify, decide, replyFor } = require("./policy.js");

const ticket = { ticket: "SR-40087", status: "scheduled", visit_date: "2026-12-12", slot: "14:00-17:00" };
const statusMessage = { subject: "Status of my service request", body: "Could you share status of SR-40087?" };
const scheduledReply = replyFor(statusMessage, [ticket]);
assert.match(scheduledReply, /12 December/);
assert.match(scheduledReply, /14:00 to 17:00/);

const pii = { subject: "Warranty claim documents", body: "My Aadhaar number is 4521 8890 1234." };
assert.equal(classify(pii).category, "Warranty & documents");
assert.equal(decide(pii, DEFAULT_POLICY).mode, "Human review");
const fullyEnabled = Object.fromEntries(Object.entries(DEFAULT_POLICY).map(([cat, levels]) => [cat, Object.fromEntries(Object.keys(levels).map(level => [level, true]))]));
assert.equal(decide(pii, fullyEnabled).mode, "Human review");

const unsafe = { subject: "Burning smell", body: "The microwave smells of burning plastic. Is it safe?" };
assert.equal(decide(unsafe, DEFAULT_POLICY).reason, "Product safety concern");
console.log("policy tests passed");
