import test from 'node:test';
import assert from 'node:assert/strict';
import { mustReplace } from '../scripts/add-blog.js';
test('2027 blog replacement fails loudly on absent or duplicate source text',()=>{
  assert.equal(mustReplace('prefix old suffix','old','new'),'prefix new suffix');
  assert.equal(mustReplace('old','old','$&'),'$&');
  assert.throws(()=>mustReplace('unchanged','old','new'),/expected exactly one replacement/);
  assert.throws(()=>mustReplace('old old','old','new'),/expected exactly one replacement/);
});
