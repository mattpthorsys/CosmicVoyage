# Xenobiology: Playing And Extending Version One

Cosmic Voyage now has a bounded discovery, observation, sampling and research
loop. It is an addition to ordinary surface travel, not a separate world mode.

The science log, habitat and individual variation, analysis/tissue requests,
and mission reference highlighting passed automated and browser verification.
Contracts emphasize their reference organisms, acquired matching traits are
highlighted, and confirmed feasible contacts receive a field marker. Automated
depots do not issue scientific requests. Long-session balance and enjoyment
still need personal playtesting.
See [the expansion verification handoff](xenobiology-expansion-verification.md)
for a personal playthrough and the automated/browser checks.

The subsequent native-family, inherited anatomy, readable activity/defence and
comparative-research additions also passed automated and browser verification.
Their checkpoints, verification results and personal expedition are in
[the native expansion handoff](xenobiology-native-expansion.md).

Survey previews, evidence comparisons, reinforced coverings and the
pressure-preservation expedition are implemented and covered by current
automated regressions. See [the survey expansion guide](xenobiology-survey-expansion.md)
and the [recorded verification scope](ai-guide/testing.md#recorded-verification).

Habitat-directed feeding/shelter trips, persistent witnessed behaviour and finite
observation-only surveys passed automated and browser verification. See
[the field-research guide](xenobiology-behaviour-research.md) for controls,
personal checkpoints and payment rules.

Finite viable propagules from sessile mats are implemented and covered by
automated and recorded browser checks. Analyse an unharmed mat, approach it and use `I` Cargo to harvest
its dormant buds while leaving the parent intact. See
[the reproductive-material guide](xenobiology-propagules.md) for the contract,
preservation limits, distinct demand and personal expedition.

## First Expedition

1. Visit the colony in the guaranteed starting hub, one cell east of the new
   voyage's starting position. Complete terraformed colonies provide a managed,
   already-catalogued biosphere for learning the instruments. Native life is
   occasional, not guaranteed, on suitable liquid-water worlds.
2. Enter orbit around the colony. The scan summary indicates biological
   signatures. `D` opens the planetary dossier, including habitat coordinates
   once terrain preparation finishes.
3. Press `B` to select an accessible habitat on the landing map. Repeated `B`
   cycles habitats. If coordinates are still preparing, wait and press it again.
   `Enter` lands at the selected coordinate.
   Previews show physical terrain and locally acquired record counts, not
   unobserved species. The dossier distinguishes visited/unvisited habitats
   and gives planetary mean conditions for expedition preparation.
4. In landed ship operations, select Terrain Vehicle, then Disembark. Press `B`
   or choose **Life** to investigate the habitat. Entry requires a deployed,
   serviceable rover within one regional cell of the habitat.
5. Observe and analyse contacts before deciding which specimens justify capture.
   Unknown native species generally offer much more scientific value than
   familiar managed organisms.

## Habitat Communities

Prepared land sites are classified from numeric relief and nearby verified
liquid-water coverage, not their display colour. Water margins support producer
patches, grazers and detritus consumers; sheltered ground has substrate colonies
and shelter-associated consumers; exposed ground has sparser producers and
foragers. Rocky water margins add attached fans and crevice detritivores;
elevated exposed substrate adds compact rosettes and small detritus consumers.
These are coarse habitat priors, not a rainfall or ecosystem model. Elevation
is relative numeric terrain relief, not a metre-resolution climate calculation.
Metre-scale moist/open/sheltered patches are a local procedural interpretation
of the region. They retain its terrain palette and affect placement; outcrops
still use the existing passability rules.

New profiled fields contain approximately four to eight organisms from two or three
relevant taxa rather than the same ten-contact distribution at every site.
Small aerobic grazers on water margins form loose groups. A nearby member
sensing the rover can trigger local coordinated withdrawal; after a short
disturbance interval, separated members can regroup. This is a bounded local
response, not global communication, hunger or reproduction. Most life remains
nonaggressive. Behaviour still advances only through successful actions.

Previously visited fields retain their saved composition and state. Their older
layout is not regenerated, and captured organisms do not return on reentry.

New native biospheres draw from three to five related structural groups, each
with two habitat specialisations. Related forms share symmetry, covering,
sensory plan, pigment and limb arrangement. Oxygen availability, gravity and
temperature constrain mobile mass; low-oxygen communities are small and lack
large aerobic predators. These are explicit conservative gameplay priors, not
a predictive model of alien evolution. Introduced colony taxa remain familiar.

## Field Controls

| Key           | Action                                                  |
| ------------- | ------------------------------------------------------- |
| Arrows        | One local rover step; cells represent approximately 5 m |
| Tab           | Cycle visible contacts                                  |
| V             | Observe the selected organism                           |
| A             | Detailed biochemical analysis within 25 m               |
| Enter / Space | Select an action in the bottom command bar              |
| T             | Prepare the variable-power stunner                      |
| S             | Take a tissue sample                                    |
| C             | Collect the selected nearby organism                    |
| K             | Prepare a confirmed lethal shot                         |
| W             | Watch activity for ten local seconds                     |
| D             | Scrollable dossier for the selected species             |
| N             | Personal species/evidence record                        |
| I             | Rover cargo manifest                                    |
| O             | Ship Operations through the rover link                   |
| L             | Launch at field entry if ship is parked at the habitat   |
| X             | Shipboard science log and recorded return sites          |
| Escape        | Close a panel, or withdraw near the entry at X16 Y21    |

The bottom menu includes Observe, Analyse, Stun, Sample, Collect, Shoot,
Watch, Dossier, Species, Cargo, Missions, Science log and Withdraw. Left/Right (or Up/Down) select;
Enter executes. Buttons also work directly with the mouse or their hotkeys.
Escape leaves menu selection and restores driving.

If the ship is parked at the habitat's regional coordinates, return to the local
entry at X16 Y21 and use **L Launch** directly from the field view. The rover
auto-embarks, transferring cargo into available ship storage and retaining
overflow specimens aboard the rover.

The close field view retains the habitat's regional terrain colour. Tiny
four-colour silhouettes distinguish the rover, mobile organisms and sessile
colonies. A telemetry panel shows rover integrity, fuel, actual crew health,
cargo percentage/volume and a short evidence-limited contact description.
On narrow displays the telemetry sits below the terrain instead of beside it.
Ten constrained external forms include mats, fans, rosettes, walkers, tripods,
radial creepers and low substrate crawlers. Dossiers and sprites share the
same anatomy traits. Small individuals use more compact silhouettes while
all sprites retain a stable six-by-four footprint and at most four colours.

In stun preparation, Left/Right choose low, standard or high dose. The display
updates incapacitation and mortality estimates before Enter fires. Escape
cancels. Shooting is lethal and requires an additional confirmation.

In dossiers, Up/Down and Page Up/Page Down scroll. The terminal writes quickly;
any fresh key completes an unfinished reveal without also executing another
action. Escape then returns to the field.

## Evidence And Collection

Biological contracts show a blue reference description near the start of the
Missions/Research detail area and in `J`. The office supplies body organisation,
external form, locomotion and ecology for recognising the requested species.
Observed matching traits are bright green in the biosensor, stunner readout and
`D` dossier. Preliminary similarities show an amber possible-reference message;
they do not establish identity or reveal unobserved physiology.

Once observation establishes identity, a small green `+` beside an organism
marks an outstanding accepted request it can satisfy at this habitat. Cyan
brackets continue to identify the selected contact. A dead live-reference
target, insufficient quality, an already sampled tissue source, or incompatible
handling/stasis does not receive the marker; the dossier explains the condition.
Analysis targets need no stasis. A fulfilled request stops marking additional
organisms. The marker identifies a suitable contribution; cargo volume and
available live slots still govern actual collection.

Contacts begin unresolved. Observations beyond 40 m provide only preliminary
evidence; observations within 40 m establish a catalogue match. Close analysis
or physical sampling reveals the fuller biological description.

Scanner classifications distinguish unresolved catalogue matches, unknown
species, known species not personally collected, personal collections and
species that science has adequately sampled. The scanner quotes observational
data, tissue, dead specimens and live specimens once identification is reliable
enough. Actual quality and prior submissions affect those estimates.

Physical sampling requires approach within 7.5 m. A tissue sample uses a small
sealed container and needs no stasis. A mobile organism must be incapacitated
for whole live collection, except for benign organisms no larger than 0.5 m
and 5 kg. Sessile organisms can be collected directly. Dead
organisms can provide intact remains. Each individual supplies at most one
tissue sample and one whole specimen: revisiting or reloading does not recreate
it.

To pick up an organism, drive next to it (small benign organisms can share the
rover's cell), press `I` for Cargo, select **Collect selected organism** or
**Collect nearby organism**, and press Enter. The sealed specimen then appears
in that same manifest. `C` is a shortcut for the selected contact. Large mobile
organisms must first be stunned; incompatible stasis, a full hold or exhausted
live slots refuse collection without advancing time or removing the organism.

New individuals have persistent small, typical or large mass scales. This is
ordinary within-species size variation, not a claimed juvenile/adult life stage.
Estimated mass, length, stun response, damage, handling and whole-specimen cargo
volume use that same scale. The rover handles whole organisms up to 80 kg;
tissue from a larger individual remains collectible. Size never grants a new
species identity or resets scientific novelty. Older fields keep their original
individual sizes. Try an unvisited habitat or a new voyage to see new variation.

Native silica/mineral-covered organisms can also carry a persistent reinforced
covering. Observation reveals the form; a restrained ridge highlight distinguishes
the sprite. Reinforcement modestly increases mass and armour, so the same measured
profile governs stun estimates, handling and cargo. It does not establish a new
species, a genetic adaptation or an automatic rarity premium.

Containers use ordinary cargo volume, cannot be split into commodity quantities,
and appear in ship/rover manifests. Disposal requires confirmation and is
irreversible. Docking transfers whole containers that fit; overflow remains in
the stowed rover. Ordinary commodity sales do not sell biological containers.

## Science Log

Press `X` from travel, orbit, a deployed field or a safe operations menu. It is
also available in Ship Operations, the rover action menu and station Research.
The log pauses time, writes in the shared terminal style and shows only acquired
evidence. Any key completes an unfinished text reveal before taking action.

- Left/Right or Tab selects a species; Up/Down and Page Up/Page Down scroll.
- `S` cycles All, Novel, Pending data and Aboard filters.
- `B` cycles this species' recorded habitats, including separate colony origins.
- `Enter`, while orbiting the recorded planet or its parent, selects its exact
  landing site. A later Enter confirms landing; the log never teleports or lands.
- Escape returns to the parent interface; `X` also closes the log.
- `C` toggles recorded species comparisons. Left/Right changes the primary
  species; Tab changes the observed counterpart. Missing traits remain unresolved.

Comparisons highlight acquired structural similarities and differences. Possible
affinity is qualitative: convergence remains possible, and hidden family labels
are never exposed as established ancestry. No specimen, time or scientific demand
is consumed while comparing records.

Each entry includes hyperspace coordinates/contact slot, body and habitat X/Y,
personal collection and current cargo counts, submitted evidence, physical
submission history, accepted requests, typical preservation compatibility and
remaining approximate full-quality specimen offers. Actual individual size,
quality, slots and cargo capacity can change collection feasibility.
Origins record the evidence actually acquired at each site, independently of
stronger species knowledge from another colony. Earlier observations without
coordinates can be updated by observing the species again at its habitat.

## Stasis, Threats And Time

Basic stasis is fitted from the beginning and supports ordinary Earth-like
life. Extended equipment is available at an inhabited starbase's Shipyard:

| Kit      | Cost     | Envelope               | Live slots per carrier |
| -------- | -------- | ---------------------- | ---------------------- |
| Basic    | Included | 280-315 K; 0.3-2 bar   | 2                      |
| Extended | 1,900 Cr | 273-345 K; 0.04-12 bar | 6                      |
| Pressure-preserving cradle | 4,200 Cr | 273-345 K; 0.04-30 bar; isolated native substrate | 6 |

Basic stasis shares the standard survey bay. Upgrading uses that same bay.
All current kits explicitly support water-solvent profiles and a handling limit
of 80 kg. Containers also need cargo volume. Incompatible live specimens remain
in the field; observations, tissue and dead specimens are still alternatives.

Occasional suitable high-pressure water worlds support attached producer films
and small detritus-recycling colonies. These are collected colonial material,
not giant microbes. Native substrate isolation matters even when the pressure
fits extended equipment: the scanner and analysed dossier explain what is needed.
The pressure cradle shares the existing bay, not an extra equipment installation.
No current kit supports ammonia/hydrocarbon biology, and no such life is generated
in this wave. Stasis specifications are fictional equipment capabilities.

Most organisms are sessile, passive or skittish. Territorial organisms and
ambushers can threaten rover armour, but an initial warning action does not also
inflict damage. A defensive pose precedes attacks, and withdrawing from the
organism's bounded home territory causes it to disengage and return. Passive
contacts alternate resting/foraging, and the sensor reports visible activity.
The crew remains inside the vehicle. Incapacitation is temporary;
recovery time runs on the local action clock. Repeated stun exposure increases
injury and mortality. Estimates narrow with better evidence.

While a field is active, accelerated planetary/orbital time is suspended. Only
successful operations advance local time and NPC behaviour: a step costs five
seconds, observation five, analysis ten, collection five, a weapon discharge two
and Watch ten. Menus, reading, target selection, idling and refused actions cost
no time. Actors remain frozen while the expedition is away.

Return to entry to withdraw. Exhausted local fuel permits emergency withdrawal
without walking back. Zero integrity forces retreat, retaining cargo but leaving
the rover at 15% integrity; repair to at least 30% before another expedition.
Repair is offered beside the parked ship or in starbase Services at 5 Cr per
integrity point. Abandoning a fuel-exhausted rover during regional travel loses
its biological containers; recorded evidence remains.

## Research Exchange

Visit **Research** at an inhabited starbase. Automated depots cannot receive
scientific contributions. Up/Down select a data record or sealed container;
Enter submits it at the displayed award.

Submitting data retains your evidence. Submitting a specimen consumes the whole
container. The exchange can receive specimens in the ship and stowed rover.
Demand is campaign-wide, not station stock: station hopping does not renew it.
Identical scans and repeated submissions earn nothing; a stronger contribution
can earn only the remaining novelty entitlement. Repeat specimens rapidly lose
value. Origin remoteness contributes a bounded premium, not a bonus for hauling
ordinary organisms arbitrary distances.

Physical specimens also appear in **Sell**, including those worth `0 Cr` and
containers remaining in the stowed rover. The displayed price is for one whole
container, not per cubic metre. Enter submits a valuable specimen through the
same campaign-wide research ledger; switching tabs or ports cannot collect the
award twice. Zero-demand specimens remain visible and aboard, with an explanation
when selected. Automated depots show the containers but cannot receive them;
take them to an inhabited port. Scientific data remains in **Research**.

## Live Reference Contracts

Press `J` for the **Mission Journal** from travel, orbit or a field expedition.
It is also available in **Ship Operations**, the regional rover and local field
action menus, and **Missions > Ship mission journal** at a station. Escape
returns to the menu you opened it from. Time is held while you read.

Left/Right (or Tab) cycle accepted contracts; Up/Down and Page Up/Page Down
scroll. The colour-coded terminal shows hyperspace X/Y, the resolved contact
number, destination body, habitat X/Y, live/quality requirements, reward and
delivery station. Any key finishes its initial text reveal before acting.

While orbiting the destination planet or its parent, open `J`, select the
contract and press Enter to put the landing cursor on the requested habitat.
The correct moon is selected when necessary. The journal closes; **Enter again**
confirms landing. No travel or landing occurs automatically. Survey contracts
that allow any surface site say so rather than inventing coordinates. Older
contracts without recorded navigation data resolve it when their system is
revisited; habitat coordinates may need local terrain preparation.

At an inhabited port, open **Missions** and look for **Habitat reference
specimen**. Surface data may briefly prepare in the background before an offer
appears. The board only requests an actually obtainable, scientifically
recognised organism compatible with included basic stasis. Some ports have no
suitable local offer; no planet or species is manufactured to fill the board.

Accept with Enter. The request gives the planet, habitat X/Y, species, live
condition and minimum quality of 75%. After reliable observation, matching
contacts show the accepted request in the field assessment and `D` dossier.
Approach, stun if necessary, and use `I` Cargo or `C` to collect normally.
Tissue and dead specimens retain their ordinary scientific use but do not
satisfy a live-reference request. Repeated stunning can reduce specimen quality.

Return the sealed container to the issuer, in either the ship or stowed rover.
In **Research**, select the live-delivery contract row and press Enter; **Missions**
also settles it with Enter when READY. Delivery consumes exactly one eligible
whole container and pays a **900 Cr contract fee plus remaining ordinary
research value**, which can legitimately be zero. The scientific contribution
is recorded in the same campaign ledger used by Research and Sell. The contract
is finite, not refreshed by changing tabs or revisiting the station.

Readiness reflects actual current cargo. Selling, discarding or losing the
container removes READY; a previous personal collection does not count as
delivery. Sell details identify specimens matching an accepted request, but
ordinary sales do not fulfil it or pay the contract fee. An accepted target
stays fixed even if a newly generated board offer would choose another species.

## Analysis And Tissue Requests

Staffed ports can also issue one **Habitat biochemical profile** request and
one **Habitat tissue reference** request when actual eligible contacts or
already acquired contributions exist. Each request is finite per station;
changing tabs or visiting again does not renew its fee.

For a biochemical profile, accept the request, use `J` to inspect/select its
habitat, then use `A` within 25 m of the correct organism. Detailed physical
sampling at that same site also establishes the required biochemical evidence.
Remote preliminary observations or scans at a different colony do not count.
Qualifying evidence already recorded at that site can count when accepting.
Return to Research or Missions to deliver the data packet: **450 Cr plus any
remaining ordinary data value**, with no container or stasis required.

For a tissue reference, approach the requested organism within 7.5 m and use
`S`. Return the sealed tissue container, with quality at least 60%, to the
issuer for **550 Cr plus remaining ordinary tissue value**. No stasis is
required. Delivery removes exactly that one container; the source organism
remains unless separately collected or killed. A live or dead whole specimen
does not fulfil a tissue request. Selling/discarding the sample removes READY.

Both use the same scientific ledger as ordinary Research and Sell, so a
contract cannot reset novelty. Accepted requirements appear in contact
dossiers, the science log and the mission journal. Ordinary sales do not
settle acquisition contracts.

## Comparative Requests

Staffed ports may offer two further finite studies when the requested contacts
actually exist. **Comparative size reference** needs tissue from two distinct
individuals of one species, one SMALL and one LARGE, at the same advertised
habitat, both at least 60% quality. This pays **1,000 Cr plus remaining ordinary
research value**. Tissue uses ordinary cargo space and needs no stasis. Size
does not create a new species or restore novelty.

**Comparative habitat profile** needs detailed analysis of the same species at
two different advertised habitat kinds on one planet. Use `A` within 25 m at
both; the two site-specific data packets require no cargo and pay **1,100 Cr
plus remaining ordinary data value**. Existing qualifying site records count.
The comparison describes observations, not proof of adaptation or causation.

**Mineral covering comparison** requests tissue from one STANDARD and one
REINFORCED native covering at the same actual habitat, each at least 70% quality.
The complete pair pays **1,200 Cr plus remaining ordinary research value**, with
no stasis required. Forms are identified by observation, not assumed genetic cause.

**Pressure-preserved reference** requests one live attached colonial sample at
75% quality or better, including isolated native substrate. Fit the
**Pressure-preserving cradle** in Shipyard and collect normally. Deliver to the
staffed issuer for **1,600 Cr plus remaining ordinary research value**. This
finite offer requires an obtainable known or player-observed organism; ports do
not manufacture pressure worlds to supply it. Scan data and tissue remain useful
without this upgrade but do not satisfy the live request.

`J` shows COMPLETE/NEEDED beside each contribution. For distinct destinations,
`B` chooses the habitat before Enter selects its orbital landing cursor. Two
samples from one habitat do not create duplicate landing stops. `X` shows the
comparison against acquired samples and records. Once a contribution is ready,
field markers identify only the outstanding size or analysis requirement.

Return to the issuing station and deliver through **Research**, or through
**Missions** when READY. Every contribution is revalidated before settlement;
partial delivery consumes nothing. Each objective requires its own container.
Selling or losing a required sample removes readiness. Payments share the
ordinary scientific-demand ledger, so neither paired submissions nor switching
ports can renew novelty. Accepted targets remain fixed after generation changes.

## Implementation Map

- `entities/biology/biosphere_generator.ts`: numeric environment adapter,
  independently seeded species/lineages and accessible regional habitats.
- `entities/biology/native_biosphere.ts`: bounded inherited native groups,
  environmental mass budgets and habitat specialisations.
- `entities/biology/habitat.ts`: numeric site classification, constrained
  communities and independently seeded local ecological patches.
- `entities/biology/biology_types.ts`: versioned identities and persisted records.
- `entities/biology/stun_model.ts`: shared fictional dose-response model and
  uncertainty projection; these probabilities are gameplay priors, not measured
  alien physiology.
- `systems/surface_encounter_system.ts`: connected 32x24 local terrain, bounded
  persistent populations, visibility, successful-command time and bounded
  rot-js routing. NPCs cannot occupy the reserved return point.
- `systems/specimen_cargo_system.ts`: whole-container validation and transfer.
- `systems/organism_behaviour.ts`: visible activity, bounded home defence,
  warning and disengagement intent; no ecosystem or continuous NPC simulation.
- `core/xenobiology_service.ts`: evidence, scientific recognition and marginal
  campaign research awards, including zero-value scientific acceptance only
  when explicitly delivered under a contract.
- `core/biological_contracts.ts`: real compatible reference offers and atomic
  whole-container delivery across mission, research, cargo and credit owners.
- `core/comparative_biology.ts`: obtainable size and habitat comparisons using
  the same mission/evidence/cargo contracts, not a new quest framework.
- `core/mission_board.ts` and `core/mission_progress.ts`: typed scan/specimen/data
  objectives, fixed accepted targets, site-specific analysis packets and
  cargo-derived physical delivery readiness.
- `core/mission_navigation.ts` and `core/mission_journal.ts`: persisted typed
  destinations, safe orbital-family matching and a paused, scrollable terminal
  with contextual landing-site selection.
- `core/science_log.ts`: paused evidence-filtered dossiers, recorded habitat
  origins, submission history and contextual return-site selection.
- `core/modes/surface_encounter_controller.ts`: mutually exclusive driving,
  operations, weapon preparation, confirmation and dossiers. Its modals use the
  existing `InterfaceModeController`'s `xenobiology` owner.
- `core/xenobiology_ui.ts`: evidence-limited scanner, dossiers, manifests and
  research rows. Renderers never receive hidden traits as scanner text.
- `rendering/surface_encounter_renderer.ts`: detached field snapshot drawing;
  narrow screens crop the camera without changing physical field coordinates.
- `core/encounter_surface.ts` and `rendering/encounter_sprites.ts`: cached native
  terrain appearance and independently seeded four-colour pixel silhouettes.
- `core/encounter_actions.ts`: one action list shared by hotkeys and the bottom
  command bar, rather than a second boxed operations menu.
- `core/save_game.ts` and `entities/biology/biology_validation.ts`: schema 14,
  migration from earlier versions preserving existing specimens/fields, and validation of
  habitat/group metadata, mission objectives, species, actor lifecycle, demand,
  containers, ownership and active-location consistency. Earlier saves still
  migrate through the existing chain; unrelated world identities do not change.

Regional longitude wraps and latitude stops at the poles. Movement, display,
mining, scanning, habitat proximity and ship bearings now follow that convention.
The intentional polar drawing snapshot changed; unrelated space/orbit/station
snapshots did not.

## Verification And Bounds

Run `npm run check`. Focused tests cover deterministic biology, evidence masking,
outcomes, refusal atomicity, command time, source depletion, cargo transfer,
duplicate ownership, versioned saves, station payments and rendering bounds.
The test pool is limited to four workers to prevent CPU-heavy surface fixtures
from timing out under excessive concurrency.

For a real-font browser playthrough, install Playwright separately or point
`PLAYWRIGHT_MODULE` at an existing installation, then run
`node scripts/check_xenobiology_browser.cjs` with the dev server running.
`COSMIC_URL`, `CHROME_PATH` and `XENO_CAPTURE_DIR` are optional. The script imports
a reproducible save using a real generated starting colony, drives the ordinary
controls, reloads a specimen, verifies scientific payment and writes desktop/
narrow screenshots plus canvas/font checks. No development shortcuts are added
to normal gameplay.

The original version-one slice deliberately omitted reproductive commodities;
the later mat-propagule prototype is documented above. Ecosystem simulation,
exotic solvents, rare adaptation variants, articulated
body construction, personal ground combat and a full phylogeny
browser. Small inherited groups and five behavioural archetypes establish
the loop. Long-session economy balance and player enjoyment still need
playtesting; automated verification cannot establish those.
