import { defineCliConfig } from 'sanity/cli';

// HaGeez editorial Studio belongs to the KDP_POD web Sanity project.
// Keep the deployment target explicit so a stale GitHub secret cannot
// silently deploy this Studio into a different Sanity project.
export default defineCliConfig({
  api: {
    projectId: '4w98p92h',
    dataset: 'production',
  },
});
