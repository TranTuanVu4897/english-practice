export type Skill = 'recognition' | 'spelling';
export type GameMode = 'flashcard'|'spelling'|'matching'|'builder'|'memory'|'listening'|'bingo'|'sorting'|'hunt';
export interface CompletedSession {sessionId:string;learnerId:string;mode:GameMode;at:string;}
export interface VocabularyItem { id: string; term: string; meaningVi: string; course: string; unit: string; image: string; acceptedAnswers: string[]; ipaUk: string; ipaUs: string; audioUk?: string; audioUs?: string; source?: string; sourceDocumentId?: string; externalId?: string; sourcePage?: number; archived?: boolean; revision?: number; parentEdited?: boolean; importBaseline?: string; categories?:string[]; }
export interface Learner { id: string; name: string; avatar: string; accent: 'en-GB' | 'en-US'; }
export interface Attempt { eventId: string; learnerId: string; itemId: string; skill: Skill; sessionId: string; correct: boolean; assisted: boolean; firstTry: boolean; inferred?: boolean; practice?: boolean; gameMode?:GameMode;responseMode?:string;choiceCount?:number; at: string; }
export interface SkillState { level: number; streak: number; correct: number; incorrect: number; intervalIndex: number; dueAt: string; lastSessionId: string; promotionSessionId?: string; reviewSessionId?: string; recentResults: boolean[]; independentSessions: string[]; }
export interface Progress { states: Record<string, SkillState>; attempts: Attempt[]; completedSessions?:CompletedSession[]; }
export interface SpellingMask { display: string; hiddenIndices: number[]; letters: string[]; level: number; }
export const emptyProgress = (): Progress => ({ states: {}, attempts: [] });
export function normalizeAnswer(value: string): string { return value.normalize('NFKC').replace(/[’‘`]/g, "'").trim().replace(/\s+/g, ' ').toLocaleLowerCase('en'); }
export function isCorrectAnswer(answer: string, item: VocabularyItem): boolean { const normalized=normalizeAnswer(answer);return Boolean(normalized)&&[item.term, ...item.acceptedAnswers].some(term => normalizeAnswer(term) === normalized); }
export function createSpellingMask(term: string, level: number, seed = 0): SpellingMask {
  const letters = Array.from(term); const alpha = letters.map((c,i) => /[a-z]/i.test(c) ? i : -1).filter(i => i >= 0);
  const safeLevel = Math.max(1, Math.min(5, Math.trunc(level)));
  let hiddenIndices: number[];
  if (safeLevel === 1) hiddenIndices = alpha.length ? [alpha[Math.abs(seed) % alpha.length]] : [];
  else if (safeLevel === 2) hiddenIndices = alpha.filter((_,i) => i % 2 === Math.abs(seed)%2);
  else if (safeLevel === 3) hiddenIndices = alpha.length > 1 ? alpha.slice(1) : alpha;
  else hiddenIndices = alpha;
  if (alpha.length > 0 && hiddenIndices.length === 0) hiddenIndices = [alpha[0]];
  return { display: safeLevel === 5 ? '' : letters.map((c,i) => hiddenIndices.includes(i) ? '_' : c).join(''), hiddenIndices, letters, level: safeLevel };
}
export function createInitialSkill(): SkillState { return { level:1,streak:0,correct:0,incorrect:0,intervalIndex:-1,dueAt:new Date(0).toISOString(),lastSessionId:'',recentResults:[],independentSessions:[] }; }
export const progressKey = (learnerId: string,itemId: string,skill: Skill) => `${learnerId}:${itemId}:${skill}`;
export function updateSkill(state: SkillState, attempt: Attempt): SkillState {
  if(attempt.practice)return state;
  const next = { ...state, recentResults:[...state.recentResults], independentSessions:[...state.independentSessions] };
  const independent = !attempt.assisted && attempt.firstTry && !attempt.inferred && !attempt.practice;
  next.lastSessionId = attempt.sessionId;
  if (attempt.correct) next.correct++; else next.incorrect++;
  if (!independent) { if (!attempt.correct || attempt.assisted) { next.intervalIndex = -1; next.dueAt = new Date(Date.parse(attempt.at)+86400000).toISOString(); } return next; }
  next.recentResults = [...next.recentResults,attempt.correct].slice(-3);
  if (attempt.correct) {
    next.streak++;
    if (!next.independentSessions.includes(attempt.sessionId)) next.independentSessions.push(attempt.sessionId);
    if (next.streak >= 3 && next.independentSessions.length >= 2 && next.promotionSessionId !== attempt.sessionId) {
      next.level = Math.min(5,next.level+1); next.promotionSessionId = attempt.sessionId; next.streak = 0; next.independentSessions = [];
    }
    if(next.reviewSessionId!==attempt.sessionId){next.intervalIndex = Math.min(4,next.intervalIndex+1);next.reviewSessionId=attempt.sessionId;}
  } else {
    next.streak=0; next.independentSessions=[]; next.intervalIndex=-1;
    if (next.recentResults.filter(r => !r).length >= 2) { next.level=Math.max(1,next.level-1); next.recentResults=[]; }
  }
  const days = [1,3,7,14,30][Math.max(0,next.intervalIndex)];
  if(!attempt.correct||state.reviewSessionId!==attempt.sessionId)next.dueAt=new Date(Date.parse(attempt.at)+days*86400000).toISOString();
  return next;
}
export function applyAttempt(progress: Progress, attempt: Attempt): Progress {
  if (progress.attempts.some(a => a.eventId===attempt.eventId)) return progress;
  if(attempt.practice)return {...progress,attempts:[...progress.attempts,attempt]};
  const key=progressKey(attempt.learnerId,attempt.itemId,attempt.skill);
  return {...progress, states:{...progress.states,[key]:updateSkill(progress.states[key] ?? createInitialSkill(),attempt)},attempts:[...progress.attempts,attempt] };
}
export function completeSession(progress:Progress,session:CompletedSession):Progress{
  if(progress.completedSessions?.some(s=>s.sessionId===session.sessionId&&s.learnerId===session.learnerId))return progress;
  return {...progress,completedSessions:[...(progress.completedSessions??[]),{...session}]};
}
function contentSignature(i: VocabularyItem):string{
  // Existing workspaces store precisely these eight fields. Do not append an
  // undefined ninth value: JSON.stringify would turn it into null and invalidate
  // every pre-category baseline. An explicit empty category list is meaningful.
  const fields:unknown[]=[i.term,i.meaningVi,i.course,i.unit,i.image,i.acceptedAnswers,i.ipaUk,i.ipaUs];
  if(i.categories!==undefined)fields.push(i.categories);
  return JSON.stringify(fields);
}
function safeImage(value: unknown): string { if (typeof value!=='string') return ''; if (/^(https?:\/\/|\/images\/|data:image\/(png|jpeg|webp);base64,)/i.test(value)) return value; return ''; }
function requiredText(value: unknown,field: string): string { if (typeof value!=='string' || !value.trim() || value.length>500) throw new Error(`Trường ${field} không hợp lệ.`); return value.trim(); }
export function parseImport(input: unknown, existing: VocabularyItem[] = []): { items: VocabularyItem[]; added: number; updated: number; skipped: number } {
  if (!input || typeof input!=='object') throw new Error('Gói JSON không hợp lệ.');
  const object = input as Record<string,unknown>;
  const manifest = object.manifest as Record<string,unknown> | undefined;
  if (manifest && manifest.schema_version!==1 && manifest.schema_version!=='1.0') throw new Error('Phiên bản schema chưa được hỗ trợ.');
  if(manifest)requiredText(manifest.source_document_id,'source_document_id');
  const rows = Array.isArray(input) ? input : object.vocabulary ?? object.items;
  if (!Array.isArray(rows) || rows.length>5000) throw new Error('Cần mảng vocabulary, tối đa 5000 mục.');
  const seen=new Set<string>(); const imported: VocabularyItem[]=[]; let added=0,updated=0,skipped=0;
  for (const raw of rows) {
    if (!raw || typeof raw!=='object') throw new Error('Mục từ không hợp lệ.');
    const r=raw as Record<string,unknown>;
    if(r.archived!==undefined&&typeof r.archived!=='boolean')throw new Error('archived phải là giá trị boolean.');
    if(r.review_status && r.review_status!=='approved'){skipped++;continue;}
    const sourceDocumentId = String(manifest?.source_document_id ?? r.sourceDocumentId ?? 'manual');
    const externalId=requiredText(r.external_id ?? r.externalId ?? r.id,'external_id');
    const identity=`${sourceDocumentId}:${externalId}`;
    const id=manifest?identity:String(r.id??identity);
    if (seen.has(identity)) throw new Error(`Trùng định danh: ${externalId}`); seen.add(identity);
    const aliases=r.accepted_answers ?? r.acceptedAnswers ?? [];
    if (!Array.isArray(aliases) || aliases.length>20 || aliases.some(a=>typeof a!=='string'||!a.trim()||a.length>500)) throw new Error('accepted_answers phải là danh sách chuỗi không rỗng, tối đa 20.');
    const old=existing.find(i=>(i.id===id && (!i.sourceDocumentId||i.sourceDocumentId===sourceDocumentId)) || (i.externalId===externalId && i.sourceDocumentId===sourceDocumentId));
    const item: VocabularyItem={id:old?.id ?? (existing.some(i=>i.id===id)?identity:id),externalId,sourceDocumentId,term:requiredText(r.term,'term'),meaningVi:requiredText(r.meaning_vi ?? r.meaningVi,'meaning_vi'),course:requiredText(r.course ?? 'Bộ từ nhập','course'),unit:requiredText(r.unit ?? 'Unit 1','unit'),image:safeImage(r.image_ref ?? r.image),acceptedAnswers:[...new Set((aliases as string[]).map(normalizeAnswer))],ipaUk:String(r.ipa_uk ?? r.ipaUk ?? ''),ipaUs:String(r.ipa_us ?? r.ipaUs ?? ''),source:String(r.source ?? 'Nội dung nhập — phụ huynh cần kiểm tra'),sourcePage:Number(r.source_page ?? r.sourcePage)||undefined,revision:old?.revision ?? (Number(r.revision)||1),archived:Boolean(r.archived)};
    if(r.categories!==undefined){if(!Array.isArray(r.categories)||r.categories.length>30||r.categories.some(c=>typeof c!=='string'||!c.trim()||c.length>80))throw Error('Categories must be nonempty category IDs.');item.categories=[...new Set((r.categories as string[]).map(c=>c.trim()))];}
    item.audioUk=typeof r.audioUk==='string'&&/^https?:\/\//i.test(r.audioUk)?r.audioUk:undefined;item.audioUs=typeof r.audioUs==='string'&&/^https?:\/\//i.test(r.audioUs)?r.audioUs:undefined;
    if(!manifest&&r.parentEdited)item.parentEdited=true;
    item.importBaseline=(!manifest&&typeof r.importBaseline==='string')?r.importBaseline:contentSignature(item);
    if(old?.parentEdited||(old?.importBaseline&&contentSignature(old)!==old.importBaseline))throw new Error(`Xung đột: “${old.term}” đã được phụ huynh sửa. Hãy giữ bản hiện tại hoặc tạo mục mới.`);
    if (old && JSON.stringify({...old,revision:1})===JSON.stringify({...item,revision:1})) skipped++; else if(old) { updated++;item.revision=(old.revision??1)+1; } else added++;
    imported.push(item);
  }
  return {items:[...existing.filter(i=>!imported.some(n=>n.id===i.id)),...imported],added,updated,skipped};
}
export function selectStudyItems(items: VocabularyItem[],progress: Progress,learnerId: string,limit=8,now=new Date().toISOString()): VocabularyItem[] {
  const count=Math.max(0,Math.trunc(limit));if(!count)return [];
  const available=items.filter(i=>!i.archived);
  const due:VocabularyItem[]=[],weak:VocabularyItem[]=[],fresh:VocabularyItem[]=[],later:VocabularyItem[]=[];
  for(const item of available){
    const states=(['recognition','spelling'] as Skill[]).map(skill=>progress.states[progressKey(learnerId,item.id,skill)]).filter(Boolean);
    if(!states.length)fresh.push(item);
    else if(states.some(s=>Date.parse(s.dueAt)<=Date.parse(now)))due.push(item);
    else if(states.some(s=>s.recentResults.some(r=>!r)||s.incorrect>s.correct))weak.push(item);
    else later.push(item);
  }
  const chosen:VocabularyItem[]=[];const seen=new Set<string>();
  const take=(group:VocabularyItem[],n:number)=>{for(const item of group){if(n<=0||chosen.length>=count)break;if(!seen.has(item.id)){chosen.push(item);seen.add(item.id);n--;}}};
  take(due,Math.ceil(count*.6));take(weak,Math.floor(count*.25));take(fresh,Math.max(1,Math.floor(count*.15)));
  for(const group of [due,weak,fresh,later])take(group,count-chosen.length);
  return chosen;
}
export function selectMatchingItems(items:VocabularyItem[],limit=6):VocabularyItem[]{
  const selected:VocabularyItem[]=[];const answers=new Set<string>();const images=new Set<string>();
  for(const item of items){
    if(selected.length>=limit)break;
    if(item.archived||!item.image||!item.image.trim()||images.has(item.image))continue;
    const labels=[item.term,...item.acceptedAnswers].map(normalizeAnswer).filter(Boolean);
    if(labels.some(label=>answers.has(label)))continue;
    selected.push(item);images.add(item.image);labels.forEach(label=>answers.add(label));
  }
  return selected;
}
