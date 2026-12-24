import { describe, expect, it, vi } from 'vitest';
import { createWorkspacePersistence, legacyStorageKey, type WorkspaceAdapter } from '../src/lib/workspace-storage';
import type { Workspace } from '../src/lib/cloud';

const workspace=(name='one'):Workspace=>({learners:[{id:name,name,avatar:'x',accent:'en-GB'}],items:[],progress:{states:{},attempts:[]}});
const deferred=()=>{let resolve!:()=>void;const promise=new Promise<void>(r=>{resolve=r;});return {promise,resolve};};

describe('durable workspace storage',()=>{
 it('prefers the committed workspace over a legacy copy',async()=>{
  const stored=workspace('stored');const legacy={getItem:vi.fn(()=>JSON.stringify(workspace('legacy'))),removeItem:vi.fn()};
  const persistence=createWorkspacePersistence({adapter:{read:async()=>stored,write:vi.fn()},legacyStorage:legacy});
  expect((await persistence.load(()=>workspace('new'))).workspace).toEqual(stored);expect(legacy.getItem).not.toHaveBeenCalled();
 });
 it('does not overwrite a database after a read failure',async()=>{
  const write=vi.fn();const fallback=vi.fn(()=>workspace());
  const persistence=createWorkspacePersistence({adapter:{read:async()=>{throw Error('read failed');},write}});
  await expect(persistence.load(fallback)).rejects.toThrow('read failed');expect(write).not.toHaveBeenCalled();expect(fallback).not.toHaveBeenCalled();
 });
 it('rejects malformed stored content without falling back to empty data',async()=>{
  const write=vi.fn();const persistence=createWorkspacePersistence({adapter:{read:async()=>({items:[]} as unknown as Workspace),write}});
  await expect(persistence.load(()=>workspace())).rejects.toThrow();expect(write).not.toHaveBeenCalled();
 });
 it('waits for a successful migration commit before removing legacy storage',async()=>{
  const gate=deferred();const removeItem=vi.fn();const old=workspace('old');
  const adapter:WorkspaceAdapter={read:async()=>null,write:vi.fn(async()=>gate.promise)};
  const persistence=createWorkspacePersistence({adapter,legacyStorage:{getItem:()=>JSON.stringify(old),removeItem}});
  const loading=persistence.load(()=>workspace('new'));await vi.waitFor(()=>expect(adapter.write).toHaveBeenCalledOnce());
  expect(removeItem).not.toHaveBeenCalled();gate.resolve();expect((await loading).workspace).toEqual(old);expect(removeItem).toHaveBeenCalledWith(legacyStorageKey);
 });
 it('retains the legacy copy and reports a migration failure',async()=>{
  const old=workspace('old');const removeItem=vi.fn();
  const persistence=createWorkspacePersistence({adapter:{read:async()=>null,write:async()=>{throw Error('quota');}},legacyStorage:{getItem:()=>JSON.stringify(old),removeItem}});
  const result=await persistence.load(()=>workspace('new'));expect(result.workspace).toEqual(old);expect(result.warning).toBeTruthy();expect(removeItem).not.toHaveBeenCalled();
 });
 it('does not replace invalid legacy JSON',async()=>{
  const write=vi.fn();const removeItem=vi.fn();
  const persistence=createWorkspacePersistence({adapter:{read:async()=>null,write},legacyStorage:{getItem:()=>'{bad',removeItem}});
  await expect(persistence.load(()=>workspace())).rejects.toThrow();expect(write).not.toHaveBeenCalled();expect(removeItem).not.toHaveBeenCalled();
 });
 it('rejects invalid legacy workspace shape before committing',async()=>{
  const write=vi.fn();const persistence=createWorkspacePersistence({adapter:{read:async()=>null,write},legacyStorage:{getItem:()=>'{"learners":[]}',removeItem:vi.fn()}});
  await expect(persistence.load(()=>workspace())).rejects.toThrow();expect(write).not.toHaveBeenCalled();
 });
 it('allows a fresh workspace when localStorage is restricted',async()=>{
  const fresh=workspace('fresh');const write=vi.fn();
  const persistence=createWorkspacePersistence({adapter:{read:async()=>null,write},legacyStorage:{getItem:()=>{throw Error('denied');},removeItem:vi.fn()}});
  expect((await persistence.load(()=>fresh)).workspace).toEqual(fresh);expect(write).not.toHaveBeenCalled();
 });
 it('serializes rapid writes so older data cannot commit after the newest state',async()=>{
  const gate=deferred();const completed:string[]=[];let calls=0;
  const adapter:WorkspaceAdapter={read:async()=>null,write:async value=>{if(calls++===0)await gate.promise;completed.push(value.learners[0].id);}};
  const persistence=createWorkspacePersistence({adapter});const first=persistence.save(workspace('first'));const second=persistence.save(workspace('second'));
  await vi.waitFor(()=>expect(calls).toBe(1));expect(completed).toEqual([]);gate.resolve();await Promise.all([first,second]);expect(completed).toEqual(['first','second']);
 });
 it('captures a snapshot rather than retaining mutable workspace references',async()=>{
  const gate=deferred();const written:Workspace[]=[];
  const adapter:WorkspaceAdapter={read:async()=>null,write:async value=>{await gate.promise;written.push(value);}};
  const persistence=createWorkspacePersistence({adapter});const original=workspace('original');const saving=persistence.save(original);
  original.learners[0].name='mutated';gate.resolve();await saving;expect(written[0].learners[0].name).toBe('original');
 });
 it('propagates write failures while allowing a later save to succeed',async()=>{
  let calls=0;const written:string[]=[];
  const persistence=createWorkspacePersistence({adapter:{read:async()=>null,write:async value=>{if(calls++===0)throw Error('first failed');written.push(value.learners[0].id);}}});
  const first=persistence.save(workspace('first'));const second=persistence.save(workspace('second'));
  await expect(first).rejects.toThrow('first failed');await second;expect(written).toEqual(['second']);
 });
 it('routes large imported image payloads through the durable adapter',async()=>{
  const data=workspace();data.items=[{id:'large',term:'photo',meaningVi:'hình',course:'c',unit:'u',image:'data:image/jpeg;base64,'+'A'.repeat(6_000_000),acceptedAnswers:[],ipaUk:'',ipaUs:''}];
  const write=vi.fn(async()=>{});const persistence=createWorkspacePersistence({adapter:{read:async()=>null,write}});
  await persistence.save(data);expect(write.mock.calls[0][0].items[0].image.length).toBeGreaterThan(6_000_000);
 });
});
