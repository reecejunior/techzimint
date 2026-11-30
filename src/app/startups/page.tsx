import type { Metadata } from 'next';
import StartupDirectory from '@/components/StartupDirectory';

export const metadata: Metadata = { title: 'Startups' };

/**
 * The startup directory: search, filter and sort the whole approved set. It
 * used to be the home page; home is now the knowledge hub for founders.
 */
export default function StartupsPage() {
  return (
    <StartupDirectory
      title="Startups"
      description="Zimbabwean and African products, and what their founders are shipping."
      sortSelectId="startups-sort"
    />
  );
}
