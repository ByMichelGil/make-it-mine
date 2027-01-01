import {defaultUnit,displayWeight,parseWeight} from '../public/units.js';
import {scaleWorkout,comebackTitle} from '../public/comeback.js';
let failures=0;
const eq=(name,got,want)=>{
  const ok=JSON.stringify(got)===JSON.stringify(want);
  if(!ok){failures++;console.log(`FAIL ${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);}
};

// Unit defaulting: Michel's case — English (US) phone in Adelaide is kg.
eq('en-US in Adelaide is kg',
  defaultUnit({languages:['en-US'],timeZone:'Australia/Adelaide'}),'kg');
eq('en-US in New York is lb',
  defaultUnit({languages:['en-US'],timeZone:'America/New_York'}),'lb');
eq('en-AU in Adelaide is kg',
  defaultUnit({languages:['en-AU'],timeZone:'Australia/Adelaide'}),'kg');
eq('es in Madrid is kg',
  defaultUnit({languages:['es-ES'],timeZone:'Europe/Madrid'}),'kg');
eq('en-US with no time zone signal is lb',
  defaultUnit({languages:['en-US']}),'lb');
eq('no signals is kg',defaultUnit({}),'kg');
// A stored choice is never overridden.
eq('stored lb wins in Adelaide',
  defaultUnit({stored:'lb',languages:['en-AU'],timeZone:'Australia/Adelaide'}),'lb');
eq('stored kg wins in New York',
  defaultUnit({stored:'kg',languages:['en-US'],timeZone:'America/New_York'}),'kg');
eq('invalid stored value ignored',
  defaultUnit({stored:'stone',languages:['en-AU'],timeZone:'Australia/Adelaide'}),'kg');

// Display rounding: gym increments, no ugly decimals.
eq('15 kg in lb shows 32.5 not 33.1',displayWeight(15,'lb'),32.5);
eq('20 kg in lb shows 45 not 44.1',displayWeight(20,'lb'),45);
eq('12.5 kg in lb shows 27.5 not 27.6',displayWeight(12.5,'lb'),27.5);
eq('heavy lb rounds to 5',displayWeight(100,'lb'),220);
eq('kg rounds to 0.5',displayWeight(17.3,'kg'),17.5);
eq('kg exact stays',displayWeight(27.5,'kg'),27.5);
eq('null weight is blank',displayWeight(null,'lb'),'');
eq('parse lb back to kg',parseWeight('45','lb'),20.41);
eq('parse kg unchanged',parseWeight('62.5','kg'),62.5);

// Comeback scaling in the display unit.
const curl={templateId:'x',title:'Bicep Curl',sets:3,reps:10,weightKg:20};
eq('80% of 20 kg suggests 16 kg',
  scaleWorkout([curl],'weeks','kg')[0].weightKg,16);
const lbRow=scaleWorkout([curl],'weeks','lb')[0];
eq('80% of 44.1 lb floors to 35 lb step',
  displayWeight(lbRow.weightKg,'lb'),35);
eq('lb suggestion strictly below last',lbRow.weightKg<20,true);
for(const w of [5,10,14,17,20,40,80])
  for(const k of ['week','weeks','month'])
    for(const u of ['kg','lb']){
      const got=scaleWorkout([{...curl,weightKg:w}],k,u)[0].weightKg;
      eq(`deload ${w} ${k} ${u} reduces`,got<w,true);
      const shown=displayWeight(got,u);
      eq(`deload ${w} ${k} ${u} display is a gym step`,
        u==='lb'?shown%2.5===0:shown%0.5===0,true);
    }

// Localized default routine names.
eq('comeback title es',comebackTitle('Morning workout','es'),
  'Volví después de una pausa — Morning workout');
eq('comeback title es bare',comebackTitle('','es'),'Volví después de una pausa');
eq('comeback title en unchanged',comebackTitle('Chest','en'),
  'Back after a break — Chest');

if(failures){console.error(`FAIL: ${failures} unit test(s)`);process.exit(1);}
console.log('PASS: unit defaulting and rounding tests');
