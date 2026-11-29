// Community photos are separate from editorial media so adding one never publishes a draft.
async function withCommunityPhotos(strapi,rows) {
  if(!rows.length)return rows;
  const uploads=await strapi.db.query('api::member-upload.member-upload').findMany({
    where:{publicationDocumentId:{$in:rows.map(row=>row.documentId)}},
    select:['publicationDocumentId'],populate:{file:true,owner:{select:['firstName','lastName']}},
    orderBy:[{createdAt:'asc'},{id:'asc'}],
  });
  const photos=new Map();
  for(const upload of uploads) {
    if(!upload.file)continue;
    const addedBy=[upload.owner?.firstName,upload.owner?.lastName].filter(Boolean).join(' ').trim()||'un membre';
    if(!photos.has(upload.publicationDocumentId))photos.set(upload.publicationDocumentId,[]);
    photos.get(upload.publicationDocumentId).push({...upload.file,addedBy});
  }
  return rows.map(row=>{
    const editorial=row.photos||[];const ids=new Set(editorial.map(file=>file.id));
    const community=photos.get(row.documentId)||[];const credits=new Map(community.map(file=>[file.id,file.addedBy]));
    const merged=[...editorial.map(file=>credits.has(file.id)?{...file,addedBy:credits.get(file.id)}:file),...community.filter(file=>!ids.has(file.id))];
    const positions=new Map((Array.isArray(row.photoOrder)?row.photoOrder:[]).map((id,index)=>[id,index]));
    // Deleted photos are ignored; new photos retain their natural order at the end.
    merged.sort((a,b)=>(positions.get(a.id)??Infinity)-(positions.get(b.id)??Infinity));
    return {...row,photos:merged};
  });
}
function canReorderPhotos(user,row) {
  return require('./member-roles').canContribute(user)&&
    (user.role.type==='member_admin'||row.memberAuthor?.id===user.id);
}
async function reorderPhotos(strapi,ctx,user) {
  const {ids,previousIds,rotations=[],...extra}=ctx.request.body||{};
  const valid=value=>Array.isArray(value)&&value.length<=10000&&value.every(id=>Number.isSafeInteger(id)&&id>0)&&new Set(value).size===value.length;
  if(Object.keys(extra).length||!valid(ids)||!valid(previousIds))ctx.throw(400,'Ordre des photos invalide.');
  const angles=[0,90,180,270];
  if(!Array.isArray(rotations)||rotations.length>ids.length||!valid(rotations.map(change=>change?.id))||
    rotations.some(change=>!angles.includes(change.from)||!angles.includes(change.to))){
    ctx.throw(400,'Rotation de photo invalide.');
  }
  const uid='api::publication.publication';
  const documents=strapi.documents(uid);
  const initial=await documents.findFirst({status:'published',filters:{slug:ctx.params.slug},populate:{memberAuthor:{fields:['id']}}});
  if(!initial)ctx.throw(404,'Publication introuvable.');
  if(!canReorderPhotos(user,initial))ctx.throw(403,'Seuls l’auteur de la publication et les administrateurs peuvent ordonner ses photos.');
  await strapi.db.transaction(async({trx})=>{
    const {tableName,attributes}=strapi.db.metadata.get(uid);
    await trx(tableName).where({[attributes.documentId.columnName]:initial.documentId}).forUpdate();
    const row=await documents.findOne({documentId:initial.documentId,status:'published',populate:{photos:true,memberAuthor:{fields:['id']}}});
    if(!row)ctx.throw(404,'Publication introuvable.');
    if(!canReorderPhotos(user,row))ctx.throw(403,'Vous ne pouvez plus ordonner ces photos.');
    const [current]=await withCommunityPhotos(strapi,[row]);
    const currentIds=current.photos.map(photo=>photo.id);
    if(JSON.stringify(previousIds)!==JSON.stringify(currentIds))ctx.throw(409,'Les photos ont changé. Rechargez la publication avant de les réordonner.');
    const allowed=new Set(currentIds);
    if(ids.length!==currentIds.length||ids.some(id=>!allowed.has(id)))ctx.throw(400,'Conservez toutes les photos de cette publication dans le nouvel ordre.');
    const videos=new Set(current.photos.filter(file=>file.mime?.startsWith('video/')).map(file=>file.id));
    for(const {id,from} of rotations){
      if(!allowed.has(id))ctx.throw(400,'Cette photo ne fait pas partie de la publication.');
      if(videos.has(id))ctx.throw(400,'La rotation est réservée aux photos.');
      if((row.photoRotations?.[id]||0)!==from)ctx.throw(409,'L’orientation de cette photo a changé. Rechargez la publication.');
    }
    const query=strapi.db.query(uid);
    const where={documentId:row.documentId};
    if(ids.some((id,index)=>id!==currentIds[index]))await query.updateMany({where,data:{photoOrder:ids}});
    if(rotations.length){
      // Patch each version independently so draft-only photos keep their orientation.
      const versions=await query.findMany({where,select:['id','photoRotations']});
      for(const version of versions){
        const photoRotations={...version.photoRotations};
        for(const {id,to} of rotations){
          if(to)photoRotations[id]=to;
          else delete photoRotations[id];
        }
        await query.update({where:{id:version.id},data:{photoRotations}});
      }
    }
  });
  ctx.body={ids};
}
module.exports={withCommunityPhotos,canReorderPhotos,reorderPhotos};
