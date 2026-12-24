import { NextStudio } from 'next-sanity/studio';
import config from '../../../../../sanity.config';

export const dynamic = 'force-static';

export { metadata, viewport } from 'next-sanity/studio';

export default function BlogStudioToolPage() {
  return (
    <div className="h-[calc(100vh-3rem)] min-h-[640px] overflow-hidden">
      <NextStudio config={config} />
    </div>
  );
}
