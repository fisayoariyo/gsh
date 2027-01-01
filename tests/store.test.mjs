import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore, validate} from '../store.mjs';

const sample = {name:'Ada',email:'ada@example.com',country:'Nigeria',role:'member',consent:true,answer:'Build a portfolio.'};
test('validates and normalizes signup details', () => {
  assert.equal(validate({...sample,email:' ADA@EXAMPLE.COM '}).email,'ada@example.com');
  assert.equal(validate({...sample,consent:false}),null);
  assert.equal(validate({...sample,email:'bad'}),null);
  assert.equal(validate({...sample,role:'admin'}),null);
  assert.equal(validate({...sample,answer:'x'.repeat(601)}),null);
});
test('answers remain private until approved and duplicate emails cannot change them', () => {
  const store = createStore(':memory:');
  try {
    store.join(validate(sample));
    store.join(validate({...sample,answer:'Changed'}));
    assert.deepEqual(store.publicAnswers(),[]);
    assert.equal(store.pending().length,1);
    store.approve(store.pending()[0].id);
    assert.equal(store.publicAnswers()[0].answer,'Build a portfolio.');
    assert.equal('email' in store.publicAnswers()[0],false);
  } finally {store.close();}
});
