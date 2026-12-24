'use client';

import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './sanity/schemas';
import { editorialStructure } from './sanity/structure';

// The same editorial Studio is mounted inside the authenticated HaGeez admin.
// The standalone Sanity deployment keeps its root path via the workflow env.
export default defineConfig({
  name: 'default',
  title: 'Ethiopian Orthodox Heritage CMS',
  basePath: process.env.NEXT_PUBLIC_SANITY_STUDIO_BASE_PATH || '/admin/blog',
  projectId: '4w98p92h',
  dataset: 'production',
  plugins: [structureTool({ structure: editorialStructure }), visionTool()],
  schema: {
    types: schemaTypes,
  },
});
