import type { H3Event } from 'h3';
import { resolveMediaUrl } from './media-url.ts';
interface CmsFile { id:number; name:string; mime:string; storageUrl:string }

export async function proxyCmsFile(event:H3Event, id:string, thumbnail=false) {
  if(!/^\d+$/.test(id)) throw createError({statusCode:404,statusMessage:'Fichier introuvable'});
  const config=useRuntimeConfig();
  let file:CmsFile;
  try { file=await $fetch<CmsFile>(`${config.cmsUrl}/api/site-files/${id}`,{query:thumbnail?{variant:'thumbnail'}:{},timeout:10000}); }
  catch { throw createError({statusCode:404,statusMessage:'Fichier introuvable'}); }
  let mediaUrl: string;
  try { mediaUrl=resolveMediaUrl(file.storageUrl, config.cmsUrl, config.mediaPublicBaseUrl, config.mediaInternalBaseUrl); }
  catch { throw createError({statusCode:502,statusMessage:'Adresse de fichier invalide'}); }
  const headers:Record<string,string>={};
  for(const name of ['range','if-range','if-none-match','if-modified-since']){
    const value=getHeader(event,name);if(value)headers[name]=value;
  }
  // Always verify publication access before revalidating a browser's cached file.
  // Limit the wait for storage headers. Video playback may stream for much longer.
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),30000);
  let response:Response;
  try { response=await fetch(mediaUrl,{redirect:'error',method:event.method==='HEAD'?'HEAD':'GET',headers,signal:controller.signal}); }
  finally { clearTimeout(timer); }
  if(!response.ok&&response.status!==304&&response.status!==416)throw createError({statusCode:response.status===404?404:502,statusMessage:'Fichier indisponible'});
  setResponseStatus(event,response.status);
  for(const header of ['content-type','content-length','content-range','accept-ranges','etag','last-modified']) {
    const value=response.headers.get(header);if(value)setHeader(event,header,value);
  }
  setHeader(event,'Cache-Control','no-cache');
  setHeader(event,'Content-Disposition',`inline; filename*=UTF-8''${encodeURIComponent(file.name)}`);
  if(response.status===304)return '';
  return response.body?sendStream(event,response.body):'';
}
