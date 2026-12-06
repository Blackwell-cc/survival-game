/** Legend Warrior presentation/integration reference. Outside runtime; no damage is applied here. */
export const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export class ActiveClock {
  seconds=0;
  tick(dt,paused=false){if(!paused&&Number.isFinite(dt)&&dt>0)this.seconds+=dt;return this.seconds;}
}
export const profiles=Object.freeze({
  broadSlash:{masters:['crescent_sweep','contact_pop'],mode:'measured-sword-sweep',decal:'scorch'},
  whirlSlash:{masters:['whirl_rotor','contact_pop'],mode:'continuous-caster-field',radiusWorldProposal:280,revolutionsPerSecond:5,spinRampSeconds:.18,decal:'scorch'},
  shieldBash:{masters:['contact_pop','pressure_wave'],mode:'guard-contact-no-physical-shield',decal:'scorch'},
  swordWave:{masters:['sword_wave','contact_pop'],mode:'actual-projectile-world',decal:'scorch'},
  warCry:{masters:['pressure_wave'],mode:'actual-buff-envelope',decal:null},
  charge:{masters:['charge_trail','contact_pop'],mode:'actual-moving-body-trail',decal:'scorch'},
  groundSlam:{masters:['sky_impact','pressure_wave','contact_pop'],mode:'actual-ground-hit',decal:'scorch'},
  bladeOrbit:{masters:['sky_sword','contact_pop'],mode:'actual-live-orbit-entities',decal:null},
  skyBlades:{masters:['sky_warning','sky_sword','sky_impact','pressure_wave'],mode:'actual-tell-fall-hit-world',decal:'scorch'},
});
/** Integral of smooth acceleration; frame-rate independent, no four-still spin. */
export function rotor(age,{rps=5,ramp=.18,radiusWorld=280,releaseAt=0,endedAt=null,fade=.28}={}){
  const t=Math.max(0,age-releaseAt),u=clamp(t/ramp);
  const turns=rps*ramp*(u*u*u-.5*u*u*u*u)+rps*Math.max(0,t-ramp);
  const alpha=ease(t/.16)*(endedAt==null?1:1-ease((age-endedAt)/fade));
  return {angleRadians:2*Math.PI*turns,instantaneousRPS:rps*ease(t/ramp),
          radiusWorld:radiusWorld*ease(t/.22),alpha,alive:endedAt==null||age<endedAt+fade};
}
/** Actual simulation lifecycle may override every time; timings below are art-study defaults. */
export function sky(age,{tellStart=0,releaseAt=.5,hitAt=.9,impactLife=.55,scarHold=1.6,scarFade=1.4}={}){
  if(!(tellStart<releaseAt&&releaseAt<hitAt))throw Error('Sky events must be ordered tell < release < hit');
  const warning=age>=tellStart&&age<releaseAt?ease((age-tellStart)/.14):0;
  const falling=age>=releaseAt&&age<hitAt;
  const fallProgress=falling?clamp((age-releaseAt)/(hitAt-releaseAt)):age>=hitAt?1:0;
  const impactAge=age-hitAt;
  const impact=impactAge>=0&&impactAge<impactLife?1-ease(impactAge/impactLife):0;
  const scar=impactAge>=0?1-ease((impactAge-scarHold)/scarFade):0;
  return {warning,falling,fallProgress:fallProgress*fallProgress,impact,scar,
          alive:age<hitAt+scarHold+scarFade};
}
export function sweep(age,{releaseAt=.18,life=.3,facing=1}={}){
  const u=clamp((age-releaseAt)/life);
  return {angleRadians:facing*(-1.1+2.2*ease(u)),alpha:Math.sin(Math.PI*u),alive:age<releaseAt+life};
}
export function pressure(age,{born=0,life=.55}={}){
  const u=clamp((age-born)/life);return {scale:.15+1.35*ease(u),alpha:1-ease(u),alive:age<born+life};
}
/** Call from a real hit event, not from a rendered-frame update. Coordinates are copied once. */
export function captureContact(event,clock,{hold=1.6,fade=1.4}={}){
  if(!event.id||![event.x,event.y,clock].every(Number.isFinite))throw Error('Authoritative event id/world point/clock required');
  return Object.freeze({eventId:event.id,x:event.x,y:event.y,born:clock,hold,fade});
}
export function scarAlpha(mark,clock){return 1-ease((clock-mark.born-mark.hold)/mark.fade);}
export function trimMarks(marks,clock,cap=12){return marks.filter(m=>scarAlpha(m,clock)>0).slice(-cap);}
/** Presentation de-duplication only. This does not apply damage or create a hit event. */
export function receiveContact(store,event,clock){
  if(store.has(event.id))return null;const mark=captureContact(event,clock);store.set(event.id,mark);return mark;
}
export function sampleMovementTrail(previous,current,{spacing=14,cap=20}={}){
  if(!previous)return [{...current}];
  const dx=current.x-previous.x,dy=current.y-previous.y,d=Math.hypot(dx,dy);
  const n=Math.min(cap,Math.floor(d/spacing));
  return Array.from({length:n},(_,i)=>{const u=(i+1)/(n||1);return {x:previous.x+dx*u,y:previous.y+dy*u};});
}
export const integrationAcceptance=Object.freeze({
  scope:'Legend intro/max Warrior only; keep owner-approved Mage/body and ordinary class balance separate',
  realCoverage:'Code reads current private build baseline, increases real Warrior field radius/damage/target coverage and calibrates it to the visible destructive core. Glow outside is cosmetic.',
  power:'Ordinary melee packs should stop repeatedly reaching/chipping the max Legend Warrior because of effective clearing/stagger coverage. Report before/after actual play results, not art-preview HP.',
  boss:'Boss remains close/fair and story-script events retained; do not substitute blanket invulnerability for requested offensive power.',
  damage:'Simulation owns authoritative hit ids/ticks/target queries. Never apply damage per display frame or infer hitbox from the soft alpha bbox.',
  performance:'Test both facings, movement, pause/resume, repeated casts, entity death/despawn, effect cleanup and actual FPS.',
});
