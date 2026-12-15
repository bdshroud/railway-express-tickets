# Design Prompts — Railway Ticket Booking System

**Version:** Design Prompts v1.0  
**Status:** Working prompt playbook derived from the approved v2 baseline  
**Sources:** `AGENTS.md`, `docs/product/PRODUCT_DISCOVERY.md`, `docs/requirements/SRS.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md`, `docs/design/USER_FLOWS.md`, `docs/design/SCREEN_SPECIFICATIONS.md`, `docs/architecture/SYSTEM_ARCHITECTURE.md`, `docs/architecture/ADR/ADR-0002-stack.md`, `docs/api/API_DESIGN.md`, `docs/database/TRANSACTION_STRATEGY.md`  
**Scope note:** These prompts produce design artifacts only. They do not authorize application code, new dependencies, architecture changes, or destructive operations. Read only the docs relevant to each step; cite them by path or ID instead of copying their details. If a rule is deferred or unresolved, mark it as out of scope and ask for a decision instead of inventing behavior.

## How to use

1. Run the prompts in order; each step uses the previous step’s output.
2. Keep outputs concise: short tables, bullets, wireframes, and decision notes.
3. Do not implement code. If implementation is later requested, require an approved acceptance-criteria mapping and focused tests.
4. Stop and ask for approval before changing architecture, adding dependencies or framework setup, or performing destructive operations.

---

## Step 1 — Lock scope and source of truth

**Prompt**

```text
You are designing the client experience for the Railway Ticket Booking System. Read only AGENTS.md, PRODUCT_DISCOVERY.md sections 1–4, SRS.md sections 1–5, USER_FLOWS.md section 1, and SCREEN_SPECIFICATIONS.md section 1.

Return a concise design constraint brief with:
- product goal and primary user
- in-scope audiences and access states
- in-scope screen inventory by ID
- core MVP rules that directly affect UI
- explicit out-of-scope/deferred areas
- citations to doc paths, FR/BINV/SCR/FLOW IDs

Do not propose features, screens, copy, architecture, or implementation. If a detail is deferred, list it under open constraints.
```

**Expected output:** Constraint brief + open constraints list.

---

## Step 2 — Choose a distinctive visual direction

**Prompt**

```text
Using PRODUCT_DISCOVERY.md personas and core rules, ADR-0002-stack.md, and the approved SRS constraints, propose two distinct visual directions for this product.

Each direction must include:
- a short name and one-sentence rationale grounded in passenger rail booking, not generic SaaS
- a 4–6 color token palette with named hex values
- one or two typeface roles; typefaces are proposals only, not installed dependencies
- a layout concept in one sentence plus a small ASCII wireframe for search entry
- one memorable visual element
- what you deliberately avoided

Then critique both directions against generic UI defaults and recommend one. Say what you changed after critique. Do not add dependencies or write code.
```

**Expected output:** Two direction options, critique, recommended direction, token proposal.

---

## Step 3 — Define information architecture and role boundaries

**Prompt**

```text
Using SCREEN_SPECIFICATIONS.md sections 1–2, USER_FLOWS.md sections 1 and 10–11, and SRS.md sections 2 and 3.7, turn the approved screen inventory into a concise information architecture.

Return:
- a sitemap grouped by public, passenger, staff, and admin areas
- a role/access table using SCR IDs and SRS PERM/BINV IDs
- entry and exit points for each major area
- explicit note that SCR-012 is a state, not a dedicated MVP screen
- any access question that should be escalated

Do not create new screens, endpoints, roles, or permissions.
```

**Expected output:** IA map + role/access table + escalation list.

---

## Step 4 — Storyboard the approved journeys

**Prompt**

```text
Using USER_FLOWS.md, storyboard these flows: FLOW-AUTH-01, FLOW-SRCH-01, FLOW-TRAIN-01, FLOW-PAX-01, FLOW-BOOK-01, FLOW-REFUND-01, FLOW-HIST-01, and FLOW-ADMIN-01.

For each step, return a compact table with:
- user action
- system response
- SCR ID
- data shown
- permission or business rule applied
- next state

Reference docs by ID. Do not define behavior for deferred flows or add recovery paths that are not approved.
```

**Expected output:** Eight concise journey tables.

---

## Step 5 — Design passenger screens

**Prompt**

```text
Using the recommended visual direction from Step 2 and SCREEN_SPECIFICATIONS.md sections 2–3, produce low-fidelity designs for SCR-001 through SCR-011.

For each screen, return:
- desktop and mobile ASCII wireframes
- primary task and primary action
- information hierarchy
- required data fields by reference to the screen spec
- advisory/availability treatment where relevant
- states that must not be shown, such as hold, seat selection, class, cancellation, refund workflow, or waitlist

For SCR-009, say that the exact approved message must be copied from the approved source and must not be paraphrased. Do not write final copy yet.
```

**Expected output:** Compact wireframes and design notes for passenger screens.

---

## Step 6 — Design staff and admin screens

**Prompt**

```text
Using SCREEN_SPECIFICATIONS.md section 4, USER_FLOWS.md section 10, SRS.md sections 2 and 3.7, and BUSINESS_RULES.md, produce low-fidelity designs for SCR-013 through SCR-017.

For each screen, return:
- desktop ASCII wireframe
- role availability
- primary action
- required data by reference to the screen spec
- visible read-only or disabled treatment where capability is denied
- capacity treatment that preserves fixed capacity at 100
- explicit absence of staff-created/amended bookings and refund exception tracking

Do not add admin bootstrap, exception queues, audit views, or capacity editing.
```

**Expected output:** Wireframes and role-aware notes for staff/admin screens.

---

## Step 7 — Catalog states and edge cases

**Prompt**

```text
Using SRS.md sections 5.1–5.3, SCREEN_SPECIFICATIONS.md error/deferred sections, and USER_FLOWS.md section 11, create a UI state catalog.

Return a table with:
- state ID or source ID
- trigger
- screen affected
- visible outcome
- allowed user action
- forbidden action
- approved/deferred status

Include only approved states. For deferred states, write "deferred — no UI behavior defined" and cite the source. Do not invent no-result, payment failure, empty-history, email-failure, duplicate-submission, or refund-tracking screens.
```

**Expected output:** Approved state catalog + deferred-state list.

---

## Step 8 — Define the component system

**Prompt**

```text
Using ADR-0002-stack.md and the wireframes from Steps 5–6, define a component inventory that can be implemented with the approved Next.js, TypeScript, Tailwind CSS, and shadcn stack.

For each component, return:
- name and purpose
- anatomy
- states and variants
- accessibility behavior
- data fields it displays
- shadcn mapping, if practical

Cover only components needed by approved screens. Do not specify a new component library, package, or custom framework feature. If a requirement cannot be satisfied with the approved stack, stop and ask for approval.
```

**Expected output:** Component inventory + approved-stack mapping.

---

## Step 9 — Draft approved microcopy only

**Prompt**

```text
Using SCREEN_SPECIFICATIONS.md, USER_FLOWS.md, SRS.md, and ACCEPTANCE_CRITERIA.md, draft concise microcopy for approved screens only.

Rules:
- use plain, active, sentence-case language
- name actions by what they do
- use approved product terms from the docs
- copy the exact paid-but-unconfirmed notice from the approved source; do not paraphrase it
- do not write copy for deferred states
- map each message to an SCR/FLOW/AC or mark it as neutral interface labeling

Do not create new product rules or promises.
```

**Expected output:** Screen-level copy table with citations.

---

## Step 10 — Add responsive and quality checks

**Prompt**

```text
Review the design artifacts from Steps 2–9 for responsive layout and baseline interaction quality.

Do not invent approved NFR targets; SRS.md defers formal accessibility and device targets under AMB-011. Instead, return a quality checklist covering:
- mobile and desktop layout behavior
- keyboard focus
- color contrast
- reduced motion
- readable line length
- visible state changes after user action
- no decorative motion that competes with the primary task

Mark each item as design-quality guidance, not an approved product requirement. Flag any item that would require a new dependency or approved NFR decision.
```

**Expected output:** Responsive/quality checklist + escalation notes.

---

## Step 11 — Run a correctness and boundary review

**Prompt**

```text
Review all design artifacts against AGENTS.md, BUSINESS_RULES.md, SYSTEM_ARCHITECTURE.md, API_DESIGN.md, and TRANSACTION_STRATEGY.md.

Return a pass/fail table with citations for:
- passenger/operator/admin boundaries preserved
- frontend/backend separation preserved
- domain module boundaries unaffected
- MongoDB is the availability source of truth; UI availability is advisory
- no hold, cache, Redis, or background-job behavior shown
- no direct card collection in the UI
- booking confirmation and payment idempotency not weakened by UI copy or flow
- roles and identity decisions remain server-owned
- exact refund notice preserved
- MVP exclusions remain absent
- no new dependency or architecture change introduced

For every failure, propose the smallest design-only correction.
```

**Expected output:** Correctness review + design-only fixes.

---

## Step 12 — Produce the implementation handoff

**Prompt**

```text
Create a concise implementation handoff from the approved design artifacts.

Return:
- final design direction
- screen-by-screen artifact index
- SCR → FLOW → AC mapping using ACCEPTANCE_CRITERIA.md
- required focused tests for each implemented screen or flow
- open decisions or ambiguities to escalate
- explicit out-of-scope list
- confirmation that no application code was generated

If any feature has no approved acceptance criterion, do not invent one; ask for approval. Note that TEST_STRATEGY.md is missing and task T-028 owns it.
```

**Expected output:** Handoff packet with acceptance-criteria and test requirements.

---

## Final deliverable checklist

- [ ] Scope and source-of-truth brief
- [ ] Visual direction with token proposal
- [ ] IA and role/access table
- [ ] Journey storyboards
- [ ] Passenger wireframes
- [ ] Staff/admin wireframes
- [ ] State and edge-case catalog
- [ ] Component inventory
- [ ] Approved microcopy
- [ ] Responsive/quality checklist
- [ ] Correctness and boundary review
- [ ] Handoff with acceptance-criteria and test mapping
