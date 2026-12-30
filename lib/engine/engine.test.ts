import test from 'node:test';
import assert from 'node:assert/strict';
import {extractFeatures} from './embeddings';
import {optimizeRoute} from './optimizer';
import {SemanticCache,detectPII} from './guardrails';
import {verifyDraft,CascadeTracker} from './cascade';
import {ContextualBandit} from './bandit';
import {DEFAULT_POLICY} from './types';

const simple=[{role:'user' as const,content:'Hi, what is Python?'}];
const complex=[{role:'user' as const,content:'Derive a mathematical proof for the algorithm, analyze the security and debug TypeScript source code.'}];

test('history features grow in reasoning complexity and include drift',()=>{
  const a=extractFeatures(simple), b=extractFeatures(complex);
  assert.ok(b.complexity>a.complexity);
  assert.ok(extractFeatures([...simple,...complex]).drift>=0);
});

test('optimizer sorts by Pareto utility and enforces cost cap',()=>{
  const route=optimizeRoute(simple,{...DEFAULT_POLICY,budgetUsd:1});
  assert.ok(route.candidates.length>=6);
  assert.equal(route.selected?.eligible,true);
  assert.ok(route.candidates.every((r,i,a)=>!i||a[i-1].utility>=r.utility));
  const noBudget=optimizeRoute(simple,{budgetUsd:0,spentUsd:0});
  assert.equal(noBudget.selected,null);
  assert.equal(noBudget.budgetExhausted,true);
});

test('privacy detection locks sensitive prompts to local models',()=>{
  assert.deepEqual(detectPII('Contact me at alex@example.com'),['email']);
  assert.ok(detectPII('secret = "sk-abcdefghijklmnopqrstuvwxyz123456"').includes('apiKey'));
  const decision=optimizeRoute([{role:'user',content:'Please review alex@example.com'}],{piiLocalOnly:true});
  assert.equal(decision.piiDetected,true);
  assert.ok(decision.candidates.filter(c=>c.eligible).every(c=>c.model.id.startsWith('local-')));
});

test('latency SLA excludes models exceeding the threshold',()=>{
  const decision=optimizeRoute(simple,{maxLatencyMs:1});
  assert.equal(decision.selected,null);
  assert.ok(decision.candidates.every(c=>!c.eligible));
});

test('semantic cache returns a matching response and expires after ttl', async()=>{
  const cache=new SemanticCache(3,10);
  cache.set('hello world','Welcome!','local-small');
  assert.equal(cache.get('hello world',.94)?.response,'Welcome!');
  assert.equal(cache.get('a completely different request',1),null);
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.equal(cache.get('hello world'),null);
});

test('cascade quality verification flags invalid JSON and records wasted tokens',()=>{
  const score=verifyDraft('not valid JSON','Respond as JSON');
  assert.ok(score.quality<.64);
  const tracker=new CascadeTracker();
  tracker.record(true,67,.001,.01);
  tracker.record(false,14,.0001,.0001);
  assert.equal(tracker.escalationRate,.5);
  assert.equal(tracker.metrics.wastedDraftTokens,67);
});

test('online feedback adjusts utility bias and reset clears history',()=>{
  const b=new ContextualBandit(0);
  const vector=extractFeatures(simple).vector;
  const before=b.score('local-small',vector);
  for(let i=0;i<30;i++)b.update('local-small',vector,1);
  assert.ok(b.score('local-small',vector)>before);
  b.reset();
  assert.equal(b.count('local-small',vector),0);
});
