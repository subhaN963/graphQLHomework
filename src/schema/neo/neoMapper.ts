import { NasaNeoFeed, NasaNeoObject, NearEarthObject, NearEarthObjectFeed } from './types';

// Picks only the fields we expose and renames them to camelCase.
export const toNearEarthObject = (raw: NasaNeoObject): NearEarthObject => {
  const km = raw.estimated_diameter?.kilometers;
  const approach = raw.close_approach_data?.[0];

  return {
    id: raw.id,
    name: raw.name,
    isPotentiallyHazardousAsteroid: raw.is_potentially_hazardous_asteroid,
    estimatedDiameterMinKm: km?.estimated_diameter_min,
    estimatedDiameterMaxKm: km?.estimated_diameter_max,
    closeApproachDate: approach?.close_approach_date,
    relativeVelocityKph: approach?.relative_velocity?.kilometers_per_hour,
    missDistanceKm: approach?.miss_distance?.kilometers,
  };
};

// NASA groups objects by date ({ "2015-09-07": [...], "2015-09-08": [...] });
// we return one flat list across all dates, sorted by date.
export const toNearEarthObjectFeed = (raw: NasaNeoFeed): NearEarthObjectFeed => {
  const byDate = raw.near_earth_objects ?? {};
  const objects = Object.keys(byDate)
    .sort()
    .flatMap((date) => byDate[date])
    .map(toNearEarthObject);

  return {
    elementCount: raw.element_count ?? objects.length,
    objects,
  };
};