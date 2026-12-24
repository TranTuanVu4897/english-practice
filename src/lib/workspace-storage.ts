import type { Workspace } from './cloud';

export const legacyStorageKey = 'little-english-demo-v1';
export interface WorkspaceAdapter {
  read(): Promise<Workspace | null>;
  write(workspace: Workspace): Promise<void>;
}
interface LegacyStorage {getItem(key:string):string|null;removeItem(key:string):void;}
export interface LoadedWorkspace {workspace:Workspace;warning?:string;}
function validWorkspace(value:unknown):value is Workspace {
  if(!value||typeof value!=='object')return false;
  const data=value as Workspace;
  return Array.isArray(data.learners)&&data.learners.length>0&&Array.isArray(data.items)&&
    Boolean(data.progress?.states)&&Array.isArray(data.progress?.attempts);
}

export function createWorkspacePersistence(options:{adapter:WorkspaceAdapter;legacyStorage?:LegacyStorage}){
  let tail:Promise<void>=Promise.resolve();
  const save=(workspace:Workspace):Promise<void>=>{
    const snapshot=structuredClone(workspace);
    const task=tail.catch(()=>undefined).then(()=>options.adapter.write(snapshot));
    tail=task;return task;
  };
  async function load(fallback:()=>Workspace):Promise<LoadedWorkspace>{
    // A read failure must not be mistaken for an empty database and overwritten.
    const stored=await options.adapter.read();
    if(stored!==null){if(!validWorkspace(stored))throw Error('Dữ liệu thiết bị chưa hợp lệ. Chưa có thay đổi nào được ghi.');return {workspace:stored};}
    let legacy:string|null=null;
    try{legacy=options.legacyStorage?.getItem(legacyStorageKey)??null;}catch{/* A restricted localStorage need not prevent IndexedDB use. */}
    if(legacy){
      let parsed:unknown;try{parsed=JSON.parse(legacy);}catch{throw Error('Dữ liệu cũ không đọc được. Chưa xóa hoặc ghi đè dữ liệu cũ.');}
      if(!validWorkspace(parsed))throw Error('Dữ liệu cũ không hợp lệ. Chưa xóa hoặc ghi đè dữ liệu cũ.');
      try{await save(parsed);}catch{return {workspace:parsed,warning:'Chưa chuyển được dữ liệu cũ sang bộ nhớ mới. Bản cũ vẫn được giữ nguyên.'};}
      try{options.legacyStorage?.removeItem(legacyStorageKey);}catch{/* Durable copy already committed; retaining legacy is harmless. */}
      return {workspace:parsed};
    }
    return {workspace:fallback()};
  }
  return {load,save};
}

const databaseName='little-english-workspace';
const storeName='workspaces';
function openDatabase():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    if(typeof indexedDB==='undefined'){reject(Error('Trình duyệt chưa hỗ trợ bộ nhớ IndexedDB.'));return;}
    const request=indexedDB.open(databaseName,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(storeName))request.result.createObjectStore(storeName);};
    request.onerror=()=>reject(request.error??Error('Không mở được bộ nhớ thiết bị.'));
    request.onblocked=()=>reject(Error('Bộ nhớ đang được dùng ở tab khác. Hãy đóng tab cũ rồi thử lại.'));
    request.onsuccess=()=>resolve(request.result);
  });
}
export const indexedWorkspaceAdapter:WorkspaceAdapter={
  async read(){
    const db=await openDatabase();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,'readonly');const request=tx.objectStore(storeName).get('active');let value:unknown=null;
      request.onsuccess=()=>{value=request.result;};
      tx.oncomplete=()=>{db.close();if(value===undefined||value===null){resolve(null);return;}const record=value as {version?:number;workspace?:Workspace};if(record.version!==1||!record.workspace){reject(Error('Phiên bản dữ liệu thiết bị chưa được hỗ trợ.'));return;}resolve(record.workspace);};
      tx.onabort=tx.onerror=()=>{db.close();reject(tx.error??Error('Không đọc được bộ nhớ thiết bị.'));};
    });
  },
  async write(workspace){
    const db=await openDatabase();
    return new Promise<void>((resolve,reject)=>{
      const tx=db.transaction(storeName,'readwrite');
      tx.objectStore(storeName).put({version:1,workspace},'active');
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onabort=tx.onerror=()=>{db.close();reject(tx.error??Error('Không lưu được dữ liệu. Bộ nhớ thiết bị có thể đã đầy.'));};
    });
  }
};
