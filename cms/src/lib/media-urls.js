let mediaIndex;
async function getMediaIndex(strapi) {
  if(!mediaIndex)mediaIndex=await strapi.store({type:'core',name:'vertical-admin',key:'media-v1'}).get()||{photos:{},assets:{}};
  return mediaIndex;
}
const mediaUrl = file => file?'/media/'+file.id:'';
function originalDimensions(file, preview) {
  // Some imported JPEGs store their dimensions before EXIF rotation.
  const rotated = (file.width > file.height && preview.width < preview.height) ||
    (file.width < file.height && preview.width > preview.height);
  return rotated ? {width:file.height, height:file.width} : file;
}
function thumbnailFormat(file) {
  if (!(file?.width > 0 && file.height > 0)) return undefined;
  let best;
  for (const [name, format] of Object.entries(file.formats || {})) {
    // The historical thumbnail can already contain a watermark.
    if (name === 'thumbnail' || !format?.url || !(format.width > 0 && format.height > 0)) continue;
    const original = originalDimensions(file, format);
    // Preserve the full composition. Resizing can round either dimension by one pixel.
    const ratio = original.height / original.width;
    if (Math.abs(format.height - format.width * ratio) > Math.max(1, ratio)) continue;
    // A gallery tile can reach 340 × 210 CSS pixels. Reserve two pixels per CSS pixel.
    if (format.width < Math.min(680, original.width) || format.height < Math.min(420, original.height)) continue;
    if (format.width < original.width && (!best || format.width < best.width)) best = format;
  }
  return best;
}
function imageSrcset(file) {
  const preview = thumbnailFormat(file);
  if (!preview) return undefined;
  const {width} = originalDimensions(file, preview);
  const url = mediaUrl(file);
  return `${url}?variant=thumbnail ${preview.width}w, ${url} ${width}w`;
}
const mediaDto = file => file?{id:file.id,name:file.name,url:mediaUrl(file),mime:file.mime,width:file.width,height:file.height}:null;
const documentDto = row => ({title:row.title,slug:row.slug,category:row.category,description:row.description,format:row.file?.ext?.slice(1).toUpperCase(),url:'/document-files/'+row.slug});
const imagePosition = file => {
  const point=file?.focalPoint;
  return point&&Number.isFinite(point.x)&&Number.isFinite(point.y)?`${Math.max(0,Math.min(100,point.x))}% ${Math.max(0,Math.min(100,point.y))}%`:'50% 50%';
};
module.exports={getMediaIndex,mediaUrl,mediaDto,documentDto,imagePosition,thumbnailFormat,imageSrcset};
