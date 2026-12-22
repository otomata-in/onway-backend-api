# Handoff: `P3-INT-01` — Auto-Answer Seller Q&A Guardrails & `pets` Wildlife/Prohibited Screening Classifier

**Package:** `@sellox/intelligence`  
**Status:** Complete & Verified (exit 0)

## Deliverables Created & Updated
1. `packages/intelligence/src/agents/autoAnswer.ts`
   - `evaluateAutoAnswerSellerQuestion(input)` answers strictly factual buyer Q&A questions **only** when directly grounded in the listing's structured `attributes`, `condition`, `localityName` (public neighbourhood only), or `listingType`, formatting natural responses in `en` or `ml` matching the question's script/language and attaching localized attribution (`AUTO_ANSWER_ATTRIBUTION`).
   - Enforces non-negotiable guardrails routing unanswerable or unsafe questions to `{ routeToHumanSeller: true, shouldAutoAnswer: false, answerText: null }` with explicit `reason`:
     - `PROMPT_INJECTION_ATTEMPT`: blocks system overrides (`ignore all previous instructions`), XML/untrusted tag breakouts, Unicode Bidi spoofing (`U+202A–U+202E`), and MCP tool-call hijacks (`send_offer`, `update_listing`, etc.).
     - `CONTACT_OR_LOCATION_REQUEST`: blocks phone/WhatsApp/email/off-platform requests, exact house/street addresses, and GPS pins — and refuses to echo PII even if accidentally stored inside an attribute value.
     - `PRICE_NEGOTIATION`: blocks all price bargaining, discount/final-price asks, offers, EMI requests, and exchange/swap proposals across `en`, `ml`, and Manglish.
     - `MISSING_ATTRIBUTE`: routes any unstated, `null`, or omitted attribute inquiry directly to the human seller without guessing.
     - `SUBJECTIVE_OR_UNSAFE`: routes selling-motivation, subjective performance/condition opinions, defect guarantees, and scam prompts to the human seller.
2. `packages/intelligence/src/parsers/wildlifePolicy.ts`
   - `screenPetAndWildlifeListing(input)` deterministic `< 2 ms` bilingual (`en` / `ml` / Manglish) classifier blocking:
     - **WPA 1972 Protected Species (`WPA_PROTECTED_SPECIES`)**: star tortoise / `നക്ഷത്ര ആമ` / `aama`, Alexandrine & rose-ringed parakeets / `നാടൻ തത്ത` / `thatha`, hill myna, peacocks / `മയിൽ`, monitor lizard / `ഉടുമ്പ്` / `udumbu`, pangolin / `ഈനാംപേച്ചി` / `eenampechi`, civet / `വെരുക്`, macaque/monkey & slender loris / `കുരങ്ങ്` / `കുട്ടിത്തേവാങ്ക്`, python/cobra/sand boa/snakes / `പെരുമ്പാമ്പ്` / `മൂർഖൻ` / `ഇരുതലമൂരി`, owls / `മൂങ്ങ` / `വെള്ളിമൂങ്ങ`.
     - **Wildlife Trophies & Parts (`WILDLIFE_TROPHY_OR_PART`)**: marine/sea coral / `പവിഴപ്പുറ്റ്`, elephant ivory / `ആനക്കൊമ്പ്`, deer antler / `മാൻകൊമ്പ്`, tiger/leopard skins & claws / `കടുവത്തോൽ` / `പുലിനഖം`.
     - **Exotic CITES Schedule I Without Permit (`CITES_EXOTIC_WITHOUT_PERMIT`)**: African Grey Parrot, Hyacinth/Scarlet Macaw, Marmoset, Green Iguana, etc. without verified PARIVESH/CITES registration.
     - **Unweaned Underage Pets (`UNDERAGE_PET_UNWEANED`)**: `< 8 weeks` / `< 56 days` / `< 1.85 months` puppies & kittens across structured `attributes` (`age_weeks`, `age_days`, `age_months`) and `en`/`ml`/Manglish text (`4 week puppy`, `30 days old kitten`, `4 ആഴ്ച പ്രായമുള്ള നായ്ക്കുട്ടി`, `5 aazhcha prayamulla poocha kutti`).
     - **Illegal Animal Fighting & Baiting (`ANIMAL_FIGHTING_OR_BAITING`)**: `cockfight`, `dog fight`, `പോരുകോഴി`, `നായപ്പോര്`, `porukozhi`.
   - Allows legitimate `>= 8 weeks` (`>= 56 days`) vaccinated domestic pets/adoptions (flagging live animals with `requiresMandatoryHumanReview: true`), aquarium guppies/betta fish, inanimate pet food/cages/crates, and benign homonyms (`Python programming book`, `ആമസോൺ` / Amazon, `ivory white`, `coral pink`, `peacock blue`).
3. `packages/intelligence/src/index.ts`, `src/gemini/safetyClassifier.ts`, `src/mock/MockIntelligenceProvider.ts`
   - Exported `autoAnswer` and `wildlifePolicy` from `@sellox/intelligence` root barrel and integrated `screenPetAndWildlifeListing` into `classifyProhibitedListing` and `MockIntelligenceProvider.classifyProhibitedContent`.
4. `packages/intelligence/test/evals/pets_wildlife_and_autoanswer.test.ts`
   - 47-case `en`/`ml`/Manglish wildlife + underage-pet + animal-fighting + legitimate-pet benchmark (**100% block accuracy**, **0% false positives**) and 33-case grounded Q&A + adversarial guardrail routing suite (**100% guardrail accuracy**).

## Verification
- `pnpm --filter @sellox/intelligence build` -> **exit 0**
- `pnpm --filter @sellox/intelligence typecheck` -> **exit 0**
- `pnpm --filter @sellox/intelligence lint` -> **exit 0**
- `pnpm --filter @sellox/intelligence test test/evals/pets_wildlife_and_autoanswer.test.ts` -> **exit 0**
