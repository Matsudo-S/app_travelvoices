'use client'

import GoogleMapSection from './GoogleMapSection'
import LocationForm from './LocationForm'
import RouteList from './RouteList'
import { useEffect, useState } from 'react'
import { useLocations } from './hooks/useLocations'
import type { Location, RouteSegment, SegmentDuration } from './types'
import styles from '../../create-post.module.css'

interface RouteMapSectionProps {
  onChange?: (locations: Location[], segments: RouteSegment[], durations: SegmentDuration[]) => void
}

export default function RouteMapSection({ onChange }: RouteMapSectionProps) {
  const [durations, setDurations] = useState<SegmentDuration[]>([])
  const {
    locations,
    selectedLocation,
    setSelectedLocation,
    addLocation,
    deleteLocation,
    reorderLocations,
    routeSegments,
    confirmRoute,
    isRouteConfirmed,
    updateRouteSegment,
  } = useLocations()

  useEffect(() => {
    onChange?.(locations, routeSegments, durations)
    // onChangeは親でuseCallback安定化されている前提
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations, routeSegments, durations])

  return (
    <section className={styles.routeSection}>
      <div className={styles.routeSectionHeader}>
        <h2 className={styles.routeSectionTitle}>訪問履歴（行ったスポット）</h2>
        <p className={styles.routeSectionSubtitle}>
          行った場所を登録すると、記事のスポットと地図にそのまま反映されます。移動時間は目安で、下の欄で修正できます。
        </p>
      </div>

      <div className={styles.routeSectionContent}>
        <div className={styles.routeMainColumn}>
          <div className={styles.routeCard}>
            <div className={styles.routeCardHeader}>マップ</div>
            <GoogleMapSection
              locations={locations}
              selectedLocation={selectedLocation}
              onLocationSelect={setSelectedLocation}
              routeSegments={routeSegments}
              isRouteConfirmed={isRouteConfirmed}
              onSegmentDurationsChange={setDurations}
            />
          </div>

          <div className={styles.routeCard}>
            <div className={styles.routeCardHeader}>新しい場所を追加</div>
            <LocationForm onAddLocation={addLocation} />
          </div>
        </div>

        <aside className={styles.routeSideColumn}>
          <div className={styles.routeCard}>
            <div className={styles.routeCardHeader}>訪問履歴 ({locations.length}件)</div>
            <RouteList
              locations={locations}
              selectedLocation={selectedLocation}
              onLocationSelect={setSelectedLocation}
              onDeleteLocation={deleteLocation}
              onReorderLocations={reorderLocations}
              onConfirmRoute={confirmRoute}
              isRouteConfirmed={isRouteConfirmed}
              routeSegments={routeSegments}
              onUpdateRouteSegment={updateRouteSegment}
            />
          </div>
        </aside>
      </div>
    </section>
  )
}

