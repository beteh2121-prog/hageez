import { defineCliConfig } from 'sanity/cli';

// HaGeez editorial Studio belongs to the KDP_POD web Sanity project.
// Pin both the project and its hosted Studio hostname so CI never waits
// for an interactive hostname prompt.
export default defineCliConfig({
  api: {
    projectId: '4w98p92h',
    dataset: 'production',
  },
  studioHost: 'hageez-kdp-pod',
});
