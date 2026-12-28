export type { EntityId } from '@shared/enums';
import type { Construction as SharedConstruction } from '@shared/entities';

/** Works and purchases of a hotel: written by the game, read through the API. */
export type Construction = Omit<SharedConstruction, 'createdAt' | 'updatedAt'> & {
  createdAt: Date;
  updatedAt: Date;
};
