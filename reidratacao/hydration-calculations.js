(function(root){
'use strict';
const positive=v=>Number.isFinite(v)&&v>0, nonnegative=v=>Number.isFinite(v)&&v>=0;
function daily(w){return w<=10?w*100:w<=20?1000+(w-10)*50:1500+(w-20)*20;}
function hourly421(w){return Math.min(w,10)*4+Math.max(0,Math.min(w-10,10))*2+Math.max(0,w-20);}
function maintenance(w,method){return method==='421'?hourly421(w):daily(w)/24;}
function mix(v,g,gs,ns){
 if(![v,g,gs,ns].every(positive)||gs<=g||ns<=0.9)return null;
 const vg=v*g/gs,vn=9*vg/(ns*10-9),vs=v-vg-vn;
 if(vs<0)return null;
 return {base:vs,glucose:vg,sodium:vn,volume:v,glucoseFinal:g,sodiumFinal:0.9};
}
function assess(x){
 const severe=[x.conscious==='lethargic',x.eyes==='sunken',x.thirst==='poor',x.skin==='verySlow'].filter(Boolean).length;
 const some=[x.conscious==='restless',x.eyes==='sunken',x.thirst==='eager',x.skin==='slow'].filter(Boolean).length;
 const complete=[x.conscious,x.eyes,x.thirst,x.skin].every(Boolean);
 const who=x.diarrhea==='yes'?(severe>=2?'severe':some>=2?'some':complete?'none':null):null;
 const measured=positive(x.priorWeight)&&positive(x.weight)&&x.priorWeight>=x.weight?(x.priorWeight-x.weight)/x.priorWeight*100:null;
 const measuredGrade=measured===null?null:measured<0.001?'none':measured<5?'mild':measured<10?'moderate':'severe';
 const grade=x.grade||measuredGrade||(who==='severe'?'severe':null);
 const redFlags=x.currentShock==='yes'||x.conscious==='lethargic'||x.thirst==='poor'||x.perfusion==='abnormal'||x.crt==='veryDelayed';
 const conflict=!!((x.grade&&measuredGrade&&x.grade!==measuredGrade)||(x.grade&&x.grade!=='severe'&&who==='severe')||(x.grade==='none'&&who==='some'));
 return {grade,who,measured,measuredGrade,source:x.grade?'parecer médico':measuredGrade?'perda ponderal medida':who==='severe'?'critérios OMS':'avaliação incompleta',severeSigns:severe,someSigns:some,redFlags,conflict,complete};
}
function calculate(x){
 const w=x.weight,a=x.ageMonths;
 const invalid=reason=>({valid:false,reason,pump:null});
 if(x.invalidFields?.length)return invalid('Corrija valores inválidos: '+x.invalidFields.join(', ')+'.');
 if(!positive(w)||w>200||!Number.isFinite(a)||a<0)return invalid('Preencha idade e peso válidos (peso até 200 kg neste módulo).');
 if(a<1)return invalid('Neonato: usar protocolo neonatal com dia de vida, idade gestacional, diurese, Na e glicemia.');
 if(a>216)return invalid('Idade fora da população pediátrica deste guia (até 18 anos).');
 for(const k of ['priorWeight','deficitPct','fraction','hours','sodium','potassium','glucose','creatinine','urea','lossVolume','lossHours','other','priorBolus','previousDeficit','urine','urineHours','ngRate','ngLimit'])if(x[k]!=null&&!nonnegative(x[k]))return invalid('Valor inválido: '+k+'.');
 if(x.priorWeight!=null&&(!positive(x.priorWeight)||x.priorWeight<w))return invalid('Peso anterior inválido ou menor que o atual: rever pesos e balanço.');
 if(x.deficitPct>20)return invalid('Déficit >20%: conferir dados e avaliação especializada.');
 if(x.fraction!=null&&![0.5,2/3,1].includes(x.fraction))return invalid('Escolha uma fração de manutenção disponível.');
 if(x.method&&!['daily','421'].includes(x.method))return invalid('Método de manutenção inválido.');
 if(x.lossVolume>0&&!positive(x.lossHours))return invalid('Perdas positivas exigem prazo de reposição maior que zero.');
 if(x.hours!=null&&(x.hours<4||x.hours>48))return invalid('Faixa operacional NICE EV: 4–48 h. Fora dela, definir plano individual; este limite do software não é uma regra universal CG84.');
 if(x.ngRate!=null&&(x.ngRate<10||x.ngRate>25))return invalid('RCH SNG rápida: escolher 10–25 mL/kg/h.');
 if(x.ngLimit===0)return invalid('Limite da bomba enteral precisa ser maior que zero.');
 if((x.urine!=null||x.urineHours!=null)&&(!nonnegative(x.urine)||!positive(x.urineHours)))return invalid('Diurese: informar volume e intervalo maior que zero.');
 const d=daily(w),fraction=x.fraction??1,m=maintenance(w,x.method)*fraction,niceM=d*fraction/24;
 const deficit=positive(x.priorWeight)?(x.priorWeight-w)*1000:nonnegative(x.deficitPct)?w*x.deficitPct*10:null;
 const residualPct=positive(x.priorWeight)?(x.priorWeight-w)/x.priorWeight*100:x.deficitPct;
 if(residualPct>20)return invalid('Perda ponderal >20%: verificar peso e avaliação especializada.');
 if(positive(x.priorWeight)&&nonnegative(x.deficitPct)&&Math.abs(residualPct-x.deficitPct)>0.5)return invalid('Peso anterior e percentual residual discordam; conciliar antes de calcular.');
 const loss=x.lossVolume===0?0:positive(x.lossVolume)&&positive(x.lossHours)?x.lossVolume/x.lossHours:null;
 const other=x.other??0,assessment=assess(x);
 const result={valid:true,w,a,daily:d,m,niceM,other,deficit,residualPct,loss,assessment,method:x.method,urineRate:nonnegative(x.urine)&&positive(x.urineHours)?x.urine/w/x.urineHours:null,ivNormalNa:Number.isFinite(x.sodium)&&x.sodium>=135&&x.sodium<=145,maintenanceReview:w>50};
 result.b={volume:75*w,hours:4,rate:75*w/4};
 result.c={first:30*w,firstHours:a<12?1:0.5,second:70*w,secondHours:a<12?5:2.5,total:100*w};
 result.c.firstRate=result.c.first/result.c.firstHours;result.c.secondRate=result.c.second/result.c.secondHours;
 const ref=x.priorWeight||w;
 result.rch=deficit!==null?{deficit:Math.min(deficit,ref*50),hours:24,referenceWeight:ref,maintenanceRate:maintenance(ref,x.method)*fraction}:null;
 if(result.rch){const z=result.rch;z.maintenanceDaily=z.maintenanceRate*24;z.deficitRate=z.deficit/24;z.rate=z.maintenanceRate+z.deficitRate-other;z.total=z.rate*24;z.withLoss=z.rate+(loss||0);z.remainingDeficit=Math.max(0,deficit-z.deficit);}
 result.ngFast={low:10*w,high:25*w,hours:4,volumeLow:40*w,volumeHigh:100*w};
 if(positive(x.ngRate)&&positive(x.ngLimit)){const z=result.ngFast;z.volume=x.ngRate*w*4;z.rate=Math.min(x.ngRate*w,x.ngLimit);z.hours=z.volume/z.rate;}
 result.ngSlow=deficit!==null?{deficit:Math.min(deficit,w*50),rate:Math.min(deficit,w*50)/6,maintenance:m*24,maintenanceRate:m*24/18}:null;
 result.niceOral={deficit:50*w,maintenance:Math.max(0,niceM-other)*4,volume:50*w+Math.max(0,niceM-other)*4};result.niceOral.rate=result.niceOral.volume/4;
 result.niceIV=positive(x.hours)&&['no','yes'].includes(x.shock)?{deficit:(x.shock==='yes'?100:50)*w,hours:x.hours}:null;
 if(result.niceIV){const z=result.niceIV;z.deficitRate=z.deficit/x.hours;z.rate=niceM+z.deficitRate-other;z.total=z.rate*x.hours;}
 result.mix=mix(x.bagVolume,x.targetGlucose,x.stockGlucose,x.stockNa);
 const common=[];
 if(x.lossVolume>0&&(x.lossHours<1||x.lossHours>24||x.lossVolume/x.lossHours/w>10))common.push('Perdas fora da faixa operacional: janela 1–24 h e taxa até 10 mL/kg/h. Reavaliar perdas intensas e formular plano individual.');
 if((x.priorBolus||0)/w>=20&&x.senior!=='yes')common.push('Bolus prévios ≥20 mL/kg: documentar avaliação pediátrica sênior.');
 if(w>50)common.push('Peso >50 kg: individualizar metas e limites antes da programação automática.');
 if(x.currentShock!=='no')common.push(x.currentShock==='yes'?'Choque atual: ressuscitar e reavaliar; não programar reidratação automática.':'Informar perfusão atual.');
 if(x.perfusion==='abnormal'||x.crt==='veryDelayed')common.push('Sinais de hipoperfusão discordantes de estabilidade: reavaliar.');
 if(assessment.conflict)common.push('Conciliar divergência entre parecer, peso e sinais.');
 if(!['ge','other'].includes(x.cause))common.push('Definir causa; doença sistêmica/incerta exige avaliação específica.');
 if(x.special!=='no')common.push(x.special==='yes'?'Condição especial: usar protocolo individualizado.':'Avaliar condições especiais e sobrecarga.');
 if(x.renal!=='normal')common.push('Confirmar função renal e diurese adequadas.');
 if(a<6&&x.senior!=='yes')common.push('Menor de 6 meses: avaliação pediátrica antes do plano automático.');
 if(x.sodium!=null&&(x.sodium<135||x.sodium>145))common.push('Disnatremia: estratégia específica; NICE admite SRO na hipernatremia com via segura, sob avaliação individual.');
 if(x.potassium!=null&&(x.potassium<3.5||x.potassium>5.5))common.push('Potássio fora da faixa operacional: avaliação específica, sem reposição automática.');
 if(x.glucose!=null&&(x.glucose<70||x.glucose>200))common.push('Glicemia fora da faixa operacional: avaliar/corrigir antes do plano geral.');
 if(result.urineRate!==null&&result.urineRate<(a<12?1:0.5))common.push('Diurese reduzida no intervalo informado: reavaliar antes de programar.');
 if(!['none','recorded'].includes(x.history))common.push('Informar líquidos prévios.');
 if(x.history==='none'&&((x.priorBolus||0)>0||(x.previousDeficit||0)>0))common.push('Histórico contraditório: há volumes prévios registrados.');
 if(x.history==='recorded'&&(!nonnegative(x.priorBolus)||!nonnegative(x.previousDeficit)||!String(x.historyLog||'').trim()))common.push('Completar volumes, solução, via, horário e finalidade dos líquidos prévios.');
 if(x.history==='recorded'&&x.residualConfirmed!=='yes')common.push('Atualizar peso/avaliação após os líquidos prévios; não descontar novamente do déficit residual.');
 if(!nonnegative(x.lossVolume))common.push('Informar novas perdas (0 somente se ausentes).');
 if(!nonnegative(x.other))common.push('Informar outros aportes basais (0 somente se ausentes).');
 const basal=[];
 if(x.fraction==null)basal.push('Escolher fração de manutenção.');
 if(result.maintenanceReview||ref>50)basal.push('Peso de referência >50 kg: individualizar manutenção e limites; sem extrapolação automática.');
 const rchBasal=[...basal];if(!x.method)rchBasal.push('Escolher método de manutenção RCH.');
 const iv=[];
 if(!result.ivNormalNa)iv.push('Informar Na para programar EV; ausência não significa normalidade.');
 if(!positive(x.potassium)||!positive(x.glucose)||!positive(x.creatinine)||!nonnegative(x.urea))iv.push('EV: informar K, glicemia, creatinina e ureia avaliados.');
 const enteral=[];
 if(!['oral','ng'].includes(x.enteral))enteral.push('Confirmar via enteral segura e tolerada.');
 if(x.conscious==='lethargic'||x.thirst==='poor')enteral.push('Rebaixamento/incapacidade de beber: reavaliar segurança da via enteral.');
 const concurrent=other>0?['Aportes basais simultâneos: conciliar/suspender a parcela antes deste plano; não descontar automaticamente do déficit.']:[];
 const who=[...concurrent];if(x.diarrhea!=='yes')who.push('OMS requer diarreia.');
 if((x.previousDeficit||0)>0||(x.priorBolus||0)>0)who.push('Já recebeu líquidos: não reiniciar alvo fixo OMS; reavaliar saldo/etapas individualmente.');
 const nice=[];if(a>=60)nice.push('NICE CG84: apenas menores de 5 anos.');if(x.cause!=='ge')nice.push('NICE CG84 requer gastroenterite.');
 if((x.previousDeficit||0)>0)nice.push('Reidratação prévia: não reiniciar 50/100 mL/kg; conciliar volume remanescente individualmente.');
 const rch=[];if(w<4&&x.senior!=='yes')rch.push('Peso <4 kg: avaliação pediátrica sênior antes de programar.');if(deficit===null)rch.push('Informar peso anterior confiável ou déficit residual.');if(assessment.grade==='none'&&deficit>0)rch.push('Déficit positivo e parecer sem desidratação: reavaliar.');
 if(deficit===0&&assessment.grade&&assessment.grade!=='none')rch.push('Déficit nulo e desidratação clínica: reavaliar.');
 const needsIV=assessment.grade==='severe'||['failed','unsafe'].includes(x.enteral);
 const eligibility={};
 function gate(key,reasons){const all=[...common,...reasons];eligibility[key]={eligible:all.length===0,reasons:[...new Set(all)]};}
 gate('b',[...who,...enteral,...(assessment.who!=='some'?['Plano B exige alguma desidratação pelos critérios OMS.']:[])]);
 gate('c',[...who,...iv,...(assessment.who!=='severe'?['Plano C exige desidratação grave pelos critérios OMS.']:[])]);
 gate('rch',[...rch,...rchBasal,...iv,...(!needsIV?['RCH: preferir VO/SNG quando seguras; confirmar indicação EV.']:[]),...(other>(result.rch?.maintenanceRate??m)?['Outros aportes superam a manutenção; não descontar do déficit.']:[])]);
 gate('ngFast',[...enteral,...rch,...concurrent,...(result.ngFast.hours>8?['Duração SNG rápida >8 h pelo limite da bomba: rever equipamento/estratégia; não programar automaticamente.']:[]),...(a<6?['SNG rápida não indicada abaixo de 6 meses.']:[]),...(assessment.grade!=='moderate'?['SNG rápida exige desidratação moderada.']:[]),...(x.enteral!=='ng'?['Selecionar SNG segura e indicada.']:[]),...(x.cause!=='ge'?['Ramo rápido limitado à gastroenterite simples neste módulo.']:[]),...(!positive(x.ngRate)||!positive(x.ngLimit)?['Informar taxa 10–25 mL/kg/h e limite real da bomba enteral.']:[])]);
 gate('ngSlow',[...enteral,...rch,...concurrent,...(assessment.grade!=='moderate'?['SNG lenta automatizada para desidratação moderada.']:[]),...(x.enteral!=='ng'?['Selecionar SNG segura e indicada.']:[])]);
 gate('niceOral',[...nice,...basal,...enteral,...(!['mild','moderate'].includes(assessment.grade)?['Confirmar desidratação clínica sem gravidade que demande EV.']:[]),...(other>niceM?['Outros aportes superam a manutenção.']:[])]);
 gate('niceIV',[...nice,...basal,...iv,...(!['no','yes'].includes(x.shock)?['Informar choque inicial já tratado.']:[]),...(!positive(x.hours)?['Definir prazo EV; CG84 não estabelece 24 h universal.']:[]),...(!(x.shock==='yes'||['failed','unsafe'].includes(x.enteral))?['NICE EV: confirmar falha/contraindicação enteral, deterioração ou choque inicial.']:[]),...(!assessment.grade||assessment.grade==='none'?['Confirmar desidratação clínica.']:[]),...(x.shock==='no'&&(x.priorBolus||0)>0?['Bolus registrados com choque negado: conciliar indicação.']:[]),...(x.shock==='yes'&&!(x.priorBolus>0)?['Registrar os bolus do choque inicial.']:[]),...(other>niceM?['Outros aportes superam a manutenção.']:[])]);
 result.eligibility=eligibility;result.commonPending=common;result.pump=null;
 if(eligibility[x.plan]?.eligible){
  const p=x.plan;
  if(p==='c')result.pump={staged:true,stages:[{volume:result.c.first,rate:result.c.firstRate,hours:result.c.firstHours},{volume:result.c.second,rate:result.c.secondRate,hours:result.c.secondHours}],fluid:'Ringer lactato (SF 0,9% se indisponível)',review:'Reavaliar frequentemente, antes da etapa 2 e ao final de 3/6 h. Repetições exigem decisão clínica.'};
  else {let z,fluid,enteralPlan=false;
   if(p==='b'){z=result.b;fluid='SRO por VO/SNG';enteralPlan=true;}
   if(p==='rch'){z={volume:result.rch.total,rate:result.rch.rate,hours:24};fluid='NaCl 0,9% + glicose 5%, preferir bolsa pronta';}
   if(p==='niceOral'){z={...result.niceOral,hours:4};fluid='SRO por VO/SNG';enteralPlan=true;}
   if(p==='niceIV'){z={...result.niceIV,volume:result.niceIV.total};fluid='NaCl 0,9%, com glicose 5% se indicada';}
   if(p==='ngFast'){z=result.ngFast;fluid='SRO por SNG';enteralPlan=true;}
   if(p==='ngSlow'){z={volume:result.ngSlow.deficit,rate:result.ngSlow.rate,hours:6};fluid='SRO por SNG — somente fase de déficit';enteralPlan=true;}
   result.pump={...z,fluid,enteral:enteralPlan,review:p==='rch'?'Reavaliar em até 6 h e antes de repor o déficit restante após 24 h.':p==='ngSlow'?'Reavaliar em 6 h; manutenção nas próximas 18 h requer nova decisão.':'Avaliar tolerância/perfusão durante administração e ao final da etapa.'};
  }
 }
 result.planPending=x.plan?(eligibility[x.plan]?eligibility[x.plan].reasons.join(' '):'Esquema não reconhecido.'):'Selecione um protocolo após comparar a aplicabilidade.';
 result.checks=[];
 const check=(name,l,r)=>result.checks.push({name,ok:Number.isFinite(l)&&Number.isFinite(r)&&Math.abs(l-r)<=1e-7*Math.max(1,Math.abs(l),Math.abs(r))});
 if(result.pump){const stages=result.pump.staged?result.pump.stages:[result.pump];for(const [i,z]of stages.entries())check('volume = taxa × tempo, etapa '+(i+1),z.volume,z.rate*z.hours);}
 if(result.mix){const z=result.mix;check('soma de volumes',z.volume,z.base+z.glucose+z.sodium);check('NaCl final mg/mL',9,(z.base*9+z.sodium*x.stockNa*10)/z.volume);check('glicose final mg/mL',x.targetGlucose*10,z.glucose*x.stockGlucose*10/z.volume);}
 if(loss!==null&&x.lossVolume>0)check('perdas = taxa × prazo',x.lossVolume,loss*x.lossHours);
 if(result.checks.some(z=>!z.ok)){result.pump=null;result.planPending='Falha de conferência matemática: não utilizar programação.';}
 return result;
}
root.Hydration={daily,hourly421,maintenance,mix,calculate,assess,version:'2026-11-01'};if(typeof module!=='undefined')module.exports=root.Hydration;
})(typeof window!=='undefined'?window:globalThis);
