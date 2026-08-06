'use client';

/**
 * page.tsx
 * ---------------------------------------------------------------------------
 * Single-page composition. Owns the one piece of cross-cutting UI state — the
 * catering modal — and wires it to every entry point (nav, scroll overlay,
 * menu summary, catering cards, footer).
 * ---------------------------------------------------------------------------
 */

import { useCallback, useState } from 'react';
import Navbar from '@/components/Navbar';
import ScrollCanvas from '@/components/ScrollCanvas';
import ScrollOverlays from '@/components/ScrollOverlays';
import MenuSection from '@/components/MenuSection';
import RouteMap from '@/components/RouteMap';
import CateringModal from '@/components/CateringModal';
import Footer from '@/components/Footer';

export default function Home() {
  const [cateringOpen, setCateringOpen] = useState(false);
  const [preselectedPackage, setPreselectedPackage] = useState<string | undefined>();

  const openCatering = useCallback((packageId?: string) => {
    setPreselectedPackage(packageId);
    setCateringOpen(true);
  }, []);

  const closeCatering = useCallback(() => setCateringOpen(false), []);

  return (
    <main id="top" className="relative">
      {/* Fixed video/canvas world, z-index -10 */}
      <ScrollCanvas />

      {/* Fixed glass navigation */}
      <Navbar onOpenCatering={() => openCatering()} />

      {/* 400vh scroll-bound narrative */}
      <ScrollOverlays onOpenCatering={() => openCatering()} />

      {/* Opaque content below the world */}
      <MenuSection onOpenCatering={() => openCatering()} />

      {/* Animated Bay Area route — the van's day, 9 AM SF to 6 PM San José */}
      <RouteMap />

      <Footer onOpenCatering={openCatering} />

      <CateringModal
        open={cateringOpen}
        onClose={closeCatering}
        initialPackageId={preselectedPackage}
      />
    </main>
  );
}
