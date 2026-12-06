# Warrior v3 FLOW — three static soft-light masters

White-pink cores / magenta-violet body / smooth alpha. [Native masters on dark+lair](n54-warrior-v3-flow-masters.png) · [Actual127px Warrior comparison](n54-warrior-v3-flow-hero-comparison.png) · [Measured features](n54-warrior-v3-flow-features.png).

These are **three static image_gen masters, not authored animation frames or a runtime capture**. Four built-in calls include one targeted correction of the sword-wave black matte; all originals/prompts/refs remain byte-exact. No hero/Mage/old49PNG was changed.

| Master | Origin / key feature (native512) | Intended binding |
| --- | --- | --- |
| crescent_sweep | [240, 256] | Align logical rotationGripPivot with the actual moving hero grip. Rotate FX only to actual weapon axis; actor texture/scale/angle remain unchanged. Leading core contact is separate from halo bounds. |
| sword_wave | [418, 264] | Projectile world position should bind the leading/core feature, initially released at actual hero weaponTip. RearEnergySocket describes the authored wake, not a second spawn or an invented extra projectile. +X axis; Code owns movement, collisions and endpoint impacts. |
| charge_trail | [397, 256] | Head attaches to sampled actual Warrior movement positions with a caller-owned rear offset. Ribbon/particles fade behind the real world path. No fixed Blink link, no rotating/stretching the actor, no separate destination actor. Static master only; Head/Code owns continuous-time sampling. |

Input candidates are exact nearest x2(1024) of the512native RGBA masters. npm exact-grid3 conversion is byte-exact in decoded RGBA, including every continuous alpha value.128sharedRGB palette only; no alpha128cutoff or five-level alpha quantization. Full sourcecanvas uniformly sampled with32native padding; no effect painted by scripts.

Crescent origin is an empty logical pivot (alpha0), not claimed opaque. White-pink core contacts and projectile/trail heads are sampled independently of the glow bounds. Pixel-point mirror uses511-x; continuous texture-anchor mirror uses512-x. Projectile starts at actual Warrior weaponTip, with its logical world position bound to the measured leading/core feature. Charge follows actual sampled movement positions; no fixedBlink link or actor rotation.

Preview FX scale/world placement is an art proposal only. Head owns60fps continuous motion and all nine profiles. Code owns radius, damage, target queries, movement, spawn counts, collisions and balance; no gameplay improvement or activation is claimed here. Source contract, literal prompts, source/candidate/native SHA, RGBA, alpha, palette and exact conversion log are in [masters JSON](n54-warrior-v3-flow-masters.json).
