import { emit } from './bus';
import { deletePhoto, loadPhoto, savePhoto } from './media';

/** Profile picture (square) and cover (3:1), kept on this phone until photo storage is connected. */
export const PIC = { photo: { id: 'me:photo', w: 320, h: 320 }, banner: { id: 'me:banner', w: 1500, h: 500 } } as const;
export type PicKind = keyof typeof PIC;

export const loadPic = (k: PicKind) => loadPhoto(PIC[k].id);
export function savePic(k: PicKind, dataUrl: string | null): boolean {
  const ok = dataUrl ? savePhoto(PIC[k].id, dataUrl) : (deletePhoto(PIC[k].id), true);
  emit();
  return ok;
}
