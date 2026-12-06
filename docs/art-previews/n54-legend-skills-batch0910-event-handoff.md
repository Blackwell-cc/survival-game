# Legendary bladeOrbit / iceLance — final art batch

Five sheets / 20 authored phases, combined for delivery. Sources: bladeOrbit `48462682d102badfa0659ee32b8abca99af567eb`; iceLance `d7631127b72f7210d33832781203b993d39c56f5`. Read canonical-batch09/10, Head QA and the current runtime for exact per-frame sockets and hashes.

- Blade orbit contains ONE source blade with four internal phases and a separate impact. Simulation owns live count, orbit centre/radius, heading and actual contact. Transform the measured core/tip together; do not rotate the hero or replace the entity with a fixed-count ring image.
- Ice lance core `[152,128]`, tip `[240,128]` and tail `[92,128]` are stable in all phases. Release uses the actual free palm; subsequent movement follows the authoritative projectile core. Align its tip to the actual contact, rather than placing the texture centre at the target.
- Wake attachment `[224,128]` follows that same phase's actual projectile tail. Canonical mode is projectile-world with an explicit tail rule and original source proposal `projectile-tail-world`. It is not Warrior's moving-actor trail or blink's fixed-endpoint link. Dispose the wake with the projectile.
- Shatter is independent target contact, with its own clock. Native features and art overlap prove placement in the preview, not a simulation hitbox or permission to apply damage repeatedly.
- The rejected first ice-wake generation remains recorded as history. Only the targeted clean wake is canonical; active art has no visible grey haze.

These five sheets complete art coverage for 18/18 existing Warrior/Mage skills: 49 sheets / 196 authored FX phases, separate from the legendary outfit's existing 20 body/ambient sheets. Actual gameplay and balance remain unverified.
