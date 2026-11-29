export const albumFileTypes='image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,.mp4,.webm';
export const albumUploadHelp='Photos JPEG, PNG, WebP ou AVIF (20 Mo chacune) et vidéos MP4 ou WebM (50 Mo chacune). Jusqu’à 30 fichiers par envoi, 25 Mo pour les photos seules ou 50 Mo avec une vidéo.';

export function albumUploadError(files:File[],existing=0){
  if(files.length+existing>30)return 'Sélectionnez au maximum 30 fichiers.';
  let total=0,hasVideo=false;
  for(const file of files){
    const video=['video/mp4','video/webm'].includes(file.type)||/\.(mp4|webm)$/i.test(file.name);
    if(file.size>(video?50:20)*1024*1024)return video?'Une vidéo ne doit pas dépasser 50 Mo.':'Une photo ne doit pas dépasser 20 Mo.';
    hasVideo ||= video;
    total+=file.size;
  }
  if(total>(hasVideo?50:25)*1024*1024)return hasVideo?'50 Mo maximum par envoi avec vidéo.':'25 Mo de photos maximum par envoi.';
  return '';
}
