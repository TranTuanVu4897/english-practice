import { normalizeAnswer, selectMatchingItems, type VocabularyItem } from './domain';
import { shuffle } from './games';

export interface BingoAttempt{callIndex:number;itemId:string;correct:boolean;}
export interface BingoState{board:VocabularyItem[];side:2|3;callOrder:string[];callIndex:number;markedIds:string[];attempts:BingoAttempt[];won:boolean;}
export type BingoAction={type:'mark';itemId:string}|{type:'next'};
export function createBingoState(items:VocabularyItem[],rng:()=>number=Math.random):BingoState|null{
  const choices=selectMatchingItems(shuffle(items,rng),9);if(choices.length<4)return null;
  const side=choices.length>=9?3:2;const board=choices.slice(0,side*side);
  return {board,side,callOrder:shuffle(board.map(item=>item.id),rng),callIndex:0,markedIds:[],attempts:[],won:false};
}
export function hasBingo(board:readonly VocabularyItem[],side:2|3,markedIds:readonly string[]):boolean{
  if(board.length!==side*side)return false;
  const marked=new Set(markedIds);const lines:number[][]=[];
  for(let i=0;i<side;i++){lines.push(Array.from({length:side},(_,j)=>i*side+j));lines.push(Array.from({length:side},(_,j)=>j*side+i));}
  lines.push(Array.from({length:side},(_,i)=>i*side+i),Array.from({length:side},(_,i)=>i*side+(side-1-i)));
  return lines.some(line=>line.every(index=>marked.has(board[index].id)));
}
export function bingoReducer(state:BingoState,action:BingoAction):BingoState{
  if(state.won)return state;
  const target=state.callOrder[state.callIndex];if(!target)return state;
  if(action.type==='next')return state.markedIds.includes(target)&&state.callIndex<state.callOrder.length-1?{...state,callIndex:state.callIndex+1}:state;
  if(!state.board.some(item=>item.id===action.itemId)||state.markedIds.includes(action.itemId)||state.attempts.some(a=>a.callIndex===state.callIndex&&a.itemId===action.itemId))return state;
  const correct=action.itemId===target;const markedIds=correct?[...state.markedIds,action.itemId]:state.markedIds;
  return {...state,markedIds,attempts:[...state.attempts,{callIndex:state.callIndex,itemId:action.itemId,correct}],won:correct&&hasBingo(state.board,state.side,markedIds)};
}

export function isSortingChoiceCorrect(categoryId:string,acceptedCategoryIds:readonly string[],availableCategoryIds?:readonly string[]):boolean{
  return Boolean(categoryId)&&acceptedCategoryIds.includes(categoryId)&&(!availableCategoryIds||availableCategoryIds.includes(categoryId));
}
export interface SceneHotspot{id:string;itemId:string;x:number;y:number;width:number;height:number;}
export function isPointInside(hotspot:SceneHotspot,x:number,y:number):boolean{
  return Number.isFinite(x)&&Number.isFinite(y)&&x>=hotspot.x&&x<=hotspot.x+hotspot.width&&y>=hotspot.y&&y<=hotspot.y+hotspot.height;
}
export function validateSceneHotspots(hotspots:readonly SceneHotspot[]):void{
  const ids=new Set<string>();
  for(let i=0;i<hotspots.length;i++){
    const h=hotspots[i];
    if(!h.id||!h.itemId||ids.has(h.id)||![h.x,h.y,h.width,h.height].every(Number.isFinite)||h.x<0||h.y<0||h.width<=0||h.height<=0||h.x+h.width>100||h.y+h.height>100)throw Error('Invalid scene hotspot bounds or identity.');
    ids.add(h.id);
    for(const other of hotspots.slice(0,i))if(h.x<other.x+other.width&&h.x+h.width>other.x&&h.y<other.y+other.height&&h.y+h.height>other.y)throw Error('Scene hotspots overlap.');
  }
}
export function isHuntChoiceCorrect(target:VocabularyItem,chosen:VocabularyItem):boolean{
  if(target.id===chosen.id)return true;
  const labels=new Set([target.term,...target.acceptedAnswers].map(normalizeAnswer).filter(Boolean));
  return [chosen.term,...chosen.acceptedAnswers].some(term=>labels.has(normalizeAnswer(term)));
}
