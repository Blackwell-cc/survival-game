# Legendary manaShield / blink — art event handoff

Six sheets / 24 authored phases, source `036d614d3637f700d4951a71e1c20cb654c140ed`. Read canonical-batch07, Head QA and the current runtime for exact per-frame sockets and PNG hashes.

- Mana shield loop and break origin `[128,216]` attach to actor `groundOrigin` with native offset `[0,0]`. That texture origin differs from the body's `[128,192]`; it does not move the character's feet. Keep the face visible through the empty shell.
- Shield hit origin `[128,128]` attaches to the actual contact on the shield shell. Break follows the actor only for the actual break event; loop lifetime comes from the real shield entity.
- Blink departure `[128,208]` stays at the authoritative old ground; arrival `[128,208]` stays at the authoritative new ground. Neither keeps following the hero after the event.
- The blink trace is **link-world**, joining two fixed departure/arrival points through the actual per-phase `nativeSockets.from/to`. The producer's `travel-world` wording is preserved as source metadata. It is not the moving-body trail used by Warrior charge. Head and the independent peer read the actual preview placements and agree on this distinction.
- Appearance, disappearance and the preview's hidden-body interval are art proposals. Code owns actual teleport timing and visibility. No new damage, invisibility, invulnerability or hitboxes are inferred from the graphic. Simulation must remain authoritative.

Head accepted the art and encoded proof in both facings. Runtime integration, balance and deployment remain unverified.
