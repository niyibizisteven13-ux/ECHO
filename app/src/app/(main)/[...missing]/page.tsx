import { notFound } from 'next/navigation';

/** Any address Echo doesn't know opens Echo's own "Page not found", inside the app with its tabs. */
export default function Missing() { notFound(); }
