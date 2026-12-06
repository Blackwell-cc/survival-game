/** Executable integration reference, not imported by the game yet.
 * World hit positions come from simulation; transforms are purely presentation.
 * Clock advances only with active sim dt. Every profile is Legend-only.
 */
export const clamp01=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp01(x);return x*x*(3-2*x);};
export const profiles=Object.freeze({
 broadSlash:{mode:'sweep',charge:.18,expand:.14,hold:.12,fade:.28,turns:0,seal:false,decal:'scorch'},
 whirlSlash:{mode:'spin',charge:.22,expand:.18,hold:1.2,fade:.3,turns:3.2,seal:false,decal:'scorch'},
 shieldBash:{mode:'shockwave',charge:.2,expand:.16,hold:.08,fade:.3,turns:0,seal:false,decal:'scorch'},
 swordWave:{mode:'projectile',charge:.25,expand:.12,hold:0,fade:.3,turns:0,seal:false,decal:'scorch'},
 warCry:{mode:'pulse',charge:.2,expand:.22,hold:.3,fade:.5,turns:.12,seal:false,decal:null},
 charge:{mode:'dash',charge:.16,expand:.1,hold:0,fade:.22,turns:0,seal:false,decal:'scorch'},
 groundSlam:{mode:'shockwave',charge:.4,expand:.2,hold:.1,fade:.45,turns:0,seal:false,decal:'scorch'},
 bladeOrbit:{mode:'orbit',charge:.22,expand:.22,hold:1.5,fade:.4,turns:1.8,seal:false,decal:null},
 skyBlades:{mode:'targeted-impact',charge:.4,expand:.16,hold:.1,fade:.4,turns:0,seal:false,decal:'scorch'},
 magicBolt:{mode:'projectile',charge:.22,expand:.1,hold:0,fade:.25,turns:.5,seal:true,decal:null},
 fireball:{mode:'projectile-explosion',charge:.32,expand:.2,hold:.08,fade:.55,turns:.3,seal:true,decal:'scorch'},
 frostRing:{mode:'spin-field',charge:.28,expand:.3,hold:1.37,fade:.45,turns:3.5,seal:true,decal:'frost'},
 chainLightning:{mode:'target-chain',charge:.24,expand:.1,hold:.12,fade:.25,turns:0,seal:true,decal:null},
 meteor:{mode:'targeted-impact',charge:.48,expand:.24,hold:.15,fade:.7,turns:0,seal:true,decal:'scorch'},
 manaShield:{mode:'shield',charge:.25,expand:.25,hold:1.5,fade:.5,turns:.12,seal:true,decal:null},
 blink:{mode:'teleport',charge:.15,expand:.16,hold:0,fade:.35,turns:.6,seal:true,decal:null},
 iceLance:{mode:'projectile',charge:.22,expand:.12,hold:0,fade:.35,turns:0,seal:true,decal:'frost'},
 thunderStorm:{mode:'storm-field',charge:.38,expand:.24,hold:1.2,fade:.55,turns:.18,seal:true,decal:'scorch'},
});
export class ActiveClock {
 constructor(){this.seconds=0;}
 tick(dt,paused=false){if(!paused&&Number.isFinite(dt)&&dt>0)this.seconds+=dt;return this.seconds;}
}
export function sample(skillId,age){
 const p=profiles[skillId];if(!p)throw new Error(`Unknown skill ${skillId}`);
 age=Math.max(0,age);const released=age-p.charge;const end=p.charge+p.expand+p.hold;
 return {charge:ease(age/p.charge),scale:.22+.78*ease(released/p.expand),
  alpha:ease(released/.12)*(1-ease((age-end)/p.fade)),
  angleRadians:2*Math.PI*p.turns*Math.max(0,released),
  sealAlpha:p.seal?.68*ease(age/p.charge)*(1-ease((age-end)/(p.fade+.15))):0,
  alive:age<end+p.fade};
}
export function captureGroundDecal(skillId,event,activeClock){
 const p=profiles[skillId];if(!p?.decal)return null;
 if(!Number.isFinite(event.x)||!Number.isFinite(event.y))throw new Error('Hit world position required');
 return Object.freeze({kind:p.decal,x:event.x,y:event.y,born:activeClock,hold:1.8,fade:1.3});
}
export function sampleDecal(decal,clock){return .78*(1-ease((clock-decal.born-decal.hold)/decal.fade));}
export function trimDecals(decals,clock,maximum=12){return decals.filter(d=>sampleDecal(d,clock)>0).slice(-maximum);}
