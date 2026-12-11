/** Semantic form submissions, not pointer clicks. Never hide scripted repetition. */
export function actionCounts(trace:{command:{kind:string};error?:string}[]){
  const byKind:Record<string,number>={};let failed=0,advances=0;
  for(const entry of trace){if(entry.command.kind==='advance'){advances++;continue;}
    byKind[entry.command.kind]=(byKind[entry.command.kind]??0)+1;if(entry.error)failed++;
  }
  const attempted=Object.values(byKind).reduce((a,b)=>a+b,0);
  return {attempted,successful:attempted-failed,failed,byKind,simulationAdvances:advances,
    basis:'One submitted intent = one action, regardless of quantity. Repeated script commands count separately. Automatic batches and clock advances cost zero further actions. Navigation and field edits excluded: lower bound on actual UI effort for this strategy, not a minimum required by the game rules.'};
}
