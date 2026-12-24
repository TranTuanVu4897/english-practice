import { normalizeAnswer, selectMatchingItems, type VocabularyItem } from './domain';
export type { GameMode } from './domain';
export { completeSession } from './domain';
export function shuffle<T>(items:readonly T[],rng:()=>number=Math.random):T[]{
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const value=rng();const bounded=Number.isFinite(value)?Math.max(0,Math.min(.999999999999,value)):0;const j=Math.floor(bounded*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
export interface BuilderToken{id:string;text:string;}
export type BuilderSegment={kind:'fixed';text:string}|{kind:'slot';slotIndex:number};
export interface BuilderPuzzle{kind:'letters'|'words';answer:string;tokens:BuilderToken[];segments:BuilderSegment[];slotCount:number;}
export function createBuilderPuzzle(item:Pick<VocabularyItem,'id'|'term'>,rng:()=>number=Math.random):BuilderPuzzle{
  const words=item.term.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)??[];
  const kind=words.length>1&&/\s/u.test(item.term)?'words':'letters';
  const segments:BuilderSegment[]=[];const tokens:BuilderToken[]=[];
  const pattern=kind==='words'?/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu:/[\p{L}\p{N}]/gu;
  let cursor=0;
  for(const match of item.term.matchAll(pattern)){
    const start=match.index!;
    if(start>cursor)segments.push({kind:'fixed',text:item.term.slice(cursor,start)});
    const slotIndex=tokens.length;tokens.push({id:`${item.id}:token-${slotIndex}`,text:match[0]});segments.push({kind:'slot',slotIndex});cursor=start+match[0].length;
  }
  if(cursor<item.term.length)segments.push({kind:'fixed',text:item.term.slice(cursor)});
  return {kind,answer:item.term,tokens:shuffle(tokens,rng),segments,slotCount:tokens.length};
}
export function reconstructBuilder(puzzle:BuilderPuzzle,placedIds:readonly (string|null)[]):string{
  const tokens=new Map(puzzle.tokens.map(t=>[t.id,t.text]));
  return puzzle.segments.map(segment=>segment.kind==='fixed'?segment.text:tokens.get(placedIds[segment.slotIndex]??'')??'').join('');
}
export function isBuilderCorrect(puzzle:BuilderPuzzle,placedIds:readonly (string|null)[]):boolean{
  if(!puzzle.slotCount||placedIds.length!==puzzle.slotCount||placedIds.some(id=>!id)||new Set(placedIds).size!==puzzle.slotCount)return false;
  if(placedIds.some(id=>!puzzle.tokens.some(token=>token.id===id)))return false;
  return normalizeAnswer(reconstructBuilder(puzzle,placedIds))===normalizeAnswer(puzzle.answer);
}
export interface MemoryCard{id:string;pairId:string;itemId:string;kind:'text'|'image';text:string;image:string;}
export interface MemoryState{cards:MemoryCard[];openIds:string[];matchedPairIds:string[];turns:number;locked:boolean;}
export type MemoryAction={type:'flip';cardId:string}|{type:'resolve'};
export function createMemoryDeck(items:VocabularyItem[],pairCount=3,rng:()=>number=Math.random):MemoryCard[]{
  const count=Number.isFinite(pairCount)?Math.max(0,Math.min(6,Math.trunc(pairCount))):3;
  return shuffle(selectMatchingItems(shuffle(items,rng),count).flatMap(item=>(['text','image'] as const).map(kind=>({id:`${item.id}:memory-${kind}`,pairId:item.id,itemId:item.id,kind,text:item.term,image:item.image}))),rng);
}
export function createMemoryState(cards:MemoryCard[]):MemoryState{
  if(new Set(cards.map(card=>card.id)).size!==cards.length)throw Error('Memory card IDs must be unique.');
  const pairs=new Map<string,MemoryCard[]>();for(const card of cards)pairs.set(card.pairId,[...(pairs.get(card.pairId)??[]),card]);
  if([...pairs.values()].some(pair=>pair.length!==2||pair[0].kind===pair[1].kind))throw Error('Memory deck requires a text/image card per pair.');
  return {cards:cards.map(card=>({...card})),openIds:[],matchedPairIds:[],turns:0,locked:false};
}
export function memoryReducer(state:MemoryState,action:MemoryAction):MemoryState{
  if(action.type==='resolve')return state.locked?{...state,openIds:[],locked:false}:state;
  const card=state.cards.find(c=>c.id===action.cardId);
  if(state.locked||!card||state.openIds.includes(card.id)||state.matchedPairIds.includes(card.pairId))return state;
  if(!state.openIds.length)return {...state,openIds:[card.id]};
  const first=state.cards.find(c=>c.id===state.openIds[0])!;
  if(first.pairId===card.pairId)return {...state,openIds:[],matchedPairIds:[...state.matchedPairIds,card.pairId],turns:state.turns+1};
  return {...state,openIds:[first.id,card.id],turns:state.turns+1,locked:true};
}
