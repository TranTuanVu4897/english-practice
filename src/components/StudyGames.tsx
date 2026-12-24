import { useEffect, useMemo, useRef, useState } from 'react';
import { createSpellingMask, isCorrectAnswer, progressKey, selectMatchingItems, type Learner, type Progress, type VocabularyItem } from '../lib/domain';
import { createBuilderPuzzle, createMemoryDeck, createMemoryState, isBuilderCorrect, memoryReducer, shuffle, type GameMode } from '../lib/games';
import './games.css';
import { Bingo, Hunt, Listening, Sorting } from './AdvancedGames';

export const gameChoices: {mode:GameMode;title:string;short:string;icon:string;tag:string;description:string;color:string}[] = [
 {mode:'flashcard',title:'Lật thẻ khám phá',short:'Lật thẻ',icon:'🎴',tag:'LÀM QUEN',description:'Chạm để khám phá, nghe và làm quen với từ mới.',color:'peach'},
 {mode:'spelling',title:'Nhìn hình, viết chữ',short:'Viết chữ',icon:'Aa',tag:'THỬ TÀI',description:'Điền từng chữ nhỏ. Chưa nhớ thì mình cùng gợi ý nhé!',color:'mint'},
 {mode:'matching',title:'Tìm đúng bạn',short:'Ghép hình',icon:'🧩',tag:'KẾT NỐI',description:'Đọc một từ rồi tìm đúng bức hình của bạn ấy.',color:'lavender'},
 {mode:'builder',title:'Xếp chữ thành từ',short:'Xếp chữ',icon:'🔤',tag:'GHÉP TỪ',description:'Chạm từng chữ, xếp vào ô và khám phá từ bí mật.',color:'butter'},
 {mode:'memory',title:'Lật cặp bí mật',short:'Lật cặp',icon:'✨',tag:'GHI NHỚ',description:'Một thẻ chữ, một thẻ hình. Cùng tìm những cặp bạn nhé!',color:'sky'},
 {mode:'listening',title:'Nghe và chọn hình',short:'Nghe từ',icon:'🎧',tag:'LẮNG NGHE',description:'Nghe một từ bí mật rồi tìm đúng bức hình nhé.',color:'peach'},
 {mode:'bingo',title:'Bingo từ vựng',short:'Bingo',icon:'🎯',tag:'BINGO!',description:'Nghe hoặc đọc từ, chạm đúng hình và nối đủ một hàng.',color:'butter'},
 {mode:'sorting',title:'Phân loại vào giỏ',short:'Phân loại',icon:'🧺',tag:'XẾP NHÓM',description:'Đưa mỗi người bạn về chiếc giỏ phù hợp nhé.',color:'mint'},
 {mode:'hunt',title:'Tìm đồ vật trong tranh',short:'Tìm đồ vật',icon:'🔎',tag:'THÁM HIỂM',description:'Nhìn quanh căn phòng và tìm đồ vật được gọi tên.',color:'sky'},
];

export interface RecordOptions {
 assisted?:boolean; firstTry?:boolean; inferred?:boolean; practice?:boolean;
 responseMode?:'self-report'|'typed'|'letter-choice'|'image-choice'|'tiles'|'memory'|'audio-choice'|'bingo-audio'|'bingo-read'|'category-choice'|'scene-choice'; choiceCount?:number;
}
type RecordAnswer=(item:VocabularyItem,skill:'recognition'|'spelling',correct:boolean,options?:RecordOptions)=>void;
type QuestionProps={item:VocabularyItem;onRecord:RecordAnswer;onNext:()=>void;};

function Picture({item,className=''}:{item:VocabularyItem;className?:string}){
 const [failed,setFailed]=useState(false);
 return item.image&&!failed?<img className={className} src={item.image} alt="Hình minh họa" onError={()=>setFailed(true)}/>:<div className="game-missing" role="status">🖼️<span>Hình chưa tải được. Bé có thể bỏ qua nhé.</span></div>;
}

export default function StudyGames({mode,items,learner,progress,difficulty,memoryPairs,onRecord,onComplete,onFinish,onChoose,completedCount}:{
 mode:GameMode;items:VocabularyItem[];learner:Learner;progress:Progress;difficulty:number;memoryPairs:number;
 onRecord:RecordAnswer;onComplete:()=>void;onFinish:()=>void;onChoose:()=>void;completedCount:number;
}){
 const [index,setIndex]=useState(0);const [done,setDone]=useState(false);
 const [sound,setSound]=useState(true);const [effects,setEffects]=useState(true);const [celebrationReady,setCelebrationReady]=useState(false);
 const [studyAccent,setStudyAccent]=useState(learner.accent);
 const awarded=useRef(false);const advancing=useRef(false);
 const questions=useMemo(()=>items.slice(0,5),[items]);
 const item=questions[index];const game=gameChoices.find(g=>g.mode===mode)!;
 useEffect(()=>{if(done&&!awarded.current){awarded.current=true;onComplete();}},[done,onComplete]);
 useEffect(()=>{if(!done)return;const timer=setTimeout(()=>setCelebrationReady(true),500);return()=>clearTimeout(timer);},[done]);
 useEffect(()=>{advancing.current=false;},[index]);
 function next(){if(advancing.current)return;advancing.current=true;if(index+1>=questions.length)setDone(true);else setIndex(i=>i+1);}
 if(!item)return <section className="kid-game"><h1>Chưa có từ phù hợp</h1><p>Chọn một bộ từ khác để cùng chơi nhé.</p><button className="primary" onClick={onChoose}>Chọn bộ từ</button></section>;
 if(done)return <section className={`kid-game game-finished ${effects?'':'no-game-motion'}`} aria-label="Hoàn thành buổi chơi">
   <div className="reward-tree" aria-hidden="true">{completedCount>=5?'🌳':completedCount>=2?'🌿':'🌱'}</div>
   <span className="game-kicker">THÊM MỘT MẦM XANH</span><h1>{learner.name} đã hoàn thành rồi!</h1>
   <p>Mỗi lần cố gắng, khu vườn lại lớn thêm một chút.</p>
   <div className="reward-count" role="status">🌱 {completedCount} lượt chơi đã hoàn thành</div>
   <p className="game-note">Dùng gợi ý cũng là một cách học. Bé đã rất cố gắng!</p>
   <div className="game-actions"><button className="primary" disabled={!celebrationReady} onClick={onChoose}>Chơi thêm một lượt</button><button className="secondary" disabled={!celebrationReady} onClick={onFinish}>Xem hành trình</button></div>
 </section>;
 return <section className={`kid-game ${effects?'':'no-game-motion'}`} aria-label={game.title}>
   <div className="game-topline"><span className="game-label"><span aria-hidden="true">{game.icon}</span> {game.short}</span><span>{mode==='memory'?`${Math.min(memoryPairs,selectMatchingItems(items,memoryPairs).length)} cặp bạn`:mode==='bingo'?'Tìm đủ một hàng':`${index+1} / ${questions.length}`}</span></div>
   {mode!=='memory'&&mode!=='bingo'&&<div className="step-path" aria-label={`Câu ${index+1} trên ${questions.length}`}>{questions.map((q,i)=><span key={q.id} className={i<index?'step done':i===index?'step current':'step'} aria-current={i===index?'step':undefined}>{i<index?'✓':i+1}</span>)}</div>}
   <div className="game-preferences"><button aria-pressed={sound} onClick={()=>{if(sound)window.speechSynthesis?.cancel();setSound(v=>!v);}}>Âm thanh {sound?'bật':'tắt'}</button><button aria-pressed={effects} onClick={()=>setEffects(v=>!v)}>Hiệu ứng {effects?'bật':'tắt'}</button></div>
   {mode==='flashcard'&&<Flashcard key={item.id} item={item} learner={{...learner,accent:studyAccent}} onAccentChange={setStudyAccent} sound={sound} onRecord={onRecord} onNext={next}/>}
   {mode==='spelling'&&<Spelling key={item.id} item={item} level={difficulty||progress.states[progressKey(learner.id,item.id,'spelling')]?.level||1} manual={difficulty!==0} seed={index} onRecord={onRecord} onNext={next}/>}
   {mode==='matching'&&<Matching key={item.id} item={item} items={items} onRecord={onRecord} onNext={next}/>}
   {mode==='builder'&&<Builder key={item.id} item={item} onRecord={onRecord} onNext={next}/>}
   {mode==='memory'&&<Memory items={items} pairCount={memoryPairs} onRecord={onRecord} onDone={()=>setDone(true)}/>}
   {mode==='listening'&&<Listening key={item.id} item={item} items={items} learner={{...learner,accent:studyAccent}} onAccentChange={setStudyAccent} sound={sound} onRecord={onRecord} onNext={next} onChoose={onChoose}/>}
   {mode==='bingo'&&<Bingo items={items} learner={learner} sound={sound} onRecord={onRecord} onDone={()=>setDone(true)} onChoose={onChoose}/>}
   {mode==='sorting'&&<Sorting key={item.id} item={item} onRecord={onRecord} onNext={next}/>}
   {mode==='hunt'&&<Hunt key={item.id} item={item} learner={learner} sound={sound} onRecord={onRecord} onNext={next} onChoose={onChoose}/>}
 </section>;
}

function Flashcard({item,learner,sound,onRecord,onNext,onAccentChange}:QuestionProps&{learner:Learner;sound:boolean;onAccentChange:(accent:Learner['accent'])=>void}){
 const [flipped,setFlipped]=useState(false);const [accent,setAccent]=useState(learner.accent);const [status,setStatus]=useState('');
 const audio=useRef<HTMLAudioElement|null>(null);const answered=useRef(false);
 useEffect(()=>()=>{audio.current?.pause();window.speechSynthesis?.cancel();},[]);
 useEffect(()=>{if(!sound){audio.current?.pause();window.speechSynthesis?.cancel();}},[sound]);
 function speak(){
  if(!sound)return;audio.current?.pause();window.speechSynthesis?.cancel();
  const url=accent==='en-GB'?item.audioUk:item.audioUs;
  if(url){const player=new Audio(url);audio.current=player;setStatus('Âm thanh do phụ huynh cung cấp.');player.play().catch(()=>setStatus('Chưa phát được âm thanh. Bé có thể thử lại.'));return;}
  if(!('speechSynthesis' in window)){setStatus('Thiết bị chưa hỗ trợ đọc từ.');return;}
  const voice=window.speechSynthesis.getVoices().find(v=>v.lang.toLowerCase()===accent.toLowerCase());
  if(!voice){setStatus(`Thiết bị chưa có giọng ${accent==='en-GB'?'UK':'US'}. Bé vẫn có thể chơi tiếp.`);return;}
  const utterance=new SpeechSynthesisUtterance(item.term);utterance.lang=accent;utterance.voice=voice;utterance.rate=.8;
  window.speechSynthesis.speak(utterance);setStatus('Giọng đọc có sẵn trên thiết bị.');
 }
 function answer(correct:boolean){if(answered.current||!flipped)return;answered.current=true;onRecord(item,'recognition',correct,{assisted:true,firstTry:false,responseMode:'self-report'});onNext();}
 return <><h1>Chạm thẻ để khám phá nhé!</h1><button className={`discovery-card ${flipped?'is-flipped':''}`} onClick={()=>setFlipped(v=>!v)} aria-label="Lật thẻ" aria-pressed={flipped}>
  <Picture item={item}/>{flipped?<><strong>{item.term}</strong><span>{item.meaningVi}</span></>:<><strong>Đây là bạn nào nhỉ?</strong><span>Chạm để lật thẻ ↻</span></>}
 </button><div className="game-audio"><button className="secondary" onClick={speak} disabled={!sound}>🔊 Nghe phát âm</button><select aria-label="Giọng đọc" value={accent} onChange={e=>{setAccent(e.target.value as Learner['accent']);onAccentChange(e.target.value as Learner['accent']);}}><option value="en-GB">Anh Anh · UK</option><option value="en-US">Anh Mỹ · US</option></select></div>
 <p className="audio-status" role="status">{status||'Bé có thể nghe lại bất cứ lúc nào.'}</p>
 {flipped&&<details className="pronunciation"><summary>Xem phiên âm UK / US</summary><p><b>UK</b> {item.ipaUk||'Chưa có IPA'} · <b>US</b> {item.ipaUs||'Chưa có IPA'}</p></details>}
 {!flipped&&<p className="game-note">Lật thẻ rồi chọn học tiếp nhé.</p>}
 <div className="game-actions"><button className="secondary" disabled={!flipped} onClick={()=>answer(false)}>Ôn thêm nhé</button><button className="primary" disabled={!flipped} onClick={()=>answer(true)}>Đã nhớ · Tiếp →</button></div></>;
}

function Spelling({item,level:incomingLevel,manual,seed,onRecord,onNext}:QuestionProps&{level:number;manual:boolean;seed:number}){
 // Progress can change after a wrong answer. Keep this question's mask stable.
 const [level]=useState(incomingLevel);
 const mask=useMemo(()=>createSpellingMask(item.term,level,seed),[item.term,level,seed]);
 const full=level===5||mask.hiddenIndices.length===0;
 const [slots,setSlots]=useState<string[]>(()=>mask.hiddenIndices.map(()=>''));const [input,setInput]=useState('');const [active,setActive]=useState(0);
 const [choiceMode,setChoiceMode]=useState(level<=2);const [feedback,setFeedback]=useState('');const [correct,setCorrect]=useState(false);const [hint,setHint]=useState(0);
 const assisted=useRef(manual);const usedChoices=useRef(false);const tries=useRef(0);const settled=useRef(false);const lastAnswer=useRef<string|null>(null);const inputs=useRef<(HTMLInputElement|null)[]>([]);
 const currentSlot=slots.findIndex((value,i)=>i>=active&&!value)>=0?slots.findIndex((value,i)=>i>=active&&!value):slots.findIndex(v=>!v);
 const targetIndex=currentSlot<0?Math.min(active,slots.length-1):currentSlot;
 const expected=item.term[mask.hiddenIndices[targetIndex]]?.toLowerCase()||'a';
 const choices=useMemo(()=>shuffle([expected,...shuffle('abcdefghijklmnopqrstuvwxyz'.split('').filter(c=>c!==expected)).slice(0,2)]),[expected,targetIndex]);
 function fill(pos:number,value:string){if(settled.current)return;lastAnswer.current=null;setFeedback('');setSlots(values=>values.map((v,i)=>i===pos?value.slice(-1):v));setActive(Math.min(pos+1,slots.length-1));}
 function answerValue(){if(full)return input;const chars=Array.from(item.term);mask.hiddenIndices.forEach((pos,i)=>{chars[pos]=slots[i]||'';});return chars.join('');}
 function check(){
  if(settled.current)return;const answer=answerValue();if(lastAnswer.current===answer)return;lastAnswer.current=answer;
  const good=isCorrectAnswer(answer,item);onRecord(item,'spelling',good,{assisted:assisted.current||hint>0||usedChoices.current,firstTry:tries.current===0,practice:usedChoices.current,responseMode:usedChoices.current?'letter-choice':'typed',choiceCount:usedChoices.current?3:undefined});tries.current++;
  setCorrect(good);setFeedback(good?'✓ Đúng rồi! Bé làm tốt lắm.':'Thử lại nhé! Nhìn kỹ các ô chữ nào.');if(good)settled.current=true;
 }
 function skip(){if(settled.current)return;settled.current=true;onRecord(item,'spelling',false,{assisted:true,firstTry:false,responseMode:usedChoices.current?'letter-choice':'typed',practice:usedChoices.current});onNext();}
 return <><h1>{choiceMode&&!full?'Chạm chữ còn thiếu nhé!':'Bức hình này là từ gì?'}</h1><Picture item={item} className="question-picture spelling-image"/>
 <form className="kid-answer-form" onSubmit={e=>{e.preventDefault();check();}}>
 {full?<label className="whole-answer-label">Viết từ hoặc cụm từ<input className="answer-input" aria-label="Đáp án" value={input} onChange={e=>{if(settled.current)return;lastAnswer.current=null;setFeedback('');setInput(e.target.value);}} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} required readOnly={correct}/></label>:<div className="letter-slots" role="group" aria-label="Các ô chữ cần điền">{Array.from(item.term).map((char,pos)=>{
  const slot=mask.hiddenIndices.indexOf(pos);
  if(slot<0)return /\s/.test(char)?<span key={pos} className="word-space" aria-hidden="true"/>:<span key={pos} className="fixed-letter">{char}</span>;
  return choiceMode?<button key={pos} type="button" className={`letter-slot ${targetIndex===slot?'is-current':''}`} aria-label={`Chữ thiếu ${slot+1}${slots[slot]?`: ${slots[slot]}`:''}`} disabled={correct} onClick={()=>{lastAnswer.current=null;setSlots(values=>values.map((v,i)=>i===slot?'':v));setActive(slot);}}>{slots[slot]||'?'}</button>:<input key={pos} ref={el=>{inputs.current[slot]=el;}} className="letter-slot" aria-label={`Chữ thiếu ${slot+1}`} maxLength={1} value={slots[slot]} readOnly={correct} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} onChange={e=>{fill(slot,e.target.value);if(e.target.value)inputs.current[slot+1]?.focus();}} onKeyDown={e=>{if(e.key==='Backspace'&&!slots[slot])inputs.current[slot-1]?.focus();}}/>;
 })}</div>}
 {!full&&level<=2&&<><div className="letter-choices" aria-label="Chọn chữ gợi ý">{choiceMode&&choices.map(c=><button type="button" key={c} disabled={correct||slots.every(Boolean)} onClick={()=>{usedChoices.current=true;fill(targetIndex,c);}}>{c}</button>)}</div><button type="button" className="game-link" disabled={correct} onClick={()=>{setChoiceMode(v=>!v);setFeedback('');}}> {choiceMode?'Dùng bàn phím để nhập':'Chọn chữ gợi ý'}</button></>}
 <div className={`game-feedback ${correct?'is-correct':''}`} role="status">{feedback}</div>
 {correct?<button type="button" className="primary game-next" onClick={onNext}>Tiếp nào →</button>:<div className="game-actions"><button type="button" className="secondary" onClick={()=>{assisted.current=true;setHint(v=>Math.min(2,v+1));}}>💡 Gợi ý</button><button className="primary" disabled={full?!input.trim():slots.some(v=>!v)}>Kiểm tra ✓</button></div>}
 </form>{hint>0&&<p className="game-hint">{hint===1?`Gợi ý: ${item.meaningVi}`:`Cùng ghi nhớ: ${item.term}`}</p>}
 {!correct&&<button className="game-link skip-question" onClick={skip}>Ôn lại sau →</button>}
 </>;
}

function Matching({item,items,onRecord,onNext}:QuestionProps&{items:VocabularyItem[]}){
 const options=useMemo(()=>shuffle(selectMatchingItems([item,...items.filter(i=>i.id!==item.id&&i.image!==item.image)],3)),[item,items]);
 const [feedback,setFeedback]=useState('');const [correct,setCorrect]=useState(false);const [wrong,setWrong]=useState<string[]>([]);const tries=useRef(0);const settled=useRef(false);const rejected=useRef(new Set<string>());
 function choose(candidate:VocabularyItem){if(settled.current||rejected.current.has(candidate.id))return;const good=candidate.id===item.id;onRecord(item,'recognition',good,{firstTry:tries.current===0,responseMode:'image-choice',choiceCount:options.length,inferred:options.length-rejected.current.size===1});tries.current++;setFeedback(good?'✓ Tìm đúng bạn rồi!':'Bạn này chưa khớp. Thử hình khác nhé.');if(good){settled.current=true;setCorrect(true);}else {rejected.current.add(candidate.id);setWrong(v=>[...v,candidate.id]);}}
 return <><h1>Tìm hình của bạn này nhé!</h1><div className="target-word">{item.term}</div>{options.length<2?<><p className="game-hint">Bộ này cần thêm một hình khác để chơi ghép hình.</p><button className="primary" onClick={onNext}>Học tiếp →</button></>:<><div className="picture-choices">{options.map((option,i)=><button className={`${correct&&option.id===item.id?'chosen-correct':''} ${wrong.includes(option.id)?'chosen-wrong':''}`} key={option.id} aria-label={`Hình ${i+1}`} disabled={correct||wrong.includes(option.id)} onClick={()=>choose(option)}><Picture item={option}/><span>{correct&&option.id===item.id?'✓':wrong.includes(option.id)?'Thử hình khác':i+1}</span></button>)}</div><p className={`game-feedback ${correct?'is-correct':''}`} role="status">{feedback}</p>{correct&&<button className="primary game-next" onClick={onNext}>Tiếp nào →</button>}</>}
 </>;
}

function Builder({item,onRecord,onNext}:QuestionProps){
 const puzzle=useMemo(()=>createBuilderPuzzle(item),[item]);
 const [placed,setPlaced]=useState<(string|null)[]>(()=>Array(puzzle.slotCount).fill(null));const [feedback,setFeedback]=useState('');const [correct,setCorrect]=useState(false);const [hint,setHint]=useState(false);
 const attempts=useRef(0);const settled=useRef(false);const lastAnswer=useRef('');const selection=useRef<(string|null)[]>(placed);
 function place(id:string){if(settled.current||selection.current.includes(id))return;const slot=selection.current.indexOf(null);if(slot<0)return;const next=[...selection.current];next[slot]=id;selection.current=next;setPlaced(next);setFeedback('');lastAnswer.current='';}
 function remove(slot:number){if(settled.current)return;const next=[...selection.current];next[slot]=null;selection.current=next;setPlaced(next);setFeedback('');lastAnswer.current='';}
 function check(){if(settled.current)return;const signature=JSON.stringify(selection.current);if(lastAnswer.current===signature)return;lastAnswer.current=signature;const good=isBuilderCorrect(puzzle,selection.current);onRecord(item,'spelling',good,{practice:true,assisted:true,firstTry:attempts.current===0,responseMode:'tiles',choiceCount:puzzle.tokens.length});attempts.current++;setCorrect(good);setFeedback(good?'✓ Các chữ đã tìm đúng chỗ rồi!':'Sắp được rồi! Chạm một ô để đổi chữ nhé.');if(good)settled.current=true;}
 return <><h1>{puzzle.kind==='words'?'Xếp các từ vào đúng chỗ nhé!':'Xếp chữ thành từ nhé!'}</h1><Picture item={item} className="question-picture"/><p className="game-instruction">Chọn {puzzle.kind==='words'?'từ':'chữ'} bên dưới. Chạm ô đã điền để lấy lại.</p>
 <div className={`builder-slots ${puzzle.kind==='words'?'word-blocks':''}`} aria-label="Các ô xếp chữ">{puzzle.segments.map((segment,i)=>segment.kind==='fixed'?<span key={i} className={/\s/.test(segment.text)?'word-space':'fixed-letter'}>{segment.text}</span>:<button key={i} aria-label={`Ô ${segment.slotIndex+1}${placed[segment.slotIndex]?': '+puzzle.tokens.find(t=>t.id===placed[segment.slotIndex])?.text:''}`} disabled={correct} className={`builder-slot ${placed[segment.slotIndex]?'filled':''}`} onClick={()=>remove(segment.slotIndex)}>{puzzle.tokens.find(t=>t.id===placed[segment.slotIndex])?.text||'?'}</button>)}</div>
 <div className={`token-bank ${puzzle.kind==='words'?'word-blocks':''}`} aria-label="Các chữ để xếp">{puzzle.tokens.map(token=><button key={token.id} aria-label={`Chọn ${token.text}`} disabled={correct||placed.includes(token.id)} onClick={()=>place(token.id)}>{token.text}</button>)}</div>
 <p className={`game-feedback ${correct?'is-correct':''}`} role="status">{feedback}</p>
 {correct?<button className="primary game-next" onClick={onNext}>Tiếp nào →</button>:<><div className="game-actions"><button className="secondary" onClick={()=>setHint(true)}>💡 Gợi ý</button><button className="primary" disabled={placed.some(v=>v===null)} onClick={check}>Kiểm tra ✓</button></div>{hint&&<p className="game-hint">{item.meaningVi} · Bắt đầu bằng “{item.term.split(/\s+/)[0][0]}”</p>}<button className="game-link skip-question" onClick={()=>{if(settled.current)return;settled.current=true;onRecord(item,'spelling',false,{practice:true,assisted:true,firstTry:false,responseMode:'tiles'});onNext();}}>Ôn lại sau →</button></>}
 </>;
}

function Memory({items,pairCount,onRecord,onDone}:{items:VocabularyItem[];pairCount:number;onRecord:RecordAnswer;onDone:()=>void}){
 const [state,setState]=useState(()=>createMemoryState(createMemoryDeck(items,pairCount)));
 const current=useRef(state);const [feedback,setFeedback]=useState('Lật một thẻ, rồi tìm người bạn của thẻ ấy nhé.');const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 function flip(cardId:string){
  const old=current.current;const next=memoryReducer(old,{type:'flip',cardId});if(next===old)return;current.current=next;setState(next);
  if(next.turns===old.turns)return;
  const opened=next.cards.filter(c=>next.openIds.includes(c.id));
  if(next.matchedPairIds.length>old.matchedPairIds.length){const card=next.cards.find(c=>c.id===cardId)!;const item=items.find(i=>i.id===card.itemId)!;onRecord(item,'recognition',true,{practice:true,assisted:true,firstTry:false,responseMode:'memory',choiceCount:next.cards.length});setFeedback('✓ Đúng cặp bạn rồi! Cùng tìm tiếp nhé.');}
  else {for(const card of opened.filter(c=>c.kind==='text')){const item=items.find(i=>i.id===card.itemId);if(item)onRecord(item,'recognition',false,{practice:true,assisted:true,firstTry:false,responseMode:'memory',choiceCount:next.cards.length});}setFeedback('Chưa thành cặp. Cùng nhớ vị trí nhé!');}
  if(next.locked){timer.current=setTimeout(()=>{const resolved=memoryReducer(current.current,{type:'resolve'});current.current=resolved;setState(resolved);timer.current=null;setFeedback('Lật một thẻ để tìm tiếp nhé.');},1500);}
 }
 const total=state.cards.length/2;const complete=total>0&&state.matchedPairIds.length===total;
 if(total<2)return <><h1>Cần thêm bạn để lật cặp</h1><p>Bộ từ cần ít nhất hai từ có hình khác nhau.</p></>;
 return <><h1>Cùng tìm những cặp bạn nhé!</h1><p className="memory-count">Đã tìm {state.matchedPairIds.length} / {total} cặp</p>
 <div className="memory-board">{state.cards.map((card,i)=>{const matched=state.matchedPairIds.includes(card.pairId);const open=matched||state.openIds.includes(card.id);return <button className={`memory-card ${open?'is-open':''} ${matched?'is-matched':''}`} key={card.id} aria-label={open?(card.kind==='text'?`Thẻ chữ ${card.text}`:`Thẻ hình ${i+1}`):`Thẻ úp ${i+1}`} aria-pressed={open} disabled={matched||state.locked} onClick={()=>flip(card.id)}>{open?(card.kind==='text'?<span>{card.text}</span>:<Picture item={items.find(item=>item.id===card.itemId)!}/>):<><span aria-hidden="true">✦</span><small>{i+1}</small></>}{matched&&<b aria-hidden="true">✓</b>}</button>;})}</div>
 <p className="game-feedback" role="status">{feedback}</p>{state.locked&&<button className="game-link" onClick={()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;const next=memoryReducer(current.current,{type:'resolve'});current.current=next;setState(next);setFeedback('Cùng tìm cặp tiếp theo nhé.');}}>Đã xem xong · Úp thẻ</button>}
 {complete&&<button className="primary game-next" onClick={onDone}>Nhận mầm xanh 🌱</button>}
 </>;
}
