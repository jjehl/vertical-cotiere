export interface AlbumPhoto {
  kind?: 'video';
  id: number;
  legacyId?: number;
  title: string;
  src: string;
  thumb: string;
  srcset?: string;
  width: number;
  height: number;
  rotation?: number;
  addedBy?: string;
}
export interface PhotoRotationChange {
  id: number;
  from: number;
  to: number;
}
export const isSideways = (degrees = 0) => degrees === 90 || degrees === 270;
export interface AlbumSummary {
  slug: string;
  title: string;
  description: string;
  cover: string;
  coverRotation?: number;
  coverIsVideo?: boolean;
  count: number;
  sourceId: string;
  parentId?: string;
}
export function mediaCountLabel(photos:number,videos=0){
  return [photos && `${photos} photo${photos>1?'s':''}`,videos && `${videos} vidéo${videos>1?'s':''}`].filter(Boolean).join(' · ');
}
export interface PhotoAlbum {
  slug: string;
  title: string;
  description: string;
  photos: AlbumPhoto[];
}
