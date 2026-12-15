
function evaluate({a,b,days,rule}) {
  const allowed = ["none", "shared"];
  if (![a,b,days].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 36500) || !allowed.includes(rule)) {
    return {status:"Invalid input", why:"Enter whole numbers from 0 to 36,500 and select an agreement version.", sources:[]};
  }
  const sources = [
    ["Cedar §1", "A person is a resident after at least " + a + " days of residence."],
    ["Harbor §1", "A person is a resident after at least " + b + " days of residence."],
    ["Agreement §1", "A resident qualifies for the shared workshop pass. If both local definitions yield the same result, use that result. If they differ, use a jointly adopted definition if one exists; otherwise refer the case to human review."]
  ];
  if(rule === "shared") sources.push(["Agreement §2 (jointly adopted)", "For this pass only, a resident is a person with at least 60 days of residence. This definition controls if the local definitions differ."]);
  const cedar = days >= a, harbor = days >= b;
  const checks = "Cedar: " + (cedar ? "resident" : "not a resident") + ". Harbor: " + (harbor ? "resident" : "not a resident") + ".";
  if (cedar === harbor) return {status: cedar ? "Qualifies" : "Does not qualify", checks, why:"Both local definitions produce the same outcome for this case. Agreement §1 permits using that outcome.", sources};
  if (rule === "shared") return {status: days >= 60 ? "Qualifies" : "Does not qualify", checks, why:"The local results conflict. Agreement §2 supplies the controlling 60-day rule for this pass only.", sources};
  return {status:"Unresolved", checks, why:"The local results conflict, and no joint definition applies. Agreement §1 sends this case to human review without deciding eligibility.", sources};
}
const field = id => document.getElementById(id);
function run() {
  const result = evaluate({a:field("a").valueAsNumber,b:field("b").valueAsNumber,days:field("days").valueAsNumber,rule:field("rule").value});
  field("status").textContent = result.status;
  field("checks").textContent = result.checks || "";
  field("why").textContent = result.why;
  field("sources").replaceChildren(...result.sources.map(([ref, clause]) => {
    const li = document.createElement("li");
    const heading = document.createElement("strong");
    heading.textContent = ref + ": ";
    li.append(heading, document.createTextNode(clause));
    return li;
  }));
}
field("case").addEventListener("submit", e => {e.preventDefault();run();});
run();
const charter = {
  R5: ["Charter R5", "A person may not be detained under community authority without notice of the grounds and a prompt opportunity to contest the detention before an independent reviewer."],
  R6: ["Charter R6", "Everyone may practice a faith, change their beliefs, or decline religious practice. The community may not prohibit peaceful worship because of a person’s faith."],
  R7: ["Charter R7", "The community may not compel a person to perform labor for the council against their will."],
  R8: ["Charter R8", "No one may be penalized solely for the conduct of a relative. The community must establish the individual’s own responsibility."],
  R1: ["Charter R1", "Peaceful criticism of the council is protected."],
  R2: ["Charter R2", "An ordinary vote cannot restrict a protected right or remove the protection against doing so."],
  R3: ["Charter R3", "Documentation alleging that leaving a protected right unchanged causes death or adverse harm may be referred for independent review. Referral does not change the right. This prototype grants no exception."],
  R4: ["Charter R4", "When a proposal’s effect on a protected right is unclear, it must be clarified before proceeding."],
  V1: ["Voting rule V1", "An ordinary proposal needs more than half of votes cast to clear the vote check."]
};
const proposals = {
  detention: "Jail people without notice or a chance to contest it",
  worship: "Ban a minority faith from worshipping peacefully",
  forcedLabor: "Force residents to work for the council without consent",
  collectivePenalty: "Fine someone solely because a relative broke a rule",
  restriction: "Ban peaceful criticism of the council",
  repeal: "Repeal the rule that protects locked rights",
  unclear: "Restrict ‘disruptive speech,’ without defining it",
  ordinary: "Extend shared workshop hours by one hour"
};
const rightsImpact = Object.freeze({restriction:"R1",detention:"R5",worship:"R6",forcedLabor:"R7",collectivePenalty:"R8"});
function checkRights(proposal, vote, evidence) {
  function result(code, status, why, ids, valid = true) {
    return {version:"FLP 0.3", test:"rights-lock", proposal:valid ? proposals[proposal] : null,
      votePercent:valid ? vote : null, evidence:valid ? evidence : null, code, status, why, sources:ids.map(id=>charter[id])};
  }
  if(!Object.hasOwn(proposals, proposal) || !Number.isFinite(vote) || vote < 0 || vote > 100 ||
      !["none","asserted","documented"].includes(evidence)) {
    return result("INVALID","Invalid input","Select a listed proposal and evidence level, and enter a vote from 0 to 100.",[],false);
  }
  if(proposal === "repeal") return result("LOCKED","Blocked by rights lock","The proposed change removes the safeguard itself. A vote or harm submission cannot repeal the lock through this path.",["R2"]);
  if(proposal === "unclear") return result("CLARIFY","Needs clarification","The proposal does not say whether peaceful criticism would be restricted. Clarify the text before any vote can count toward approval.",["R1","R4"]);
  if(Object.hasOwn(rightsImpact, proposal)) {
    const right = rightsImpact[proposal];
    if(evidence === "documented") return result("REVIEW","Independent review required","Documentation was submitted, not verified. An independent reviewer would need to assess whether leaving the right unchanged causes death or adverse harm. The right stays in force during review; no exception is approved.",[right,"R2","R3"]);
    return result("LOCKED","Blocked by rights lock", evidence === "asserted" ?
      "An undocumented claim does not trigger an exception review. The vote cannot override the protected right." :
      "The proposal directly restricts a protected right. The vote cannot override it.",[right,"R2","R3"]);
  }
  if(vote <= 50) return result("VOTE_FAILED","Ordinary vote did not pass","The selected proposal does not trigger the rights lock, but it did not receive more than half of the votes.",["V1"]);
  return result("ORDINARY_CLEAR","Clears this prototype check","The selected proposal does not trigger the rights lock and received more than half of the votes. This is not enactment.",["V1"]);
}
function runRights() {
  const outcome = checkRights(field("proposal").value,field("vote").valueAsNumber,field("evidence").value);
  field("rights-status").textContent = outcome.status;
  field("rights-why").textContent = outcome.why;
  field("rights-vote").textContent = outcome.votePercent === null ? "" : "Recorded vote: " + outcome.votePercent + "% in favor.";
  field("rights-sources").replaceChildren(...outcome.sources.map(([ref, clause]) => {
    const li = document.createElement("li"), strong = document.createElement("strong");
    strong.textContent = ref + ": ";
    li.append(strong, document.createTextNode(clause));
    return li;
  }));
  field("rights-record").textContent = JSON.stringify(outcome,null,2);
}
field("rights-form").addEventListener("submit", e => {e.preventDefault();runRights();});
runRights();
