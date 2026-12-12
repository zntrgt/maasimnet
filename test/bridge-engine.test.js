import test from 'node:test';
import assert from 'node:assert/strict';
import {bridge,monthsUntil,compareExit} from '../src/bridge-engine.js';
import {buildDressedGross} from '../src/termination-engine.js';
import {decisionPaths} from '../content/decision-pages.js';
import {salaries} from '../content/decision-pages.js';
import {calculatePayrollYear} from '../src/payroll-engine.js';
import {PAYROLL_PARAMETERS_2026 as pay} from '../src/parameters-2026.js';
test('Runway: balance available before month five, shortfall at month five',()=>{
  assert.deepEqual(bridge({months:5,savings:7317026,expense:1500000,income:0}),{firstGap:5,cash:0,shortfall:182974,extra:182974});
});
test('Runway: zero gap, zero months, inflation and return',()=>{
  const input={months:12,savings:100000,expense:50000,income:50000};
  assert.equal(bridge(input).firstGap,null);
  assert.equal(bridge({...input,months:0}).cash,100000);
  assert.equal(bridge({...input,inflation:80}).firstGap<12,true);
  assert.equal(Math.abs(bridge({...input,yieldRate:12}).cash-112000)<5,true);
  assert.throws(()=>bridge({...input,months:-1}));
  assert.throws(()=>bridge({...input,months:720,inflation:100}));
});
test('Partial months round up, past dates require no waiting',()=>{
  assert.equal(monthsUntil('2026-12-12','2027-01-13'),2);
  assert.equal(monthsUntil('2026-12-12','2027-01-12'),1);
  assert.equal(monthsUntil('2026-12-12','2020-01-12'),0);
});
test('Exit comparison uses same horizon and counts severance once',()=>{
  const x={period:12,delay:6,netWage:8000000,pension:3000000,afterWage:0,now:30000000,later:35000000};
  assert.deepEqual(compareExit(x),{immediate:66000000,deferred:101000000,difference:35000000});
  assert.throws(()=>compareExit({...x,delay:13}));
});
test('Regular annual benefit enters monthly dressed gross once',()=>{
  const r=buildDressedGross({baseGrossKurus:6000000,mealKurus:300000,transportKurus:200000,annualRegularBenefitsKurus:6000000,regularOtherKurus:0});
  assert.equal(r.dressedGrossKurus,7000000);
});
test('New URLs are unique and salary examples cover both sides of ceiling',()=>{
  assert.equal(new Set(decisionPaths).size,20);
  for(const n of salaries){
    const rows=calculatePayrollYear({baseGrossKurusByMonth:Array(12).fill(n*100)});
    assert.equal(rows.length,12);
    assert.ok(rows.every(row=>row.sgkBaseKurus===Math.min(n*100,pay.sgkCeilingKurus)));
  }
});
