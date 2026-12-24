import type { Learner, VocabularyItem } from './domain';

export interface AudioSource {
 play():Promise<void>;pause():void;onended:(()=>void)|null;onerror:(()=>void)|null;
}
export interface PronunciationEnvironment {
 createAudio:(url:string)=>AudioSource;
 getVoices:()=>{lang:string;name:string}[];
 speak:(text:string,accent:string,voice:{lang:string;name:string},events:{end:()=>void;error:()=>void})=>void;
 cancel:()=>void;
}
export interface PronunciationSnapshot {phase:'idle'|'playing'|'ready'|'error';key:string;message:string;}
const empty:PronunciationSnapshot={phase:'idle',key:'',message:''};
export function createPronunciationPlayer(env:PronunciationEnvironment,notify:(state:PronunciationSnapshot)=>void){
 let sequence=0;let audio:AudioSource|null=null;let timer:ReturnType<typeof setTimeout>|undefined;let disposed=false;let snapshot=empty;
 const key=(item:VocabularyItem,accent:Learner['accent'])=>`${item.id}:${accent}`;
 function update(value:PronunciationSnapshot){snapshot=value;if(!disposed)notify({...value});}
 function clean(){if(timer)clearTimeout(timer);timer=undefined;if(audio){audio.onended=null;audio.onerror=null;audio.pause();audio=null;}env.cancel();}
 function stop(){sequence++;clean();update({...empty});}
 function canPlay(item:VocabularyItem,accent:Learner['accent']){if(disposed)return false;try{return Boolean((accent==='en-GB'?item.audioUk:item.audioUs)||env.getVoices().some(v=>v.lang.toLowerCase()===accent.toLowerCase()));}catch{return false;}}
 function play(item:VocabularyItem,accent:Learner['accent']){
  if(disposed)return;
  const generation=++sequence;clean();const currentKey=key(item,accent);
  update({phase:'playing',key:currentKey,message:'Đang đọc từ bí mật…'});
  const valid=()=>!disposed&&sequence===generation;
  const failure=()=>{if(!valid())return;sequence++;clean();update({phase:'error',key:currentKey,message:'Chưa phát được từ. Bé hãy thử nghe lại hoặc chọn trò khác.'});};
  const ended=()=>{if(!valid())return;if(timer)clearTimeout(timer);timer=undefined;update({phase:'ready',key:currentKey,message:'Đã đọc xong. Bé chọn hình nhé!'});};
  timer=setTimeout(failure,20000);
  try{
   const url=accent==='en-GB'?item.audioUk:item.audioUs;
   if(url){audio=env.createAudio(url);audio.onended=ended;audio.onerror=failure;audio.play().catch(failure);}
   else {const voice=env.getVoices().find(v=>v.lang.toLowerCase()===accent.toLowerCase());
    if(!voice){sequence++;clean();update({phase:'error',key:currentKey,message:`Thiết bị chưa có giọng ${accent==='en-GB'?'Anh Anh (UK)':'Anh Mỹ (US)'}. Hãy chọn giọng khác hoặc bổ sung audio.`});return;}
    env.speak(item.term,accent,voice,{end:ended,error:failure});
   }
  }catch{failure();}
 }
 return {play,stop,canPlay,getSnapshot:()=>snapshot,isReady:(item:VocabularyItem,accent:Learner['accent'])=>snapshot.phase==='ready'&&snapshot.key===key(item,accent),dispose:()=>{disposed=true;stop();}};
}

export function browserPronunciationEnvironment():PronunciationEnvironment{
 return {
  createAudio:url=>{
   const native=new Audio(url);let ended:(()=>void)|null=null;let error:(()=>void)|null=null;
   native.onended=()=>ended?.();native.onerror=()=>error?.();
   return {play:()=>native.play(),pause:()=>native.pause(),get onended(){return ended;},set onended(value){ended=value;},get onerror(){return error;},set onerror(value){error=value;}};
  },
  getVoices:()=>typeof window!=='undefined'?window.speechSynthesis?.getVoices()??[]:[],
  cancel:()=>{if(typeof window!=='undefined')window.speechSynthesis?.cancel();},
  speak:(text,accent,voice,events)=>{
   if(!window.speechSynthesis)throw Error('Speech synthesis unavailable');
   const utterance=new SpeechSynthesisUtterance(text);utterance.lang=accent;utterance.rate=.8;
   utterance.voice=voice as SpeechSynthesisVoice;utterance.onend=events.end;utterance.onerror=events.error;
   window.speechSynthesis.speak(utterance);
  },
 };
}
