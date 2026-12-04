(function(){'use strict';
const $=id=>document.getElementById('patient-'+id);
const n=id=>{const s=$(id).value.trim().replace(',','.');return s!==''&&/^\d+(\.\d+)?$/.test(s)?Number(s):null;};
const f=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('pt-BR',{maximumFractionDigits:d}):'—';
const rx=(label,rows,note='')=>'<div class="rx-title">'+label+'</div>'+rows.map(x=>'<strong>'+x+'</strong>').join('')+(note?'<small>'+note+'</small>':'');
const slots={};
function slot(key,section,needle){const parent=document.querySelector('#s'+section+' .section-body');const nodes=[...parent.children];const after=nodes.find(e=>e.textContent.includes(needle))||nodes[nodes.length-1];const e=document.createElement('div');e.className='rx-output';e.dataset.calculation=key;e.setAttribute('aria-live','polite');after.after(e);slots[key]=e;}
slot('shock',2,'NICE CG84/NG29');slot('b',3,'Total 100 × P');slot('c',3,'100 × P em 6 h');slot('rch',4,'24 h; reavaliar');slot('ng',4,'Rápida por SNG');slot('nice',5,'EV após choque');slot('maintenance',6,'Acima de 20 kg');slot('gradual',6,'Taxa gradual =');slot('tig',6,'TIG =');slot('presentations',7,'NaCl equivalente');slot('mix',8,'Volume da base');slot('additives',9,'KCl, se prescrito');slot('pump',10,'Conferir: soma dos volumes');slot('glucose',11,'TIG =');slot('targets',11,'G10,0 + NaCl');slot('cases',12,'sem outros aportes');slot('exceptions',13,'Dados ausentes');slot('review',14,'Antes de encerrar');
function inputs(){const values={weight:n('weight'),ageMonths:n('age')===null?null:n('age')*($('age-unit').value==='years'?12:1),priorWeight:n('prior'),deficitPct:n('deficit'),fraction:$('fraction').value===''?null:Number($('fraction').value),plan:$('plan').value,shock:$('shock').value,hours:n('hours'),sodium:n('sodium'),lossVolume:n('loss'),lossHours:n('loss-hours'),other:n('other'),bagVolume:n('bag'),targetGlucose:Number($('target-glucose').value),stockGlucose:Number($('stock-glucose').value),stockNa:Number($('stock-na').value),grade:$('grade').value,diarrhea:$('diarrhea').value,currentShock:$('current-shock').value,conscious:$('conscious').value,eyes:$('eyes').value,thirst:$('thirst').value,skin:$('skin').value,crt:$('crt').value,perfusion:$('perfusion').value,
 cause:$('cause').value,enteral:$('enteral').value,special:$('special').value,renal:$('renal').value,senior:$('senior').value,method:$('method').value,history:$('history').value,priorBolus:n('bolus'),previousDeficit:n('previous-deficit'),historyLog:$('history-log').value,residualConfirmed:$('residual-confirmed').value,potassium:n('potassium'),glucose:n('glucose'),creatinine:n('creatinine'),urea:n('urea'),urine:n('urine'),urineHours:n('urine-hours'),ngRate:n('ng-rate'),ngLimit:n('ng-limit')};
 values.invalidFields=[...document.querySelectorAll('#patient-data input[inputmode="decimal"]')].filter(e=>e.value.trim()!==''&&n(e.id.replace('patient-',''))===null).map(e=>e.closest('label').textContent.trim());return values;}

function render(){const x=inputs();const assessment=Hydration.assess(x);let r=Hydration.calculate(x);
 const names={none:'Sem desidratação',mild:'Desidratação leve',moderate:'Desidratação moderada',severe:'Desidratação grave'};
 const evalLines=[assessment.grade?names[assessment.grade]+' — '+assessment.source+'.':'Leve/moderada/grave ainda não definidas: registre o parecer médico ou pesos confiáveis.'];
 if(assessment.measured!==null)evalLines.push('Perda ponderal medida: '+f(assessment.measured)+'% ('+names[assessment.measuredGrade]+').');
 if(assessment.who)evalLines.push('OMS para diarreia: '+({none:'sem sinais suficientes para alguma/grave; Plano A se avaliação confirmar',some:'alguma desidratação; Plano B se elegível',severe:'desidratação grave; Plano C se elegível'})[assessment.who]+'.');
 if(!assessment.grade&&assessment.who==='some')evalLines.push('A classe OMS “alguma desidratação” não distingue leve de moderada.');
 if(!assessment.who&&x.diarrhea==='yes')evalLines.push('OMS: exame incompleto; preencher estado geral, olhos, sede e prega.');
 if(assessment.conflict)evalLines.push('Divergência entre parecer, peso e/ou sinais: reavaliar; programação automática suspensa até conciliar os dados.');
 if(assessment.redFlags)evalLines.push('Sinal de alarme de perfusão, consciência ou via oral: avaliação imediata; não iniciar plano gradual/enteral automático.');
 if(x.currentShock==='yes')evalLines.push('Choque atual: estabilização e reavaliação antes do plano de reidratação.');
 if(x.currentShock==='')evalLines.push('Confirme perfusão atual antes de fechar uma programação.');
 document.getElementById('assessment-result').innerHTML=rx('CLASSIFICAÇÃO E PRÓXIMO PASSO',evalLines,'O parecer médico tem prioridade, mas sinais discordantes devem ser conciliados. Sinais ausentes não foram presumidos. Fontes complementares: OMS e RCH, listadas abaixo.');

 if(x.priorWeight!==null&&x.priorWeight<x.weight){r={valid:false,reason:'Peso anterior menor que o atual: rever pesos e balanço antes de estimar déficit.'};}
 if(x.deficitPct!==null&&x.deficitPct>20){r={valid:false,reason:'Déficit residual estimado >20%: conferir dado e avaliação especializada antes de calcular.'};}
 if($('other').value.trim()!==''&&x.other===null){r={valid:false,reason:'Informe outros aportes em mL/h com valor válido (zero se ausentes).'};}
 for(const k of ['prior','deficit','hours','sodium','loss','loss-hours','bag']){if($(k).value.trim()!==''&&n(k)===null)r={valid:false,reason:'Há um valor inválido nos campos complementares. Corrija para atualizar os resultados.'};}
 if(!r.valid){$('status').textContent=r.reason;Object.values(slots).forEach(e=>e.innerHTML='<span class="rx-empty">'+r.reason+'</span>');syncSN(x);return;}
 const context=f(r.w)+' kg · '+f(r.a)+' meses';const fraction=x.fraction===null?'não escolhida':f(x.fraction*100);const high=r.maintenanceReview?'Peso >50 kg: necessidade basal e limites exigem ajuste individual; valores teóricos, sem prescrição automática. ':'';
 const ivNote=!r.ivNormalNa?'Plano EV condicional: informar/rever sódio e estado clínico antes de fechar a prescrição. ':'Cálculo EV condicionado à avaliação clínica e demais exames. ';
 $('status').textContent=context+' · plano: '+({b:'OMS B',c:'OMS C',rch:'RCH EV',ngFast:'RCH SNG rápida',ngSlow:'RCH SNG lenta',niceOral:'NICE CG84 oral',niceIV:'NICE CG84 EV'}[x.plan]||'não selecionado')+' · manutenção escolhida '+fraction+'% · protocolos alternativos; não somar. '+high;
 slots.shock.innerHTML=rx('CHOQUE — SOMENTE SE INDICADO',[
 'NICE: SF 0,9% '+f(10*r.w)+' mL EV por alíquota de 10 mL/kg, rapidamente; reavaliar.',
 'RCH: SF 0,9% '+f(10*r.w)+'–'+f(20*r.w)+' mL EV por alíquota de 10–20 mL/kg; reavaliar.'
 ],'Não representa indicação de bolus pelo peso. Duração e limite de volume devem ser programados pela equipe; não repetir automaticamente.');
 slots.b.innerHTML=rx('OMS — ALTERNATIVAS A/B',[
 'Plano B, se alguma desidratação OMS: SRO '+f(r.b.volume)+' mL por VO/SNG em 4 h (média '+f(r.b.rate)+' mL/h).',
 'Plano A, após cada evacuação: '+(r.a<24?'SRO 50–100 mL.':r.a<=120?'SRO 100–200 mL.':'SRO pelo menos 250 mL, conforme tolerância (MSF).')
 ],'Plano B: 75 × '+f(r.w)+' = '+f(r.b.volume)+' mL. Confirmar classificação OMS, tolerância e registrar perdas novas à parte.');
 slots.c.innerHTML=rx('OMS C — SE DIARREIA COM DESIDRATAÇÃO GRAVE',[
 '1ª etapa: Ringer lactato '+f(r.c.first)+' mL EV em '+f(r.c.firstHours)+' h → '+f(r.c.firstRate)+' mL/h.',
 '2ª etapa: Ringer lactato '+f(r.c.second)+' mL EV em '+f(r.c.secondHours)+' h → '+f(r.c.secondRate)+' mL/h.',
 'Total: '+f(r.c.total)+' mL em '+f(r.c.firstHours+r.c.secondHours)+' h. SF 0,9% se RL indisponível.',
 'SRO assim que puder beber: cerca de '+f(5*r.w)+' mL/h, contabilizada e ajustada à resposta.'
 ],'Confirmar relação dos bolus prévios com a primeira etapa; não somar outra manutenção ou déficit completo. Reavaliar inicialmente a cada 15–30 min.');
 const deficitNote=x.priorWeight!==null?'Déficit pelos dois pesos = ('+f(x.priorWeight)+' − '+f(r.w)+') × 1.000 = '+f(r.deficit)+' mL ('+f(r.residualPct)+'%).':'Déficit estimado = '+f(r.w)+' × '+f(x.deficitPct)+' × 10 = '+f(r.deficit)+' mL.';
 slots.rch.innerHTML=r.w<4?rx('RCH EV',['Peso <4 kg: avaliação pediátrica antes de fechar volume e taxa.']):r.rch?rx('RCH EV — CÁLCULO CONDICIONAL',[
 'Déficit residual: '+f(r.deficit)+' mL; parcela das primeiras 24 h: '+f(r.rch.deficit)+' mL → '+f(r.rch.deficitRate)+' mL/h.',
 'Manutenção escolhida, peso de referência '+f(r.rch.referenceWeight)+' kg: '+f(r.rch.maintenanceDaily)+' mL/24 h → '+f(r.rch.maintenanceRate)+' mL/h.',
 r.other>r.rch.maintenanceRate?'Outros aportes superam a manutenção basal: rever distribuição; não reduzir automaticamente o déficit.':high?'Total teórico basal + déficit: '+f(r.rch.total)+' mL/24 h ('+f(r.rch.rate)+' mL/h).':'NaCl 0,9% + G5 pronto, se escolhido: '+f(r.rch.total)+' mL em 24 h → '+f(r.rch.rate)+' mL/h; perdas à parte.',
 ...(r.loss!==null&&r.rch.rate>=0?['Perdas separadas: '+f(x.lossVolume)+' mL em '+f(x.lossHours)+' h → '+f(r.loss)+' mL/h; aporte total durante essa janela: '+f(r.rch.withLoss)+' mL/h.']:[])
 ],deficitNote+' '+ivNote+high+'Outros aportes basais descontados: '+f(r.other)+' mL/h. Não se aplica a disnatremias ou condições especiais sem protocolo próprio.'):rx('RCH EV',['Preencha peso anterior ou déficit residual (%) para calcular a parcela de reidratação.'],ivNote);
 slots.ng.innerHTML=rx('RCH — SNG, ALTERNATIVAS CONDICIONAIS',[
 ...(r.a>=6?['Rápida, se elegível: SRO '+f(r.ngFast.low)+'–'+f(r.ngFast.high)+' mL/h por 4 h (total '+f(r.ngFast.volumeLow)+'–'+f(r.ngFast.volumeHigh)+' mL).']:['SNG rápida: lactente <6 meses exige avaliação pediátrica; sem taxa automática.']),
 ...(r.ngSlow?['Lenta, se escolhida: SRO '+f(r.ngSlow.deficit)+' mL em 6 h → '+f(r.ngSlow.rate)+' mL/h; depois, se indicado, necessidade basal '+f(r.ngSlow.maintenance)+' mL nas 18 h seguintes → '+f(r.ngSlow.maintenanceRate)+' mL/h.']:['SNG lenta: informe déficit residual para calcular.'])
 ],'Reidratação enteral; não é taxa EV. Confirmar elegibilidade, posição da sonda e tolerância. '+high);
 slots.nice.innerHTML=r.a>=60?rx('NICE CG84',['Idade ≥5 anos: fora da população do CG84; os esquemas CG84 não são calculados.']):rx('NICE CG84 — VIA ORAL OU EV',[
 ...(r.other>r.m?['Outros aportes superam a manutenção: rever volume basal antes do plano oral.']:['SRO por VO/SNG: déficit '+f(r.niceOral.deficit)+' mL + basal correspondente '+f(r.niceOral.maintenance)+' mL = '+f(r.niceOral.volume)+' mL em 4 h → '+f(r.niceOral.rate)+' mL/h.']),
 ...(r.niceIV?[r.other>r.m?'Aportes superam a manutenção basal: rever distribuição; não reduzir automaticamente o déficit.':'EV, se indicado: déficit '+f(r.niceIV.deficit)+' mL em '+f(x.hours)+' h + manutenção '+f(r.m*x.hours)+' mL − outros aportes '+f(r.other*x.hours)+' mL = '+f(r.niceIV.total)+' mL → '+f(r.niceIV.rate)+' mL/h, antes das perdas.']:['EV sem choque: déficit '+f(50*r.w)+' mL; após choque tratado: '+f(100*r.w)+' mL. Preencha choque inicial e prazo (h) para obter o esquema EV.']),
 'Após reidratação, se maior risco: considerar SRO '+f(5*r.w)+' mL após evacuação aquosa volumosa.'
 ],ivNote+high+'Solução EV isotônica conforme necessidade de glicose. Na >145: avaliação especializada, déficit geralmente em 48 h; não usar prazo automático.');
 slots.maintenance.innerHTML=rx('MANUTENÇÃO — HOLLIDAY–SEGAR DIÁRIO',[
 'Referência teórica 100%: '+f(r.daily)+' mL/24 h → '+f(r.daily/24)+' mL/h.',
 'Fração escolhida '+fraction+'%: '+f(r.daily*x.fraction)+' mL/24 h → '+f(r.m)+' mL/h; descontar os aportes basais simultâneos.'
 ],high+'Método diário ÷24, não regra aproximada 4–2–1. Manutenção não inclui déficit e perdas; não somar ao Plano C.');
 slots.gradual.innerHTML=rx('DÉFICIT E PERDAS',[
 r.deficit!==null?deficitNote:'Déficit ainda não informado: preencha peso anterior ou percentual residual.',
 r.loss!==null?'Reposição de perdas medidas: '+f(x.lossVolume)+' mL ÷ '+f(x.lossHours)+' h = '+f(r.loss)+' mL/h, apenas por '+f(x.lossHours)+' h.':'Para novas perdas: preencha volume medido (mL) e prazo (h); não presumir zero.',
 'Outros aportes basais a descontar: '+f(r.other)+' mL/h.'
 ],'Perdas por SRO se enteral; se EV, composição conforme avaliação. K somente com indicação explícita, K sérico, diurese e função renal conhecidos.');
 const glucoseRate=r.pump&&!r.pump.staged&&!r.pump.enteral?r.pump.rate:null;
 slots.tig.innerHTML=rx('TIG',glucoseRate!==null?['Se a parcela EV de '+f(glucoseRate)+' mL/h contiver G5: TIG = 50 × '+f(glucoseRate)+' ÷ ('+f(r.w)+' × 60) = '+f(50*glucoseRate/r.w/60)+' mg/kg/min.']:['G5: TIG = 50 × taxa da parcela com glicose (mL/h) ÷ '+f(r.w*60)+' = mg/kg/min. Selecione plano EV elegível para obter valor.'],'Perdas em solução sem glicose não entram no numerador.');
 const composition=()=>r.mix?rx('PREPARO MATEMÁTICO — VOLUME FINAL EXATO',[
 'Alvo: '+f(r.mix.volume)+' mL FINAIS de NaCl 0,9% + G'+f(x.targetGlucose)+'%, sem K.',
 'SF 0,9%: '+f(r.mix.base,3)+' mL + glicose '+f(x.stockGlucose)+'%: '+f(r.mix.glucose,3)+' mL + NaCl '+f(x.stockNa)+'%: '+f(r.mix.sodium,3)+' mL.',
 'Conferência: NaCl '+f(r.mix.volume*9)+' mg e glicose '+f(r.mix.volume*x.targetGlucose*10)+' mg em '+f(r.mix.volume)+' mL.'
 ],'O alvo de preparo é independente da escolha do protocolo e não muda a solução indicada nele. Preferir bolsa industrializada; estes são volumes finais incluindo aditivos, para preparo pela farmácia. Valores com 3 casas são referências aritméticas; arredondamento, assepsia, compatibilidade e prazo precisam ser conferidos. Não é expansão com NaCl concentrado.'):rx('PREPARO',['Combinação de estoque e alvo não realizável com estes três componentes; reveja as concentrações ou o volume final.']);
 slots.presentations.innerHTML=composition();slots.mix.innerHTML=composition();
 slots.additives.innerHTML=rx('KCl E OUTROS ADITIVOS',['KCl não incluído nos volumes calculados: exige dose prescrita, concentração do rótulo, K sérico, diurese e função renal.'],'Não adicionar concentrados sobre a bolsa calculada sem refazer volume final e concentrações. Exemplos fixos do PDF permanecem exemplos, não doses individualizadas.');
 const pump=r.pump;
 slots.pump.innerHTML=pump?pump.staged?rx('BOMBA — PLANO C ESCOLHIDO',pump.stages.map((z,i)=>'Etapa '+(i+1)+': volume a infundir '+f(z.volume)+' mL; taxa '+f(z.rate)+' mL/h; duração '+f(z.hours)+' h.'),'Não programar a soma em taxa única. Limite de volume e reavaliação por etapa.'):rx('PLANO ESCOLHIDO — PROGRAMAÇÃO',[
 pump.fluid+': '+f(pump.volume)+' mL em '+f(pump.hours)+' h → '+f(pump.rate)+' mL/h.',
 ...(x.bagVolume>0&&pump.rate>0&&!pump.enteral?['Bolsa de '+f(x.bagVolume)+' mL: '+Math.floor(pump.volume/x.bagVolume)+' bolsa(s) completa(s)'+(pump.volume%x.bagVolume>0.00001?' + última com '+f(pump.volume%x.bagVolume)+' mL.':'.'),
 'Cada bolsa completa: '+f(x.bagVolume/pump.rate)+' h'+(pump.volume%x.bagVolume>0.00001?'; última: '+f((pump.volume%x.bagVolume)/pump.rate)+' h.':'.')]:[])
 ],'Reversa: '+f(pump.rate)+' × '+f(pump.hours)+' ≈ '+f(pump.volume)+' mL (arredondamento de exibição). '+(pump.enteral?'Taxa média ENTERAL; não programar EV.':'Perdas em programação própria; não somar a mesma parcela duas vezes.')):rx('BOMBA',[r.planPending||'Selecione um protocolo e complete os dados correspondentes para calcular a programação.'],'NICE EV: idade <5 anos, choque inicial e prazo; RCH: déficit residual; EV geral: Na avaliado e limites basais individualizados.');
 slots.glucose.innerHTML=rx('TIG — REFERÊNCIA DE 50 mL/h PARA O PESO INFORMADO',[2.5,5,10].map(g=>'G'+f(g)+'% ('+f(g*10)+' mg/mL) a 50 mL/h: '+f(g*10*50/r.w/60)+' mg/kg/min.'),'50 mL/h é taxa demonstrativa do PDF, não a prescrição deste paciente.');
 slots.targets.innerHTML=composition();
 slots.cases.innerHTML=rx('PARA O PESO INFORMADO',['Os casos abaixo continuam fictícios (10 kg). Para '+f(r.w)+' kg, consulte os resultados em vermelho nas seções de cada protocolo.'],'Não misturar os valores dos exemplos fixos com o plano individualizado.');
 slots.exceptions.innerHTML=rx('DADOS PENDENTES',[
 !r.ivNormalNa?(x.sodium===null?'Sódio não informado: plano EV ainda condicional.':x.sodium>145?'Hipernatremia: não fechar plano EV geral; avaliação especializada e ritmo conforme tendência do Na.':'Sódio fora da faixa usual: plano específico e monitorização antes de fechar EV.'):'Sódio '+f(x.sodium)+' mmol/L: conferir demais exames, perfusão e balanço.',
 r.deficit===null?'Déficit residual não informado.':'Déficit residual informado: '+f(r.deficit)+' mL.',
 r.loss===null?'Novas perdas não definidas: informar medida e prazo.':'Perdas programadas apenas pela janela informada.',
 'Neonatos, prematuridade, CAD, desnutrição grave, cardiopatia, doença renal/hepática, queimaduras e sobrecarga exigem estratégia própria.'
 ]);
 slots.review.innerHTML=rx('CHECAGEM FINAL',[pump?'Confira solução, via, volume e taxa do plano selecionado acima; registrar início e revisão.':'Ainda não há plano selecionado completo para prescrever.','Reavaliar perfusão, peso, aceitação, diurese, perdas, eletrólitos e glicemia; encerrar a parcela do déficit corrigido.']);
 applyProtocolView(x,r,assessment);
 syncSN(x);
}

function applyProtocolView(x,r,a){
 const pending=k=>rx('APLICABILIDADE — '+({b:'OMS B',c:'OMS C',rch:'RCH EV',ngFast:'RCH SNG rápida',ngSlow:'RCH SNG lenta',niceOral:'NICE oral',niceIV:'NICE EV'})[k],r.eligibility[k].reasons,'Sem programação individual até resolver os critérios acima. As fórmulas do guia continuam disponíveis.');
 const ok=k=>r.eligibility[k].eligible;
 const safe=(k,html)=>ok(k)?html:pending(k);
 const losses=r.loss!==null?'Perdas novas: '+f(x.lossVolume)+' mL'+(x.lossVolume>0?' em '+f(x.lossHours)+' h → '+f(r.loss)+' mL/h, depois ENCERRAR esta parcela.':'; sem reposição adicional.'):'Perdas não informadas.';
 const maintMethod=x.method==='421'?'4–2–1 (aproximação horária)':'Holliday–Segar diário ÷ 24';
 slots.b.innerHTML=safe('b',rx('OMS B — APLICÁVEL',[
  'SRO '+f(r.b.volume)+' mL em 4 h → média ENTERAL '+f(r.b.rate)+' mL/h (75 mL/kg).',
  'Manter aleitamento; reavaliar em 4 h e antes se piorar. '+losses
 ],'Dar pequenas porções frequentes. Não somar outra manutenção completa ao Plano B. Preparo do sachê conforme rótulo.'));
 if(a.who==='none'&&!r.commonPending.length&&!a.redFlags&&['oral','ng'].includes(x.enteral)&&(!a.grade||a.grade==='none'))slots.b.innerHTML=rx('OMS A — SEM DESIDRATAÇÃO',[
 'Manter aleitamento/alimentação e oferecer SRO após evacuações: '+(r.a<24?'50–100 mL.':r.a<=120?'100–200 mL.':'pelo menos 250 mL, conforme tolerância (MSF).'),
 'Retornar se piora clínica, pouca urina, incapacidade de beber, prostração ou sangue nas fezes.'
 ]);
 slots.c.innerHTML=safe('c',rx('OMS C — APLICÁVEL, ETAPAS SEQUENCIAIS',[
 '1. Ringer lactato '+f(r.c.first)+' mL EV em '+f(r.c.firstHours)+' h → '+f(r.c.firstRate)+' mL/h.',
 '2. Após reavaliação: '+f(r.c.second)+' mL EV em '+f(r.c.secondHours)+' h → '+f(r.c.secondRate)+' mL/h.',
 'Total EV '+f(r.c.total)+' mL em '+f(r.c.firstHours+r.c.secondHours)+' h. SF 0,9% se RL indisponível.',
 'SRO apenas quando beber com segurança: cerca de '+f(5*r.w)+' mL/h; registrar no balanço e ajustar à resposta.'
 ],'Reavaliar frequentemente e antes da etapa 2; reclassificar ao final. Não acrescentar manutenção/novo déficit integral. Repetição da etapa inicial depende de avaliação do pulso e resposta, nunca automática.'));
 slots.rch.innerHTML=safe('rch',r.rch?rx('RCH EV — APLICÁVEL',[
 'Déficit residual '+f(r.deficit)+' mL; repor '+f(r.rch.deficit)+' mL nas primeiras 24 h → '+f(r.rch.deficitRate)+' mL/h.',
 'Manutenção '+maintMethod+', '+f((x.fraction??1)*100)+'%, peso de referência '+f(r.rch.referenceWeight)+' kg: '+f(r.rch.maintenanceDaily)+' mL/24 h → '+f(r.rch.maintenanceRate)+' mL/h.',
 'Descontar outros aportes BASAIS '+f(r.other)+' mL/h. Basal + déficit: '+f(r.rch.total)+' mL/24 h → '+f(r.rch.rate)+' mL/h.',
 'Déficit restante após 24 h: '+f(r.rch.remainingDeficit)+' mL — NÃO programado; reavaliar.',losses,
 ...(x.lossVolume>0?['Durante as primeiras '+f(Math.min(24,x.lossHours))+' h: aporte total '+f(r.rch.rate+r.loss)+' mL/h em parcelas próprias; basal/déficit continua '+f(r.rch.rate)+' mL/h até o prazo de 24 h.',...(x.lossHours>24?['Perdas ainda não repostas após 24 h: '+f(x.lossVolume-r.loss*24)+' mL; reavaliar.']:[])]:[])
 ],'Preferir NaCl 0,9% + G5 industrializado se indicada glicose. Reavaliar em até 6 h; eletrólitos/glicemia em 4–6 h se maior gravidade/perdas e ao menos diariamente em EV contínua. Bolus e líquidos já refletidos no déficit residual não são subtraídos novamente.'):'');
 let fast=safe('ngFast',rx('RCH SNG RÁPIDA — APLICÁVEL',[
 'SRO: alvo '+f(r.ngFast.volume)+' mL ('+f(x.ngRate)+' mL/kg/h × 4 h).',
 'Taxa ENTERAL '+f(r.ngFast.rate)+' mL/h, duração efetiva '+f(r.ngFast.hours)+' h; limite informado '+f(x.ngLimit)+' mL/h.',losses
 ],'Se o equipamento limita a taxa, o tempo aumenta e o volume é preservado. Rever tolerância e hidratação durante o plano; não somar manutenção integral.'));
 let slow=safe('ngSlow',r.ngSlow?rx('RCH SNG LENTA — APLICÁVEL',[
 'Primeira etapa: SRO '+f(r.ngSlow.deficit)+' mL em 6 h → '+f(r.ngSlow.rate)+' mL/h.',
 'Ao final de 6 h: reavaliar. Necessidade diária de manutenção, se ainda indicada, pode ser distribuída nas próximas 18 h; essa etapa NÃO está programada automaticamente.',losses
 ],'Confirmar posição/tolerância da sonda. Não adicionar simultaneamente a manutenção destinada à etapa posterior.'):'');
 slots.ng.innerHTML=fast+'<hr>'+slow;
 const niceOral=safe('niceOral',rx('NICE CG84 ORAL — APLICÁVEL',[
 'SRO: déficit '+f(r.niceOral.deficit)+' mL + manutenção líquida '+f(r.niceOral.maintenance)+' mL = '+f(r.niceOral.volume)+' mL em 4 h → média ENTERAL '+f(r.niceOral.rate)+' mL/h.',
 'Manutenção NICE: diário ÷ 24, '+f((x.fraction??1)*100)+'%; outros aportes basais descontados uma vez.',losses
 ],'Reavaliar durante o plano e ao final de 4 h. Após reidratação, em maior risco, considerar '+f(5*r.w)+' mL de SRO após evacuação aquosa volumosa. Não duplicar reposição medida e por episódio para a mesma perda.'));
 const niceIV=safe('niceIV',r.niceIV?rx('NICE CG84 EV — APLICÁVEL',[
 'Déficit '+f(r.niceIV.deficit)+' mL ('+(x.shock==='yes'?'100':'50')+' mL/kg) + manutenção '+f(r.niceM*x.hours)+' mL − outros aportes '+f(r.other*x.hours)+' mL.',
 'Total '+f(r.niceIV.total)+' mL em '+f(x.hours)+' h → '+f(r.niceIV.rate)+' mL/h, antes das perdas.',losses,
 ...(x.lossVolume>0?['Aporte total enquanto ambas as parcelas correm: '+f(r.niceIV.rate+r.loss)+' mL/h; encerrar cada parcela ao atingir seu próprio volume/prazo.']:[])
 ],'NaCl 0,9%, com G5 se indicada. Prazo escolhido pela equipe; CG84 não define 24 h para todos. Bolus do choque ficam registrados à parte e não são repetidos/descontados novamente. Reintroduzir SRO precocemente conforme tolerância.'):'');
 slots.nice.innerHTML=niceOral+'<hr>'+niceIV;
 slots.maintenance.innerHTML=rx('MANUTENÇÃO — MÉTODOS ALTERNATIVOS',[
 'Holliday–Segar diário: '+f(r.daily)+' mL/dia ÷ 24 = '+f(r.daily/24)+' mL/h.',
 '4–2–1: '+f(Hydration.hourly421(r.w))+' mL/h = '+f(Hydration.hourly421(r.w)*24)+' mL/dia.',
 'RCH selecionado: '+(x.method?maintMethod:'método ainda não escolhido')+'; fração '+(x.fraction===null?'a definir':f(x.fraction*100)+'%')+'. NICE mantém diário ÷ 24.'
 ],'Referências teóricas, não indicação isolada de infusão. Não somar os métodos. A fração altera apenas a manutenção; déficit e perdas são parcelas separadas. >50 kg exige individualizar neste módulo.');
 slots.gradual.innerHTML=rx('BALANÇO E PERDAS',[
 x.history==='none'?'Sem líquidos terapêuticos prévios, conforme informado.':x.history==='recorded'?'Bolus prévios '+f(x.priorBolus)+' mL; reidratação prévia '+f(x.previousDeficit)+' mL.':'Histórico de líquidos não informado.',
 r.deficit!==null?'Déficit residual calculado '+f(r.deficit)+' mL.':'Déficit residual ainda não definido.',losses,
 r.urineRate!==null?'Diurese '+f(r.urineRate)+' mL/kg/h no intervalo informado.':'Diurese numérica não informada; avaliação clínica renal permanece necessária.'
 ],'Perdas novas excluem o déficit já contabilizado. Não repor diurese habitual como perda gastrointestinal. Se VO/SNG: SRO; se EV: usualmente NaCl 0,9%, composição individualizada; K somente com prescrição e avaliação.');
 if(r.commonPending.length)slots.gradual.innerHTML=rx('BALANÇO — PENDÊNCIAS',r.commonPending);
 if(x.currentShock==='yes'&&x.special==='no')slots.shock.innerHTML=rx('CHOQUE — PRIORIDADE IMEDIATA',[
 'NICE (<5 anos com gastroenterite): '+(r.a<60&&x.cause==='ge'?'SF 0,9% '+f(10*r.w)+' mL EV rapidamente.':'verificar escopo antes de aplicar CG84.'),
 'RCH: SF 0,9% '+f(10*r.w)+'–'+f(20*r.w)+' mL por alíquota, com reavaliação imediata.',
 'Reavaliar após cada bolus: perfusão, consciência, FC/PA, ausculta, fígado e sobrecarga; considerar outras causas se refratário.'
 ],'Não esperar exames para ressuscitação indicada. Nenhuma repetição é automática. NICE: se persistir após 2 alíquotas, suporte intensivo; RCH: envolver equipe sênior a partir de 20 mL/kg e considerar suporte vasoativo a partir de 40 mL/kg.');
 else slots.shock.innerHTML=rx('PERFUSÃO',x.currentShock==='no'?['Perfusão declarada estável. Bolus não indicado automaticamente.']:['Avaliar perfusão antes do plano. Em choque, estabilização precede reidratação programada.']);
 slots.exceptions.innerHTML=rx('APLICABILIDADE DOS PROTOCOLOS',Object.entries(r.eligibility).map(([k,v])=>({b:'OMS B',c:'OMS C',rch:'RCH EV',ngFast:'RCH SNG rápida',ngSlow:'RCH SNG lenta',niceOral:'NICE oral',niceIV:'NICE EV'})[k]+': '+(v.eligible?'aplicável aos dados informados':v.reasons.join(' '))),'Hipernatremia: NICE admite SRO com via segura; a automação deste módulo exige plano individual. EV: déficit geralmente em 48 h e queda de Na <0,5 mmol/L/h sob controle seriado. As faixas operacionais de K/glicemia e o limite de peso são critérios de revisão do software, não diagnósticos universais.');
 const pump=r.pump;
 if(pump){
 const stages=pump.staged?pump.stages:[{volume:pump.volume,rate:pump.rate,hours:pump.hours}];
 slots.pump.innerHTML='<div class="rx-summary">'+stages.map((z,i)=>'<div class="rx-stage">'+(pump.staged?'<b>Etapa '+(i+1)+' · reavaliar antes de avançar</b>':'<b>'+(pump.enteral?'Via enteral · não EV':'Via intravenosa')+'</b>')+'<dl><div><dt>Volume</dt><dd>'+f(z.volume)+' mL</dd></div><div><dt>'+(pump.enteral?'Média enteral':'Taxa')+'</dt><dd>'+f(z.rate)+' mL/h</dd></div><div><dt>Tempo</dt><dd>'+f(z.hours)+' h</dd></div></dl></div>').join('')+'</div>'+slots.pump.innerHTML;
 }
 if(pump){slots.pump.innerHTML+='<small>'+pump.review+' '+losses+'</small>';slots.pump.innerHTML+='<small>Conferência independente de volume, tempo e unidades: '+(r.checks.every(c=>c.ok)?'PASSOU':'FALHOU')+'. Valores exibidos arredondados; cálculo interno sem arredondamento intermediário.</small>';}
 slots.review.innerHTML=rx('REAVALIAÇÃO E ENCERRAMENTO',[
 pump?pump.review:'Sem programação completa: resolver os critérios da diretriz escolhida.',
 'Interromper/rever diante de piora da perfusão, dispneia, edema, estertores, hepatomegalia, rebaixamento ou queda da diurese.',
 'Registrar início, volume efetivamente administrado, balanço e próxima avaliação. Encerrar déficit corrigido; retomar dieta/aleitamento e SRO conforme tolerância.'
 ]);
}

function syncSN(x){const frame=document.querySelector('#sintomaticos-sn iframe');if(!frame||!frame.contentDocument)return;const doc=frame.contentDocument,w=doc.getElementById('weight'),a=doc.getElementById('ageYears');if(w&&a){w.value=x.weight===null?'':x.weight;a.value=x.ageMonths===null?'':x.ageMonths/12;w.dispatchEvent(new Event('input',{bubbles:true}));a.dispatchEvent(new Event('input',{bubbles:true}));}}
document.querySelectorAll('#patient-data input,#patient-data select').forEach(e=>{e.addEventListener('input',render);e.addEventListener('change',render);});
document.getElementById('print-patient').addEventListener('click',()=>{render();document.body.classList.add('patient-print');window.print();});
window.addEventListener('afterprint',()=>document.body.classList.remove('patient-print'));
const sn=document.querySelector('#sintomaticos-sn iframe');if(sn)sn.addEventListener('load',()=>syncSN(inputs()));render();
})();
