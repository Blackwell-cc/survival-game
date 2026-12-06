# Legendary shieldBash / swordWave — art event handoff

Head accepted five sheets (20 authored phases), source commit `f76afc629dcd3ec1028ba4a57924e0882d9ad898`. Read the current skill runtime, canonical-batch03 and batch03-head-qa together. Earlier batch QA remains evidence for its own published snapshot.

- `shieldBash` retains the existing skill ID. The selected legendary Warrior carries a greatsword and no physical shield; the brace is an armour/sword pressure effect followed by an independent target impact.
- Brace and sword charge use the measured actor grip with native offset `[0,0]`. Use the selected legendary rig, rather than the retired shield rig.
- The detached sword wave launches from the actual weapon tip and then follows the authoritative projectile. Its native origin is `[190,128]`, not the cell centre. Target impacts follow the actual hit event and target position, not a fixed preview coordinate.
- Both directions were inspected in the actual encoded preview. Mirror placement, origin and direction together. Do not rotate the character to aim the effect.
- Source phase, contact and travel clocks are inspection proposals. Simulation owns release, contact, projectile lifetime and damage. A four-phase source loop does not grant damage four times.

This is an art handoff. Code acknowledgement, gameplay integration, balanced ordinary waves, a close boss duel and a verified play URL remain pending.
