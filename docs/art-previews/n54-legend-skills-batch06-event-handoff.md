# Legendary warCry / charge — art event handoff

Five sheets / 20 authored phases, source `c34f53fb0c05cb5e5ea770c6944246d037ebefe2`. Exact origins, modes and hashes are in canonical-batch06 and the current runtime; Head review is in batch06-head-qa.

- War-cry burst and held aura attach to actor `groundOrigin` with native offset `[0,0]`, using effect origin `[128,128]`. Burst and aura have different lifetimes. The aura's central 12×12 native area is transparent in all phases; the source includes no hero image.
- Charge start `[80,160]` is a cast-origin world effect. Record its launch ground once; do not keep moving it with the hero.
- Charge trail `[210,160]` follows the actual moving dash ground/direction. Its source proposal `trail-world` is normalized as `motion-trail-world`; its original description remains recorded.
- Arrival `[200,180]` is an independent effect at the authoritative endpoint/hit. It does not follow the caster after arrival. The preview uses the actual unchanged run frames, with coupled hero/FX facing, rather than rotating the hero to aim.
- Buff, start, trail and arrival inspection clocks are independent. Repeat a held phase only while the corresponding real effect exists. Apply buffs and damage from simulation events, not once per animation phase.

Art quality and encoded proof passed. Code integration, ordinary-wave difficulty, close boss balance and deployment remain unverified.
