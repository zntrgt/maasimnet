import test from 'node:test';
import assert from 'node:assert/strict';
import { pensionSupport, bonusComparison, carryWarning } from '../src/annual-planning.js';
import { calculateSeverance } from '../src/termination-engine.js';

test('BES and OKS each cap eligible personal contributions independently', () => {
  assert.deepEqual(pensionSupport(0, 3303000, 12), {total:39636000,support:7927200,remaining:0});
  assert.equal(pensionSupport(39636000, 10000, 1).support,7927200);
  assert.equal(pensionSupport(0,500000,1).support,100000);
  assert.throws(() => pensionSupport(0,0,13));
  assert.throws(() => pensionSupport(-1,0,1));
});

test('bonus uses only available SGK room over two subsequent months', () => {
  const {after, annual, changes} = bonusComparison(25000000,10000000,0);
  assert.equal(after[0].pendingBonusKurus,5273000);
  assert.equal(after[1].sgkCarryAppliedKurus,4727000);
  assert.equal(after[2].sgkCarryAppliedKurus,546000);
  assert.equal(after[2].pendingBonusKurus,0);
  assert.equal(annual, changes.reduce((a,b)=>a+b,0));
  assert.equal(carryWarning(after),'');
});

test('December and November carry warnings depend on unresolved balance', () => {
  assert.match(carryWarning(bonusComparison(25000000,10000000,11).after),/Yıl sonunda/);
  assert.match(carryWarning(bonusComparison(25000000,10000000,10).after),/Yıl sonunda/);
  assert.equal(carryWarning(bonusComparison(25000000,5000000,10).after),'');
  assert.equal(carryWarning(bonusComparison(30000000,1000000,9).after),'');
  assert.equal(bonusComparison(10000000,0,2).annual,0);
});

test('alternative termination date changes service and period together', () => {
  const input = {startIso:'2025-06-01',baseGrossKurus:10000000};
  const a = calculateSeverance({...input,endIso:'2026-06-30'});
  const b = calculateSeverance({...input,endIso:'2026-07-01'});
  assert.equal(b.duration.totalDays-a.duration.totalDays,1);
  assert.equal(b.ceilingKurus-a.ceilingKurus,878110);
  assert.equal(b.netKurus-a.netKurus,960730);
});
