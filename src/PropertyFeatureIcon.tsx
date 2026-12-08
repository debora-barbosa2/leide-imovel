import type { ReactNode } from 'react'

export type PropertyFeatureIconName = 'area' | 'bedrooms' | 'bathrooms' | 'parking'

const paths: Record<PropertyFeatureIconName, ReactNode> = {
  area: (
    <>
      <path d="M4 9V5a1 1 0 0 1 1-1h4" />
      <path d="M15 4h4a1 1 0 0 1 1 1v4" />
      <path d="M20 15v4a1 1 0 0 1-1 1h-4" />
      <path d="M9 20H5a1 1 0 0 1-1-1v-4" />
      <path d="M4 4l5 5M20 4l-5 5M20 20l-5-5M4 20l5-5" />
    </>
  ),
  bedrooms: (
    <>
      <path d="M3 18v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6" />
      <path d="M3 18h18" />
      <path d="M5 10V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" />
      <path d="M7 10V8h4v2M13 10V8h4v2" />
    </>
  ),
  bathrooms: (
    <>
      <path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2Z" />
      <path d="M6 12V6a3 3 0 0 1 6 0" />
      <path d="M7 19l-1 2M17 19l1 2" />
    </>
  ),
  parking: (
    <>
      <path d="M5 16l1.5-6A2 2 0 0 1 8.4 8.5h7.2a2 2 0 0 1 1.9 1.5L19 16" />
      <path d="M4 16h16v4h-2.5M4 20h2.5" />
      <path d="M7 16v4M17 16v4" />
      <circle cx="7.5" cy="13.5" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="16.5" cy="13.5" r="0.6" fill="currentColor" stroke="none" />
    </>
  ),
}

export default function PropertyFeatureIcon({ name }: { name: PropertyFeatureIconName }) {
  return (
    <svg
      className="property-feature-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  )
}
