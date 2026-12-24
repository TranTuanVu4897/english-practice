import {describe,it,expect} from 'vitest';
import {createBingoState,bingoReducer,hasBingo,isSortingChoiceCorrect,isPointInside,validateSceneHotspots,isHuntChoiceCorrect,type SceneHotspot} from '../src/lib/advanced-games';
import {applyAttempt,completeSession,emptyProgress,parseImport,type VocabularyItem,type GameMode} from '../src/lib/domain';
import {validateWorkspace} from '../src/lib/cloud';

const item=(id:string):VocabularyItem=>({id,term:id,meaningVi:id,course:'QA',unit:'1',image:`/images/${id}.jpg`,acceptedAnswers:[],ipaUk:'',ipaUs:''});
const items=Array.from({length:12},(_,n)=>item(`word${n}`));
const row={external_id:'cat',term:'cat',meaning_vi:'mèo',course:'QA',unit:'1',accepted_answers:[],image_ref:'/images/cat.jpg'};
const pack=(categories?:unknown)=>({manifest:{schema_version:1,source_document_id:'qa'},vocabulary:[{...row,...(categories!==undefined?{categories}:{})}]});

describe('bingo board and call eligibility',()=>{
  it('uses3x3 when9distinct candidates are available, calls every cell exactly once',()=>{
    const state=createBingoState(items,()=>.8)!;
    expect(state.side).toBe(3);expect(state.board).toHaveLength(9);expect(new Set(state.callOrder).size).toBe(9);
    expect([...state.callOrder].sort()).toEqual(state.board.map(i=>i.id).sort());
  });
  it.each([4,5,8])('uses2x2 rather than an incomplete3x3 when %s items available',count=>{
    const state=createBingoState(items.slice(0,count),()=>.8)!;expect(state.side).toBe(2);expect(state.board).toHaveLength(4);expect(state.callOrder).toHaveLength(4);
  });
  it('requires4distinct eligible pictures/labels and never rewards an empty board',()=>{
    expect(createBingoState(items.slice(0,3))).toBeNull();
    const duplicate={...items[3],image:items[0].image};expect(createBingoState([...items.slice(0,3),duplicate])).toBeNull();
    expect(createBingoState([items[0],{...items[1],term:items[0].term},items[2],items[3]])).toBeNull();
    expect(hasBingo([],2,[])).toBe(false);
  });
  it.each([[0,1,2],[0,3,6],[0,4,8],[2,4,6]])('recognizes row/column/diagonal %j',(a,b,c)=>{
    const board=items.slice(0,9);expect(hasBingo(board,3,[board[a].id,board[b].id,board[c].id])).toBe(true);
    expect(hasBingo(board,3,[board[a].id,board[b].id])).toBe(false);
  });
  it('wrongcell is not marked; repeated guesses and early next cannot generate attempts',()=>{
    const original=createBingoState(items,()=>.8)!;const wrong=original.board.find(i=>i.id!==original.callOrder[0])!;
    expect(bingoReducer(original,{type:'next'})).toBe(original);
    expect(bingoReducer(original,{type:'mark',itemId:'absent'})).toBe(original);
    const next=bingoReducer(original,{type:'mark',itemId:wrong.id});expect(next.markedIds).toEqual([]);expect(next.attempts).toEqual([{callIndex:0,itemId:wrong.id,correct:false}]);
    expect(bingoReducer(next,{type:'mark',itemId:wrong.id})).toBe(next);expect(bingoReducer(next,{type:'next'})).toBe(next);expect(original.attempts).toEqual([]);
  });
  it('correct marks once and advances onlyonecall per actual target',()=>{
    const state=createBingoState(items,()=>.8)!;const marked=bingoReducer(state,{type:'mark',itemId:state.callOrder[0]});
    expect(marked.markedIds).toEqual([state.callOrder[0]]);expect(bingoReducer(marked,{type:'mark',itemId:state.callOrder[0]})).toBe(marked);
    const next=bingoReducer(marked,{type:'next'});expect(next.callIndex).toBe(1);expect(bingoReducer(next,{type:'next'})).toBe(next);
  });
  it('checks winning mark immediately even on the final call; wonstate locks allactions',()=>{
    const board=items.slice(0,4);const target=board[1].id;
    const state={board,side:2 as const,callOrder:[board[2].id,board[3].id,board[0].id,target],callIndex:3,markedIds:[board[0].id],attempts:[],won:false};
    const winner=bingoReducer(state,{type:'mark',itemId:target});expect(winner.won).toBe(true);
    expect(bingoReducer(winner,{type:'next'})).toBe(winner);expect(bingoReducer(winner,{type:'mark',itemId:board[2].id})).toBe(winner);
  });
  it('a full legal call sequence always ends with a win and never needs a call past the board',()=>{
    for(const size of [4,9]){let state=createBingoState(items.slice(0,size),()=>.3)!;let count=0;while(!state.won&&count++<size){state=bingoReducer(state,{type:'mark',itemId:state.callOrder[state.callIndex]});if(!state.won)state=bingoReducer(state,{type:'next'});}expect(state.won).toBe(true);expect(state.callIndex).toBeLessThan(size);}
  });
});

describe('explicit sorting categories and persistence',()=>{
  it('accepts multiple curated categories only within offered choices',()=>{
    expect(isSortingChoiceCorrect('animal',['animal','pet'],['animal','pet'])).toBe(true);
    expect(isSortingChoiceCorrect('pet',['animal','pet'])).toBe(true);
    expect(isSortingChoiceCorrect('pet',['animal','pet'],['animal'])).toBe(false);
    expect(isSortingChoiceCorrect('food',['animal','pet'])).toBe(false);
    expect(isSortingChoiceCorrect('',[])).toBe(false);
  });
  it('roundtrips category IDs through source import/export/reimport without duplicate revision',()=>{
    const initial=parseImport(pack(['animal','pet','animal']));expect(initial.items[0].categories).toEqual(['animal','pet']);
    const exported=JSON.parse(JSON.stringify({items:initial.items}));const restored=parseImport(exported).items;expect(restored[0].categories).toEqual(['animal','pet']);
    const second=parseImport(pack(['animal','pet','animal']),restored);expect(second.added).toBe(0);expect(second.updated).toBe(0);expect(second.skipped).toBe(1);
  });
  it('keeps old package signatures compatible when categories are absent',()=>{const initial=parseImport(pack());expect(initial.items[0].categories).toBeUndefined();expect(parseImport(pack(),initial.items).skipped).toBe(1);});
  it('accepts an authentic legacy eight-field baseline on unchanged reimport and source updates',()=>{
    const source=parseImport(pack()).items[0];
    const legacy={...source,importBaseline:JSON.stringify([source.term,source.meaningVi,source.course,source.unit,source.image,source.acceptedAnswers,source.ipaUk,source.ipaUs])};
    expect(JSON.parse(legacy.importBaseline)).toHaveLength(8);
    expect(Object.hasOwn(legacy,'categories')).toBe(false);
    const unchanged=parseImport(pack(),[legacy]);expect(unchanged.skipped).toBe(1);expect(unchanged.updated).toBe(0);
    expect(Object.hasOwn(unchanged.items[0],'categories')).toBe(false);
    const update=pack();update.vocabulary[0].meaning_vi='updated translation';
    const changed=parseImport(update,[legacy]);expect(changed.updated).toBe(1);expect(changed.items[0].revision).toBe((legacy.revision??1)+1);
    expect(Object.hasOwn(changed.items[0],'categories')).toBe(false);expect(JSON.parse(changed.items[0].importBaseline!)).toHaveLength(8);
  });
  it('preserves explicit empty categories as a ninth field and protects added category edits',()=>{
    const tagged=parseImport(pack([])).items[0];expect(tagged.categories).toEqual([]);expect(JSON.parse(tagged.importBaseline!)).toHaveLength(9);
    expect(parseImport(pack([]),[tagged]).skipped).toBe(1);
    const untagged=parseImport(pack()).items[0];
    expect(()=>parseImport(pack(),[{...untagged,categories:[]}])).toThrow(/Xung/);
    expect(()=>parseImport(pack([]),[{...tagged,categories:['animal']}])).toThrow(/Xung/);
  });
  it('detects parent category changes as a source-import conflict',()=>{const initial=parseImport(pack(['animal']));const edited=initial.items.map(i=>({...i,categories:['pet']}));expect(()=>parseImport(pack(['animal']),edited)).toThrow(/Xung/);});
  it.each(['animal',[1],[''],['   '],Array(31).fill('animal')].map(categories=>({categories})))('rejects malformed tags $categories',({categories})=>expect(()=>parseImport(pack(categories))).toThrow());
});

describe('scene hotspot validation',()=>{
  const cat:SceneHotspot={id:'cat-spot',itemId:'cat',x:10,y:20,width:15,height:30};
  it('uses normalized image coordinates and includes actualrectangle edges',()=>{
    expect(isPointInside(cat,10,20)).toBe(true);expect(isPointInside(cat,25,50)).toBe(true);expect(isPointInside(cat,9.9,30)).toBe(false);expect(isPointInside(cat,25.1,30)).toBe(false);expect(isPointInside(cat,NaN,30)).toBe(false);
  });
  it('accepts disjoint rectangles including boundaries100 without mutation',()=>{
    const scene=[cat,{id:'book',itemId:'book',x:80,y:80,width:20,height:20}];const original=structuredClone(scene);expect(()=>validateSceneHotspots(scene)).not.toThrow();expect(scene).toEqual(original);
  });
  it.each([{x:-1},{width:0},{height:-1},{x:99,width:2},{y:99,height:2},{width:NaN},{id:''},{itemId:''}])('rejects invalid hotspot %j',changes=>expect(()=>validateSceneHotspots([{...cat,...changes}])).toThrow());
  it('rejects overlapping hotspots and duplicate identities',()=>{
    expect(()=>validateSceneHotspots([cat,{...cat,id:'second'}])).toThrow(/overlap/);
    expect(()=>validateSceneHotspots([cat,{...cat,x:50}])).toThrow(/identity/);
  });
  it('matches actualidentity or explicit spellingaliases without guessing synonym',()=>{
    expect(isHuntChoiceCorrect(item('cat'),item('cat'))).toBe(true);
    expect(isHuntChoiceCorrect({...item('colour'),acceptedAnswers:['color']},item('color'))).toBe(true);
    expect(isHuntChoiceCorrect(item('sofa'),item('couch'))).toBe(false);
  });
});

describe('newgame snapshot metadata remains practice-only',()=>{
  it.each(['listening','bingo','sorting','hunt'] as GameMode[])('preserves %s metadata, categories and reward with no mastery change',mode=>{
    const id='cat';let progress=applyAttempt(emptyProgress(),{eventId:'normal',learnerId:'kid',itemId:id,skill:'spelling',sessionId:'prior',correct:true,assisted:false,firstTry:true,at:'2026-12-22T00:00:00Z'});const states=structuredClone(progress.states);
    progress=applyAttempt(progress,{eventId:mode,learnerId:'kid',itemId:id,skill:'recognition',sessionId:mode,correct:false,assisted:true,firstTry:true,practice:true,gameMode:mode,responseMode:'image-choice',choiceCount:3,at:'2026-12-23T00:00:00Z'});
    progress=completeSession(progress,{sessionId:mode,learnerId:'kid',mode,at:'2026-12-23T01:00:00Z'});
    const restored=validateWorkspace({learners:[{id:'kid',name:'Kid',avatar:'🐻',accent:'en-GB'}],items:[{...item(id),categories:['animal','pet']}],progress});
    expect(restored.items[0].categories).toEqual(['animal','pet']);expect(restored.progress.states).toEqual(states);expect(restored.progress.attempts[1].gameMode).toBe(mode);expect(restored.progress.completedSessions?.[0].mode).toBe(mode);
    expect(completeSession(restored.progress,progress.completedSessions![0]).completedSessions).toHaveLength(1);
  });
});
