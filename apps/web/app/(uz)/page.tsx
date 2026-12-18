import { Site } from '../../components/Site';
import { siteServices } from '../../components/data';

export const dynamic = 'force-dynamic';

export default async function Page() {
  return <Site locale="uz" services={await siteServices('uz')} />;
}
