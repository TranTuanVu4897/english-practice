import { describe, expect, it } from 'vitest';
import { applyAttempt, completeSession, createInitialSkill, emptyProgress, progressKey, selectMatchingItems, updateSkill, type Attempt, type VocabularyItem } from '../src/lib/domain';
import { createBuilderPuzzle, reconstructBuilder, isBuilderCorrect, createMemoryDeck, createMemoryState, memoryReducer, shuffle } from '../src/lib/games';
import { validateWorkspace } from '../src/lib/cloud';

const word=(id:string,term=id,aliases:string[]=[]):VocabularyItem=>({id,term,meaningVi:'nghĩa',course:'test',unit:'1',image:`/images/${id}.jpg`,acceptedAnswers:aliases,ipaUk:'',ipaUs:''});
const attempt=(changes:Partial<Attempt>={}):Attempt=>({eventId:'e',learnerId:'kid',itemId:'cat',skill:'spelling',sessionId:'s',correct:true,assisted:false,firstTry:true,at:'2026-12-22T10:00:00Z',...changes});
function correctPlacements(puzzle:ReturnType<typeof createBuilderPuzzle>){return [...puzzle.tokens].sort((a,b)=>Number(a.id.split('-').at(-1))-Number(b.id.split('-').at(-1))).map(t=>t.id);}

describe('builder tokens and reconstruction',()=>{
  it('keeps repeated letters as individually usable tokens',()=>{
    const puzzle=createBuilderPuzzle(word('balloon'),()=>0);
    expect(puzzle.kind).toBe('letters');expect(puzzle.slotCount).toBe(7);
    expect(puzzle.tokens.filter(t=>t.text==='l')).toHaveLength(2);
    expect(puzzle.tokens.filter(t=>t.text==='o')).toHaveLength(2);
    expect(new Set(puzzle.tokens.map(t=>t.id)).size).toBe(7);
    expect(isBuilderCorrect(puzzle,correctPlacements(puzzle))).toBe(true);
  });
  it.each(['ride a bike','visit my grandma','play, play!','  let’s  play!  '])('reconstructs phrase and exact punctuation: %s',term=>{
    const puzzle=createBuilderPuzzle(word('phrase',term),()=>0);
    expect(puzzle.kind).toBe('words');
    expect(reconstructBuilder(puzzle,correctPlacements(puzzle))).toBe(term);
    expect(isBuilderCorrect(puzzle,correctPlacements(puzzle))).toBe(true);
  });
  it.each(["can't",'ice-cream','pencil!','café'])('keeps fixed punctuation while rebuilding single-word %s',term=>{
    const puzzle=createBuilderPuzzle(word('single',term),()=>.5);
    expect(puzzle.kind).toBe('letters');expect(reconstructBuilder(puzzle,correctPlacements(puzzle))).toBe(term);
  });
  it('rejects missing, reused, unknown and excess tokens',()=>{
    const p=createBuilderPuzzle(word('cat'));const ids=correctPlacements(p);
    expect(isBuilderCorrect(p,[ids[0],null,ids[2]])).toBe(false);
    expect(isBuilderCorrect(p,[ids[0],ids[0],ids[2]])).toBe(false);
    expect(isBuilderCorrect(p,['unknown',ids[1],ids[2]])).toBe(false);
    expect(isBuilderCorrect(p,[...ids,ids[0]])).toBe(false);
    expect(isBuilderCorrect(p,[...ids].reverse())).toBe(false);
  });
  it('does not create a successful puzzle for punctuation alone',()=>{
    const puzzle=createBuilderPuzzle(word('empty','!!!'));
    expect(puzzle.slotCount).toBe(0);expect(isBuilderCorrect(puzzle,[])).toBe(false);
  });
  it('shuffles a copy reproducibly and keeps all elements',()=>{
    const input=[1,2,3,4];expect(shuffle(input,()=>0)).toEqual(shuffle(input,()=>0));
    expect(input).toEqual([1,2,3,4]);expect([...shuffle(input,()=>1)].sort()).toEqual(input);
  });
});

describe('memory state machine',()=>{
  const items=[word('cat'),word('dog'),word('book'),word('chair')];
  it('starts with three distinct text/image pairs and unique IDs',()=>{
    const deck=createMemoryDeck(items,undefined,()=>.5);expect(deck).toHaveLength(6);
    expect(new Set(deck.map(c=>c.id)).size).toBe(6);
    for(const pair of new Set(deck.map(c=>c.pairId)))expect(deck.filter(c=>c.pairId===pair).map(c=>c.kind).sort()).toEqual(['image','text']);
  });
  it('filters duplicate labels, overlapping aliases, archived or missing images',()=>{
    const deck=createMemoryDeck([word('chair1','chair'),word('chair2','CHAIR'),word('sofa','sofa',['couch']),word('couch'),{...word('hidden'),archived:true},{...word('missing'),image:''}],6,()=>.9);
    expect(new Set(deck.map(c=>c.text.toLowerCase())).size).toBe(2);expect(deck).toHaveLength(4);
  });
  it('excludes different words with the identical image URL in choice and memory games',()=>{
    const cat=word('cat');const dog={...word('dog'),image:cat.image};const book=word('book');
    const choices=selectMatchingItems([cat,dog,book],3);
    expect(choices.map(item=>item.id)).toEqual(['cat','book']);
    const deck=createMemoryDeck([cat,dog,book],3,()=>.99);
    expect(deck).toHaveLength(4);
    expect(new Set(deck.filter(card=>card.kind==='image').map(card=>card.image)).size).toBe(2);
    expect(deck.filter(card=>card.itemId==='dog')).toHaveLength(0);
  });
  it('allows only one pair when the only two candidates have the same picture',()=>{
    const cat=word('cat');const dog={...word('dog'),image:cat.image};
    expect(selectMatchingItems([cat,dog],3)).toHaveLength(1);
    const deck=createMemoryDeck([cat,dog],3,()=>.99);expect(deck).toHaveLength(2);
    expect(createMemoryState(deck).matchedPairIds).toEqual([]);
    expect(selectMatchingItems([{...cat,image:'   '}],3)).toEqual([]);
  });
  it('ignores double-clicking the same card without counting a turn',()=>{
    const state=createMemoryState(createMemoryDeck(items));const opened=memoryReducer(state,{type:'flip',cardId:state.cards[0].id});
    expect(memoryReducer(opened,{type:'flip',cardId:state.cards[0].id})).toBe(opened);expect(opened.turns).toBe(0);
  });
  it('locks mismatches until explicitly resolved; third card cannot count',()=>{
    const initial=createMemoryState(createMemoryDeck(items));const first=initial.cards[0];const other=initial.cards.find(c=>c.pairId!==first.pairId)!;
    const one=memoryReducer(initial,{type:'flip',cardId:first.id});const two=memoryReducer(one,{type:'flip',cardId:other.id});
    expect(two.locked).toBe(true);expect(two.openIds).toEqual([first.id,other.id]);expect(two.turns).toBe(1);
    expect(memoryReducer(two,{type:'flip',cardId:initial.cards[2].id})).toBe(two);
    const resolved=memoryReducer(two,{type:'resolve'});expect(resolved.openIds).toEqual([]);expect(resolved.locked).toBe(false);expect(resolved.turns).toBe(1);
  });
  it('counts a matched pair once and keeps old state immutable',()=>{
    const initial=createMemoryState(createMemoryDeck(items));const snapshot=structuredClone(initial);const first=initial.cards[0];const pair=initial.cards.find(c=>c.pairId===first.pairId&&c.id!==first.id)!;
    const matched=memoryReducer(memoryReducer(initial,{type:'flip',cardId:first.id}),{type:'flip',cardId:pair.id});
    expect(matched.matchedPairIds).toEqual([first.pairId]);expect(matched.turns).toBe(1);expect(matched.locked).toBe(false);
    expect(memoryReducer(matched,{type:'flip',cardId:first.id})).toBe(matched);expect(initial).toEqual(snapshot);
  });
  it('rejects invalid decks, ignores unknown cards and unnecessary resolution',()=>{
    const deck=createMemoryDeck(items);expect(()=>createMemoryState([deck[0],deck[0]])).toThrow();expect(()=>createMemoryState([deck[0]])).toThrow();
    const state=createMemoryState(deck);expect(memoryReducer(state,{type:'flip',cardId:'missing'})).toBe(state);expect(memoryReducer(state,{type:'resolve'})).toBe(state);
  });
});

describe('practice evidence and participation rewards',()=>{
  it.each([true,false])('practice correct=%s changes no state, date or difficulty',correct=>{
    const base={...createInitialSkill(),level:4,intervalIndex:3,dueAt:'2027-01-10T00:00:00Z'};
    const event=attempt({correct,assisted:true,practice:true,gameMode:'builder',responseMode:'tiles',choiceCount:7});
    expect(updateSkill(base,event)).toBe(base);
    const progress={states:{[progressKey('kid','cat','spelling')]:base},attempts:[]};const next=applyAttempt(progress,event);
    expect(next.states).toBe(progress.states);expect(next.attempts).toEqual([event]);expect(applyAttempt(next,event)).toBe(next);
  });
  it('records new practice without creating a first skill state',()=>{
    const p=applyAttempt(emptyProgress(),attempt({practice:true,gameMode:'memory',responseMode:'memory'}));expect(p.states).toEqual({});expect(p.attempts).toHaveLength(1);
  });
  it('awards one completion per learner/session, across modes and reloads',()=>{
    const s={sessionId:'s',learnerId:'kid',mode:'builder' as const,at:'2026-12-22T10:00:00Z'};
    const first=completeSession(emptyProgress(),s);const reloaded=JSON.parse(JSON.stringify(first));
    expect(completeSession(reloaded,{...s,mode:'memory'}).completedSessions).toHaveLength(1);
    expect(completeSession(first,{...s,learnerId:'other'}).completedSessions).toHaveLength(2);
    const afterAttempt=applyAttempt(first,attempt());expect(afterAttempt.completedSessions).toEqual(first.completedSessions);expect(first.attempts).toHaveLength(0);
  });
});

describe('cloud backward compatibility and game metadata',()=>{
  const workspace=(progress=emptyProgress())=>({learners:[{id:'kid',name:'Kid',avatar:'🐻',accent:'en-GB'}],items:[word('cat')],progress});
  it('reads old progress without new optional fields',()=>{const restored=validateWorkspace(workspace(applyAttempt(emptyProgress(),attempt())));expect(restored.progress.attempts).toHaveLength(1);expect(restored.progress.completedSessions).toBeUndefined();});
  it('preserves practice metadata and completions without changing scheduled skills',()=>{
    let p=applyAttempt(emptyProgress(),attempt());const states=structuredClone(p.states);
    p=applyAttempt(p,attempt({eventId:'practice',practice:true,gameMode:'memory',responseMode:'memory',choiceCount:6}));p=completeSession(p,{sessionId:'s',learnerId:'kid',mode:'memory',at:'2026-12-22T11:00:00Z'});
    const restored=validateWorkspace(workspace(p)).progress;expect(restored.states).toEqual(states);expect(restored.attempts[1]).toEqual(p.attempts[1]);expect(restored.completedSessions).toEqual(p.completedSessions);
  });
  it.each([{gameMode:'invalid'},{responseMode:123},{choiceCount:-1},{choiceCount:1.5},{practice:'true'}])('rejects invalid event metadata %j',bad=>{const p={states:{},attempts:[{...attempt(),...bad}]};expect(()=>validateWorkspace(workspace(p as never))).toThrow();});
  it('validates completion owner and mode, deduplicates rewards',()=>{
    const s={sessionId:'s',learnerId:'kid',mode:'memory' as const,at:'2026-12-22T11:00:00Z'};const p={...emptyProgress(),completedSessions:[s,s]};expect(validateWorkspace(workspace(p)).progress.completedSessions).toHaveLength(1);
    expect(()=>validateWorkspace(workspace({...p,completedSessions:[{...s,learnerId:'other'}]}))).toThrow();
    expect(()=>validateWorkspace(workspace({...p,completedSessions:[{...s,mode:'invalid' as never}]}))).toThrow();
  });
});
