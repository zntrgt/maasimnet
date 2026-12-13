import test from 'node:test';
import assert from 'node:assert/strict';
import {benefitBreakdown,besExit} from '../src/benefit-engine.js';
import {calculatePayrollYear} from '../src/payroll-engine.js';

const exit={reason:'leave',paid:10000000,balance:13000000,statePaid:2000000,stateBalance:2500000};
test('BES hak ediş eşikleri ve stopaj',()=>{
  for(const [years,vested,rate] of [[2,0,15],[3,15,15],[5,15,15],[6,35,15],[9,35,15],[10,60,10]]){
    const result=besExit({...exit,years});
    assert.deepEqual([result.vested,result.rate],[vested,rate]);
  }
  assert.equal(besExit({...exit,years:6}).net,13398750);
  assert.equal(besExit({...exit,years:6,balance:6000000}).tax,0);
  assert.throws(()=>besExit({...exit,reason:'retire',years:9}));
  for(const reason of ['retire','death','disability']){
    const r=besExit({...exit,reason,years:reason==='retire'?10:1});
    assert.deepEqual([r.vested,r.rate,r.tax],[100,5,175000]);
  }
});
test('Yan haklar, nisan bölünmesi ve ortak tavan',()=>{
  const input={month:3,days:22,early:12,food:35000,travel:20000,health:900000,employerBes:150000};
  const r=benefitBreakdown(input);
  assert.deepEqual([r.foodGv,r.foodSgk,r.travelGv,r.insuranceExcess],[660000,489600,0,59100]);
  const card=benefitBreakdown({...input,card:true});
  assert.deepEqual([card.travelGv,card.sgkBase],[347600,280400]);
  assert.throws(()=>benefitBreakdown({...input,early:7}));
  assert.throws(()=>benefitBreakdown({...input,month:1,days:29}));
});
test('Bordro, istisna ve tavanı aşan prim devri',()=>{
  const baseGrossKurusByMonth=Array(12).fill(20000000);
  const base=calculatePayrollYear({baseGrossKurusByMonth});
  const cashAllowances=base.map(({month})=>benefitBreakdown({month,days:10,food:30000}));
  const paid=calculatePayrollYear({baseGrossKurusByMonth,cashAllowances});
  assert.equal(paid[0].sgkBaseKurus,20142000);
  assert.equal(paid[4].netKurus-base[4].netKurus,300000);
  assert.equal(paid[4].incomeTaxBaseKurus,base[4].incomeTaxBaseKurus);
  const bonus=calculatePayrollYear({baseGrossKurusByMonth,cashAllowances,extraGrossKurusByMonth:[15000000,...Array(11).fill(0)]});
  assert.equal(bonus[0].sgkBaseKurus,29727000);
  assert.equal(bonus[1].sgkCarryAppliedKurus,5415000);
  assert.throws(()=>calculatePayrollYear({baseGrossKurusByMonth,cashAllowances:[]}));
});
