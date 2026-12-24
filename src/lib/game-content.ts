import { normalizeAnswer, type VocabularyItem } from './domain';
import { validateSceneHotspots } from './advanced-games';

export const categoryCatalog = [
 {id:'school',label:'Trường học',icon:'🎒'}, {id:'home',label:'Trong nhà',icon:'🏠'},
 {id:'food',label:'Đồ ăn & thức uống',icon:'🍎'}, {id:'animals',label:'Động vật',icon:'🐾'},
 {id:'transport',label:'Đi lại',icon:'🚌'}, {id:'body',label:'Cơ thể',icon:'🖐️'},
 {id:'feelings',label:'Cảm xúc',icon:'🙂'}, {id:'activities',label:'Hoạt động',icon:'⚽'},
];
// Explicit, reviewed term lists. A course or Unit never implies a category.
const curatedTerms: Record<string,string[]> = {
 school:['classroom','table','computer','peg','pencil case','board','poster','picture','drawers','cupboard','CD player','art','maths','math','English','science','PE','music','playground','sports field','art room','computer room','gym','school bag','pencil','book','test score'],
 home:['table','chair','couch','lamp','clock','bathtub','sink','cupboard','drawers','computer','CD player','picture','kettle','freezer','candle','radio','jar'],
 food:['salad','fries','pizza','milkshake','cheese sandwich','chicken','chocolate','sweets','cake','pastries','nuts','eggs','berries','ice pop','popcorn','cream','sugar','salt','coffee','tea','fruit','vegetables','pasta','apple'],
 animals:['mammals','amphibians','worm','horse','cat','dog','bird','chicken'],
 transport:['airplane','aeroplane','boat','bus','motorcycle','cable car','truck','bike'],
 body:['skin','ear','eye','mouth','body','head','leg','nose','face','arm','hand','foot','knee'],
 feelings:['happy','sad','tired','angry','scared','brave','nervous','patient','calm','bored','hungry','thirsty','full'],
 activities:['ride a bike','ride a horse','skate','skateboard','play tennis','play football','play soccer','help my mum','help my mom','do my homework','visit my grandma','go swimming','have a music lesson','watch TV','listen to music','play with friends','read a book','write an email','write an e-mail','buy','hunt','escape','creep','fight','peck','squawk','travel','arrive','ask','check','enter','visit','let go','steal','dig up','hide','cook'],
};

export function getItemCategories(item:VocabularyItem):string[]{
 // An explicit empty list is a parent's choice to remove the default labels.
 if(item.categories!==undefined)return [...new Set(item.categories)];
 const term=normalizeAnswer(item.term);
 return Object.entries(curatedTerms).filter(([,terms])=>terms.some(t=>normalizeAnswer(t)===term)).map(([id])=>id);
}
export function categoryInfo(id:string){return categoryCatalog.find(c=>c.id===id)??{id,label:id,icon:'🧺'};}
export function hasSortingContent(item:VocabularyItem){return getItemCategories(item).length>0;}

export interface HuntSpot {id:string;term:string;x:number;y:number;width:number;height:number;}
export const cozyRoom = {
 id:'cozy-room-v1',title:'Căn phòng nhỏ',image:'/images/scenes/cozy-room.png',
 provenance:'Illustration generated for EnglishPractice on 2026-12-23; four objects visually reviewed, not a page from the school PDF.',
 spots:[
  {id:'clock',term:'clock',x:8,y:7,width:30,height:40},
  {id:'picture',term:'picture',x:56,y:8,width:40,height:37},
  {id:'chair',term:'chair',x:9,y:51,width:27,height:45},
  {id:'table',term:'table',x:48,y:56,width:49,height:40},
 ] as HuntSpot[],
};
validateSceneHotspots(cozyRoom.spots.map(spot=>({...spot,itemId:spot.term})));

export function sceneItemMatches(item:VocabularyItem,spot:HuntSpot):boolean{
 // Exact term is intentional: parent-edited aliases must not map a different
 // object onto a curated scene. Scenes describe the pictured noun, not a Unit.
 return normalizeAnswer(item.term)===normalizeAnswer(spot.term);
}
export function selectSceneItems(items:VocabularyItem[]):VocabularyItem[]{
 const selected:VocabularyItem[]=[];
 for(const spot of cozyRoom.spots){const item=items.find(i=>!i.archived&&sceneItemMatches(i,spot));if(item)selected.push(item);}
 return selected;
}
