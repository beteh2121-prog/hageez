import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './sanity/schemas';
import { editorialStructure } from './sanity/structure';

// Keep Studio on its separate Sanity hosting deployment. Do not embed the
// Studio framework in the Cloudflare Worker; it exceeds the Worker size limit.
// The project ID is explicit to prevent accidental cross-project deployment.
export default defineConfig({
  name: 'default',
  title: 'Ethiopian Orthodox Heritage CMS',
  projectId: '4w98p92h',
  dataset: 'production',
  plugins: [structureTool({ structure: editorialStructure }), visionTool()],
  schema: {
    types: schemaTypes,
  },
});
