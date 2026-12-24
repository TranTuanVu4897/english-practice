import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { applyAttempt, completeSession, emptyProgress, parseImport, type Learner, type VocabularyItem, type Progress, type Attempt, type GameMode } from './domain';
export interface Workspace { learners:Learner[];items:VocabularyItem[];progress:Progress; }
export function validateWorkspace(input: unknown): Workspace {
  if(!input||typeof input!=='object')throw Error('Bản sao không hợp lệ.');
  const data=input as Workspace;
  if(!Array.isArray(data.learners)||!data.learners.length||data.learners.length>30)throw Error('Danh sách hồ sơ không hợp lệ.');
  const ids=new Set<string>();
  const learners=data.learners.map(l=>{if(!l||typeof l.id!=='string'||!l.id||l.id.length>200||ids.has(l.id)||typeof l.name!=='string'||!l.name.trim()||l.name.length>40||!['en-GB','en-US'].includes(l.accent))throw Error('Hồ sơ không hợp lệ.');ids.add(l.id);return {id:l.id,name:l.name,avatar:typeof l.avatar==='string'?l.avatar.slice(0,10):'🐻',accent:l.accent};});
  const items=parseImport({items:data.items}).items;const itemIds=new Set(items.map(i=>i.id));
  if(!data.progress||!Array.isArray(data.progress.attempts)||data.progress.attempts.length>100000)throw Error('Lịch sử không hợp lệ.');
  let progress=emptyProgress();
  const modes:GameMode[]=['flashcard','spelling','matching','builder','memory','listening','bingo','sorting','hunt'];
  for(const a of data.progress.attempts){
    if(!a||!ids.has(a.learnerId)||!itemIds.has(a.itemId)||typeof a.eventId!=='string'||!a.eventId||typeof a.sessionId!=='string'||!a.sessionId||!['recognition','spelling'].includes(a.skill)||typeof a.correct!=='boolean'||typeof a.assisted!=='boolean'||typeof a.firstTry!=='boolean'||!Number.isFinite(Date.parse(a.at)))throw Error('Lượt học không hợp lệ.');
    if((a.gameMode!==undefined&&!modes.includes(a.gameMode))||(a.responseMode!==undefined&&(typeof a.responseMode!=='string'||!a.responseMode.trim()||a.responseMode.length>80))||(a.choiceCount!==undefined&&(!Number.isInteger(a.choiceCount)||a.choiceCount<0||a.choiceCount>1000))||(a.practice!==undefined&&typeof a.practice!=='boolean')||(a.inferred!==undefined&&typeof a.inferred!=='boolean'))throw Error('Thông tin trò chơi không hợp lệ.');
    progress=applyAttempt(progress,{...a});
  }
  if(data.progress.completedSessions!==undefined){
    if(!Array.isArray(data.progress.completedSessions)||data.progress.completedSessions.length>100000)throw Error('Lịch sử hoàn thành không hợp lệ.');
    progress={...progress,completedSessions:[]};
    for(const session of data.progress.completedSessions){
      if(!session||!ids.has(session.learnerId)||typeof session.sessionId!=='string'||!session.sessionId.trim()||session.sessionId.length>200||!modes.includes(session.mode)||typeof session.at!=='string'||!Number.isFinite(Date.parse(session.at)))throw Error('Buổi học hoàn thành không hợp lệ.');
      progress=completeSession(progress,{sessionId:session.sessionId,learnerId:session.learnerId,mode:session.mode,at:session.at});
    }
  }
  return {learners,items,progress};
}
const url=import.meta.env.VITE_SUPABASE_URL;const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloud: SupabaseClient|null=url&&key?createClient(url,key):null;
// Cloud access is a parent-only workspace in this first milestone. Learner device pairing follows separately.
export async function loadCloud():Promise<Workspace|null>{if(!cloud)return null;const{data,error}=await cloud.from('parent_workspaces').select('data').single();if(error&&error.code!=='PGRST116')throw error;return data?.data?validateWorkspace(data.data):null;}
export async function saveCloud(data:Workspace):Promise<void>{if(!cloud)throw Error('Chưa cấu hình Supabase.');const{data:auth,error:authError}=await cloud.auth.getUser();if(authError||!auth.user)throw Error('Vui lòng đăng nhập phụ huynh.');const{error}=await cloud.from('parent_workspaces').upsert({owner_id:auth.user.id,data,updated_at:new Date().toISOString()},{onConflict:'owner_id'});if(error)throw error;}
