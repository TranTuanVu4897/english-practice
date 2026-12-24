// Dependency-free checks runnable with Node 24 while package installation is pending.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAnswer, isCorrectAnswer, createSpellingMask, createInitialSkill,
  updateSkill, emptyProgress, applyAttempt, progressKey, parseImport,
} from '../src/lib/domain.ts';

const word = { id:'apple',term:'apple',meaningVi:'quả táo',course:'QA',unit:'Unit 1',image:'/images/apple.svg',acceptedAnswers:[],ipaUk:'',ipaUs:'' };
const event = (index, changes={}) => ({ eventId:String(index),learnerId:'learner-a',itemId:'apple',skill:'spelling',sessionId:'session-a',correct:true,assisted:false,firstTry:true,at:'2026-12-21T12:00:00.000Z',...changes });
const row = (changes={}) => ({ external_id:'apple-1',term:'apple',meaning_vi:'quả táo',course:'QA',unit:'Unit 1',image_ref:'/images/apple.svg',accepted_answers:[],...changes });
const pkg = (rows, documentId='qa-pdf') => ({ manifest:{schema_version:1,source_document_id:documentId},vocabulary:rows });

describe('dependency-free domain regression', () => {
  it('normalizes formatting without losing grammatical endings', () => {
    assert.equal(normalizeAnswer('  Ice   CREAM  '),'ice cream');
    assert.equal(normalizeAnswer('LET\u2019S PLAY'),"let's play");
    assert.equal(isCorrectAnswer('APPLE',word),true);
    assert.equal(isCorrectAnswer('apple',{...word,term:'apples'}),false);
    assert.equal(isCorrectAnswer('color',{...word,term:'colour',acceptedAnswers:['color']}),true);
  });
  it('does not leak the answer for one-letter words at any seeded level', () => {
    for (const level of [1,2,3,4]) for (const seed of [0,1,2]) {
      assert.ok(createSpellingMask('a',level,seed).hiddenIndices.length>0,`level=${level}, seed=${seed}`);
    }
  });
  it('keeps a level-five prompt free from visible length hints', () => {
    assert.equal(createSpellingMask('ice cream',5).display,'');
  });
  it('does not promote from assisted, retried, inferred or practice answers', () => {
    for (const flags of [{assisted:true},{firstTry:false},{inferred:true},{practice:true}]) {
      let state=createInitialSkill();
      for (let index=0;index<6;index++) state=updateSkill(state,event(index,{...flags,sessionId:`session-${index}`}));
      assert.equal(state.level,1);
    }
  });
  it('deduplicates events and isolates learners and skills', () => {
    const initial=emptyProgress();
    const once=applyAttempt(initial,event(1,{skill:'recognition'}));
    const twice=applyAttempt(once,event(1,{skill:'recognition'}));
    assert.equal(twice.attempts.length,1);
    assert.equal(twice.states[progressKey('learner-a','apple','recognition')].correct,1);
    assert.equal(twice.states[progressKey('learner-b','apple','recognition')],undefined);
    assert.equal(twice.states[progressKey('learner-a','apple','spelling')],undefined);
    assert.deepEqual(initial,{states:{},attempts:[]});
  });
  it('requires cross-session evidence and demotes after repeated failure', () => {
    let state=createInitialSkill();
    for (let index=0;index<4;index++) state=updateSkill(state,event(index));
    assert.equal(state.level,1);
    state=updateSkill(state,event(5,{sessionId:'session-b'}));
    assert.equal(state.level,2);
    state=updateSkill(state,event(6,{correct:false}));
    assert.equal(state.level,2);
    state=updateSkill(state,event(7,{correct:false}));
    assert.equal(state.level,1);
  });
  it('does not extend spaced review repeatedly from one-session repetition', () => {
    let state=updateSkill(createInitialSkill(),event(0));
    const firstDue=state.dueAt;
    for (let index=1;index<8;index++) state=updateSkill(state,event(index));
    assert.equal(state.dueAt,firstDue);
  });
  it('imports the exact same package idempotently', () => {
    const first=parseImport(pkg([row()]));
    const second=parseImport(pkg([row()]),first.items);
    assert.equal(second.added,0);
    assert.equal(second.updated,0);
    assert.equal(second.skipped,1);
    assert.deepEqual(second.items,first.items);
  });
  it('rejects duplicate source identities regardless of supplied database IDs', () => {
    assert.throws(()=>parseImport(pkg([row({id:'a'}),row({id:'b'})])));
  });
  it('does not overwrite another document by reusing its database ID', () => {
    const first=parseImport(pkg([row({id:'same'})],'doc-a'));
    const second=parseImport(pkg([row({id:'same',term:'cat'})],'doc-b'),first.items);
    assert.equal(second.items.length,2);
    assert.equal(second.items.find(item=>item.sourceDocumentId==='doc-a')?.term,'apple');
  });
});
