# How the rules map to code

Every rule from the plan lives in the pure engine (`src/engine/`), driven by the
config object (`src/config/defaultConfig.ts`). The UI only reads results. Below,
each rule is linked to its function and the reference figures the tests assert.

## Config — the single source of truth

`src/config/defaultConfig.ts` → `DEFAULT_CONFIG`. All thresholds (living budget,
tier cutoffs, waterfall amounts, gate minimums, business defaults) come from here.
Onboarding presets (`PRESET_MODES`) pick each goal's variant (full / lean / alt).

---

## 1. Weekly waterfall — `allocateWeek(income, config, state)`

File: `src/engine/allocateWeek.ts`

Order: **living → emergency (per tier, capped at target) → priority goal →
buffer** (windfall only). Tier is decided by `determineTier` (`src/engine/income.ts`):
`< 600` defensive, `600–900` normal, `> 900` windfall.

Reference examples (emergency far below target), locked by
`allocateWeek.test.ts`:

| Income | Tier      | living | emergency | priority | buffer |
| ------ | --------- | ------ | --------- | -------- | ------ |
| 500    | defensive | 75     | 35        | 390      | 0      |
| 650    | normal    | 75     | 75        | 500      | 0      |
| 800    | normal    | 75     | 75        | 650      | 0      |
| 1,100  | windfall  | 75     | 100       | 700      | 225    |

The emergency contribution is capped so the fund never overshoots its target; the
overflow is redirected to the priority goal.

---

## 2. Scenario simulator — `scenarioSimulator(avg, weeks, selection, config)`

File: `src/engine/scenarioSimulator.ts`

- **capacity** = `(avg − living) × weeks`
- **goalsNeed** = Σ selected goal targets **+ emergency top-up** (`target − current`)
- **requiredWeekly** = `ceil(goalsNeed / weeks + living)` (round up — you must clear
  at least this each week)
- **verdict**: `capacity ≥ need` → **AGGRESSIVE_OK**; else shortfall ≤ downsize
  headroom → **TIGHT**; else **DELAY_OR_DOWNSIZE**. Headroom is what downsizing the
  selected goals frees (apartment full→lean = 500, car full→alt = 3,000).

Reference figures (21 weeks, living 75, emergency 500→2,000), locked by
`scenarioSimulator.test.ts`:

| Plan               | goalsNeed | totalNeed | requiredWeekly |
| ------------------ | --------- | --------- | -------------- |
| Full (car 11k)     | 15,760    | 17,335    | 826            |
| Balanced (car 8k)  | 12,760    | 14,335    | 683            |

| avg | capacity | surplus | verdict            |
| --- | -------- | ------- | ------------------ |
| 800 | 15,225   | −535    | TIGHT              |
| 650 | 12,075   | −3,685  | DELAY_OR_DOWNSIZE  |
| 950 | 18,375   | +2,615  | AGGRESSIVE_OK      |

`15,760 = apartment 1,260 + business 2,000 + car 11,000 + emergency top-up 1,500`.

---

## 3. Checkpoints — `checkpointEvaluator(week, data, config)`

File: `src/engine/checkpointEvaluator.ts` · dates in `checkpointDates.ts`

| Week | Criteria                                                                              |
| ---- | ------------------------------------------------------------------------------------- |
| 4    | apartment ≥ 50% of target; emergency > 500                                             |
| 8    | apartment funded/secured; emergency ≥ 1,000; business ≥ 50%                            |
| 12   | business launched; emergency ≥ 1,500; car fund > 0; ≥ 4 weeks of business logs         |
| 16   | car fund ≥ 6,500 → **December path**, else **April path**                             |
| 21   | full car gate (below)                                                                  |

Status roll-up: all pass → **PASS**, none pass → **FAIL**, otherwise **AT_RISK**.
Each non-pass carries plain-language remediation text. Covered by
`checkpointEvaluator.test.ts` with passing and failing samples for every week.

---

## 4. Car gate — `carGate(state, config)`

File: `src/engine/carGate.ts`

All five must pass: emergency ≥ 2,000 · business launched · car fund ≥ its active
target (price + 1,000 buffer) · 4-week avg income ≥ 750 · manual attestation
("business not draining personal cash"). Recommends the December path once the car
fund reaches 6,500. Combinations covered by `carGate.test.ts`.

---

## 5. Business math — `businessMath(sales, spend, config)`

File: `src/engine/businessMath.ts`

- gross profit/cup = `price − variableCost` (defaults: `2.0 − 0.8 = 1.2`)
- break-even cups = `invested / profitPerCup` → `2,000 / 1.2 ≈ 1,666.67`
- projected weekly profit = `profitPerCup × cupsPerDay × daysPerWeek = 300`
- spoilage % = `(made − sold) / made`
- capture rate = `cupsPerDay / campusPopulation ≈ 0.0033`
- stop-loss flag once spend ≥ cap

Covered by `businessMath.test.ts`.

---

## Live derivation — `deriveState(raw)`

File: `src/store/selectors.ts`

The store keeps only source-of-truth records (weeks, goal ledgers, business logs,
config). `deriveState` recomputes every aggregate — goal `saved`, emergency
balance, active priority goal (apartment → business → car auto-advance), 4-week
average, tier, runway, car gate, and all checkpoints — on each read. This is what
makes "edit a past week → everything recomputes" hold (§11), verified in
`store/__tests__/selectors.test.ts`.
