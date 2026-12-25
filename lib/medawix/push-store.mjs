import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import {empty} from './push.mjs';
// سجل خاص واحد محدود الحجم. القراءة من المصدر والكتابة بشرط التطابق تمنع ضياع إلغاء متزامن.
const path='medawix/push/registry-v1.json';
export async function update(fn,storage={get,put}) {
  for(let i=0;i<4;i++){
    const blob=await storage.get(path,{access:'private',useCache:false});
    const state=blob?await new Response(blob.stream).json():empty();
    const before=JSON.stringify(state);
    const result=fn(state);
    const data=JSON.stringify(state);
    if(before===data)return result;
    try{
      await storage.put(path,data,{access:'private',addRandomSuffix:false,contentType:'application/json',
        allowOverwrite:!!blob,...(blob?{ifMatch:blob.blob.etag}:{})});
      return result;
    }catch(e){if(!(e instanceof BlobPreconditionFailedError) && (blob || i>0))throw e;}
  }
  throw Error('busy');
}
