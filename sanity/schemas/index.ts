import type { SchemaTypeDefinition } from 'sanity';
import post from './post';
import author from './author';
import postCategory from './postCategory';
import { richTextBody, richTextBlockTypes } from './blocks/richTextBody';

export const schemaTypes: SchemaTypeDefinition[] = [
  post,
  postCategory,
  author,
  richTextBody,
  ...richTextBlockTypes,
];
