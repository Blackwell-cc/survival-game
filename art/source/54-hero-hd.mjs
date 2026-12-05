#!/usr/bin/env node
// Review-only N47 recipe. Set UPCLASS_ART_PYTHON to a Python interpreter with free Pillow.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
for(const file of ['54-hero-hd.py','54-hero-hd-preview.py']){
  const result=spawnSync(process.env.UPCLASS_ART_PYTHON||'python',['-W','ignore::DeprecationWarning',fileURLToPath(new URL('./'+file,import.meta.url))],{stdio:'inherit'});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status??1);
}
