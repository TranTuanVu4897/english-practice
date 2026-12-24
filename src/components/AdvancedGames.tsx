import { useEffect, useMemo, useRef, useState } from 'react';
import { selectMatchingItems, type Learner, type VocabularyItem } from '../lib/domain';
import { shuffle } from '../lib/games';
import { bingoReducer, createBingoState, isSortingChoiceCorrect } from '../lib/advanced-games';
import { categoryCatalog, categoryInfo, cozyRoom, getItemCategories, sceneItemMatches } from '../lib/game-content';
import { browserPronunciationEnvironment, createPronunciationPlayer, type PronunciationSnapshot } from '../lib/pronunciation';
import type { RecordOptions } from './StudyGames';
import './advanced-games.css';

type RecordAnswer=(item:VocabularyItem,skill:'recognition'|'spelling',correct:boolean,options?:RecordOptions)=>void;
type Props={item:VocabularyItem;items:VocabularyItem[];learner:Learner;sound:boolean;onRecord:RecordAnswer;onNext:()=>void;onChoose:()=>void;};

function Picture({item,onReady,onFailure}:{item:VocabularyItem;onReady?:()=>void;onFailure?:()=>void}){
 const [failed,setFailed]=useState(false);
 return failed?<span className="unavailable-picture">Hình chưa tải được</span>:<img src={item.image} alt="Hình minh họa" onLoad={onReady} onError={()=>{setFailed(true);onFailure?.();}}/>;
}

function usePictureGate(ids:string[]){
 const loaded=useRef(new Set<string>());const broken=useRef(false);const [,refresh]=useState(0);
 return {ready:ids.length>0&&!broken.current&&ids.every(id=>loaded.current.has(id)),failed:broken.current,
  isReady:()=>ids.length>0&&!broken.current&&ids.every(id=>loaded.current.has(id)),
  load:(id:string)=>{if(!loaded.current.has(id)){loaded.current.add(id);refresh(v=>v+1);}},
  fail:()=>{broken.current=true;refresh(v=>v+1);}};
}

export function usePronunciation(item:VocabularyItem,accent:Learner['accent'],sound:boolean){
 const [snapshot,setSnapshot]=useState<PronunciationSnapshot>({phase:'idle',key:'',message:''});
 const [,refreshVoices]=useState(0);const player=useRef<ReturnType<typeof createPronunciationPlayer>|null>(null);
 useEffect(()=>{const engine=createPronunciationPlayer(browserPronunciationEnvironment(),setSnapshot);player.current=engine;return()=>{player.current=null;engine.dispose();};},[]);
 useEffect(()=>{player.current?.stop();},[item.id,accent,sound]);
 useEffect(()=>{const speech=window.speechSynthesis;const update=()=>refreshVoices(v=>v+1);speech?.addEventListener('voiceschanged',update);return()=>speech?.removeEventListener('voiceschanged',update);},[]);
 return {
  snapshot,ready:sound&&snapshot.phase==='ready'&&snapshot.key===`${item.id}:${accent}`,
  isReady:()=>sound&&Boolean(player.current?.isReady(item,accent)),
  play:()=>{if(sound)player.current?.play(item,accent);},
  stop:()=>player.current?.stop(),
  available:Boolean(player.current?.canPlay(item,accent)),
 };
}

function AudioCue({audio,accent,onAccent,sound}:{audio:ReturnType<typeof usePronunciation>;accent:Learner['accent'];onAccent:(accent:Learner['accent'])=>void;sound:boolean}){
 return <div className="audio-cue"><div className="listen-mascot" aria-hidden="true">🎧</div>
  <button className="primary listen-button" disabled={!sound||audio.snapshot.phase==='playing'} onClick={audio.play}>{audio.snapshot.phase==='playing'?'Đang đọc…':audio.ready?'🔊 Nghe lại':'🔊 Nghe từ bí mật'}</button>
  <label className="accent-choice">Giọng đọc<select aria-label="Giọng cho trò nghe" value={accent} onChange={e=>onAccent(e.target.value as Learner['accent'])}><option value="en-GB">Anh Anh · UK</option><option value="en-US">Anh Mỹ · US</option></select></label>
  <p className="listen-status" role="status">{!sound?'Bật âm thanh để nghe từ nhé.':audio.snapshot.message||'Bấm loa, nghe xong rồi chọn hình nhé.'}</p>
  <p className="game-note">Âm thanh của phụ huynh hoặc giọng có sẵn đúng UK/US trên thiết bị.</p>
 </div>;
}

export function Listening({item,items,learner,sound,onRecord,onNext,onChoose,onAccentChange}:Props&{onAccentChange:(accent:Learner['accent'])=>void}){
 const [accent,setAccent]=useState(learner.accent);const audio=usePronunciation(item,accent,sound);
 const options=useMemo(()=>shuffle(selectMatchingItems([item,...items.filter(i=>i.id!==item.id)],3)),[item,items]);
 const pictures=usePictureGate(options.map(i=>i.id));
 const [feedback,setFeedback]=useState('');const [correct,setCorrect]=useState(false);const [wrong,setWrong]=useState<string[]>([]);
 const rejected=useRef(new Set<string>());const settled=useRef(false);const tries=useRef(0);
 function choose(option:VocabularyItem){if(!audio.isReady()||!pictures.isReady()||settled.current||rejected.current.has(option.id))return;
  const good=option.id===item.id;onRecord(item,'recognition',good,{practice:true,assisted:false,firstTry:tries.current===0,responseMode:'audio-choice',choiceCount:options.length});tries.current++;
  setFeedback(good?'✓ Bé nghe đúng rồi!':'Chưa đúng hình. Bé nghe lại hoặc thử hình khác nhé.');
  if(good){settled.current=true;setCorrect(true);}else{rejected.current.add(option.id);setWrong(v=>[...v,option.id]);}
 }
 return <><h1>Nghe xem người bạn nào nhé!</h1><AudioCue audio={audio} accent={accent} onAccent={a=>{audio.stop();setAccent(a);onAccentChange(a);setFeedback('');}} sound={sound}/>
 <div className={`picture-choices listening-choices ${audio.ready?'':'audio-locked'}`}>{options.map((option,i)=><button key={option.id} aria-label={`Hình nghe ${i+1}`} disabled={!audio.ready||!pictures.ready||correct||wrong.includes(option.id)} className={`${correct&&option.id===item.id?'chosen-correct':''} ${wrong.includes(option.id)?'chosen-wrong':''}`} onClick={()=>choose(option)}><Picture item={option} onReady={()=>pictures.load(option.id)} onFailure={pictures.fail}/><span>{correct&&option.id===item.id?'✓':wrong.includes(option.id)?'Thử hình khác':i+1}</span></button>)}</div>
 {pictures.failed&&<p className="game-hint" role="alert">Một hình chưa tải được. Bé chọn trò khác rồi thử lại nhé. Chưa chấm lượt này.</p>}
 <p className={`game-feedback ${correct?'is-correct':''}`} role="status">{feedback}</p>{correct?<button className="primary game-next" onClick={onNext}>Tiếp nào →</button>:<button className="game-link" onClick={onChoose}>Chọn trò khác</button>}
 </>;
}

export function Bingo({items,learner,sound,onRecord,onDone,onChoose}:{items:VocabularyItem[];learner:Learner;sound:boolean;onRecord:RecordAnswer;onDone:()=>void;onChoose:()=>void}){
 const [state,setState]=useState(()=>createBingoState(items));const current=useRef(state);
 const [promptMode,setPromptMode]=useState<'audio'|'text'>('audio');const [accent,setAccent]=useState(learner.accent);const [feedback,setFeedback]=useState('');
 const target=state?.board.find(i=>i.id===state.callOrder[state.callIndex])??items[0];
 const audio=usePronunciation(target,accent,sound&&promptMode==='audio');
 const pictures=usePictureGate(state?.board.map(i=>i.id)??[]);
 const ready=promptMode==='text'||audio.ready;
 if(!state)return <><h1>Cần ít nhất 4 hình khác nhau để chơi Bingo</h1><button className="secondary" onClick={onChoose}>Chọn bộ từ khác</button></>;
 const answered=state.markedIds.includes(target.id);
 function mark(itemId:string){const old=current.current;if(!old||old.won||!pictures.isReady()||(promptMode==='audio'&&!audio.isReady()))return;
  const next=bingoReducer(old,{type:'mark',itemId});if(next===old)return;current.current=next;setState(next);
  const event=next.attempts[next.attempts.length-1];onRecord(target,'recognition',event.correct,{practice:true,firstTry:!old.attempts.some(a=>a.callIndex===old.callIndex),responseMode:promptMode==='audio'?'bingo-audio':'bingo-read',choiceCount:old.board.length-old.markedIds.length});
  setFeedback(event.correct?(next.won?'🎉 BINGO! Bé đã nối được một hàng!':'✓ Đúng ô rồi! Chọn từ tiếp theo nhé.'):'Ô này chưa đúng. Bé thử lại nhé.');
 }
 function nextCall(){const old=current.current;if(!old)return;const next=bingoReducer(old,{type:'next'});if(next!==old){audio.stop();current.current=next;setState(next);setFeedback('');}}
 return <><h1>Bingo · Tìm đủ một hàng!</h1><div className="bingo-prompt-mode" role="group" aria-label="Cách gọi Bingo"><button className="secondary" aria-pressed={promptMode==='audio'} onClick={()=>{audio.stop();setPromptMode('audio');}}>🎧 Nghe từ</button><button className="secondary" aria-pressed={promptMode==='text'} onClick={()=>{audio.stop();setPromptMode('text');}}>👀 Nhìn chữ</button></div>
 {promptMode==='audio'?<AudioCue audio={audio} accent={accent} onAccent={a=>{audio.stop();setAccent(a);}} sound={sound}/>:<><p className="game-instruction">Tìm hình của từ này trên bảng nhé:</p><div className="target-word">{target.term}</div></>}
 <p className="bingo-count">Đã đánh dấu {state.markedIds.length} ô · Hàng ngang, dọc hoặc chéo đều được.</p>
 <div className={`bingo-board board-${state.side}`}>{state.board.map((item,i)=>{const marked=state.markedIds.includes(item.id);const rejected=state.attempts.some(a=>a.callIndex===state.callIndex&&a.itemId===item.id&&!a.correct);return <button key={item.id} aria-label={`Ô Bingo ${i+1}${marked?' đã đánh dấu':''}`} disabled={!ready||!pictures.ready||state.won||marked||rejected||answered} className={`${marked?'bingo-marked':''} ${rejected?'bingo-rejected':''}`} onClick={()=>mark(item.id)}><Picture item={item} onReady={()=>pictures.load(item.id)} onFailure={pictures.fail}/><span>{marked?'✓':i+1}</span></button>;})}</div>
 {pictures.failed&&<p className="game-hint" role="alert">Một hình chưa tải được. Bé chọn trò khác rồi thử lại nhé. Chưa chấm lượt này.</p>}
 <p className={`game-feedback ${answered?'is-correct':''}`} role="status">{feedback}</p>
 {state.won?<button className="primary game-next" onClick={onDone}>Nhận mầm xanh 🌱</button>:answered?<button className="primary game-next" onClick={nextCall}>Từ tiếp theo →</button>:<button className="game-link" onClick={onChoose}>Chọn trò khác</button>}
 </>;
}

export function Sorting({item,onRecord,onNext}:Pick<Props,'item'|'onRecord'|'onNext'>){
 const accepted=useMemo(()=>getItemCategories(item),[item]);
 const options=useMemo(()=>shuffle([accepted[0],...shuffle(categoryCatalog.map(c=>c.id).filter(id=>!accepted.includes(id))).slice(0,3)]).filter(Boolean),[accepted]);
 const [feedback,setFeedback]=useState('');const [correct,setCorrect]=useState(false);const [wrong,setWrong]=useState<string[]>([]);const rejected=useRef(new Set<string>());const settled=useRef(false);const tries=useRef(0);
 function choose(category:string){if(settled.current||rejected.current.has(category))return;const good=isSortingChoiceCorrect(category,accepted,options);
  onRecord(item,'recognition',good,{practice:true,firstTry:tries.current===0,responseMode:'category-choice',choiceCount:options.length});tries.current++;
  setFeedback(good?'✓ Đúng nhóm rồi!':'Nhóm này chưa phù hợp. Mình thử nhóm khác nhé.');if(good){settled.current=true;setCorrect(true);}else{rejected.current.add(category);setWrong(v=>[...v,category]);}
 }
 return <><h1>Bạn này thuộc nhóm nào?</h1><div className="sorting-object"><Picture item={item}/><strong>{item.term}</strong></div><p className="game-instruction">Chạm vào một chiếc giỏ phù hợp nhé.</p>
 <div className="category-baskets">{options.map(id=>{const info=categoryInfo(id);return <button key={id} disabled={correct||wrong.includes(id)} className={correct&&accepted.includes(id)?'basket-correct':''} onClick={()=>choose(id)}><span aria-hidden="true">{info.icon}</span><strong>{info.label}</strong>{wrong.includes(id)&&<small>Thử giỏ khác</small>}</button>;})}</div>
 <p className={`game-feedback ${correct?'is-correct':''}`} role="status">{feedback}</p>{correct&&<button className="primary game-next" onClick={onNext}>Tiếp nào →</button>}
 </>;
}

export function Hunt({item,learner,sound,onRecord,onNext,onChoose}:Pick<Props,'item'|'learner'|'sound'|'onRecord'|'onNext'|'onChoose'>){
 const [loaded,setLoaded]=useState(false);const [failed,setFailed]=useState(false);const [feedback,setFeedback]=useState('');const [correct,setCorrect]=useState(false);const [wrong,setWrong]=useState<string[]>([]);
 const audio=usePronunciation(item,learner.accent,sound);const settled=useRef(false);const rejected=useRef(new Set<string>());const tries=useRef(0);
 function choose(spot:typeof cozyRoom.spots[number]){if(!loaded||settled.current||rejected.current.has(spot.id))return;const good=sceneItemMatches(item,spot);
  onRecord(item,'recognition',good,{practice:true,firstTry:tries.current===0,responseMode:'scene-choice',choiceCount:cozyRoom.spots.length});tries.current++;
  setFeedback(good?'✓ Bé tìm thấy rồi!':'Đồ vật này chưa khớp. Nhìn quanh một chút nữa nhé.');if(good){settled.current=true;setCorrect(true);}else{rejected.current.add(spot.id);setWrong(v=>[...v,spot.id]);}
 }
 return <><h1>Tìm đồ vật trong căn phòng nhé!</h1><p className="hunt-prompt">Bé tìm: <strong>{item.term}</strong></p>
 <button className="secondary hunt-read" onClick={audio.play} disabled={!sound||!audio.available||audio.snapshot.phase==='playing'}>🔊 Đọc yêu cầu</button>
 <div className="hunt-scene"><img src={cozyRoom.image} alt="Căn phòng có bốn đồ vật để bé khám phá" onLoad={()=>setLoaded(true)} onError={()=>{setLoaded(false);setFailed(true);}}/>
 {cozyRoom.spots.map((spot,i)=><button key={spot.id} className={`scene-hotspot ${correct&&sceneItemMatches(item,spot)?'spot-correct':''} ${wrong.includes(spot.id)?'spot-wrong':''}`} aria-label={`Vị trí đồ vật ${i+1}`} disabled={!loaded||correct||wrong.includes(spot.id)} style={{left:`${spot.x}%`,top:`${spot.y}%`,width:`${spot.width}%`,height:`${spot.height}%`}} onClick={()=>choose(spot)}>{correct&&sceneItemMatches(item,spot)&&<span>✓</span>}</button>)}
 </div><p className="game-note">Có thể chạm hoặc dùng Tab rồi Enter/Space để chọn đồ vật.</p>
 <p className={`game-feedback ${correct?'is-correct':''}`} role="status">{failed?'Tranh chưa tải được. Bé chọn trò khác rồi thử lại nhé.':feedback}</p>
 {correct?<button className="primary game-next" onClick={onNext}>Tiếp nào →</button>:<button className="game-link" onClick={onChoose}>Chọn trò khác</button>}
 </>;
}
