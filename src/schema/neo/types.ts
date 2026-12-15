// Types exposed on our GraphQL schema (mirror neo.graphql).
export type NearEarthObject = {
  id: string;
  name: string;
  isPotentiallyHazardousAsteroid: boolean;
  estimatedDiameterMinKm?: number;
  estimatedDiameterMaxKm?: number;
  closeApproachDate?: string;
  relativeVelocityKph?: string;
  missDistanceKm?: string;
};

export type NearEarthObjectFeed = {
  elementCount: number;
  objects: NearEarthObject[];
};

export type NeoArgs = {
  startDate: string;
  endDate: string;
};

// Raw NASA shapes (mirror mesh/nasa-neo-feed.schema.json). Mesh returns
// near_earth_objects as JSON because its keys are dates, so we type it here.
export type NasaNeoObject = {
  id: string;
  name: string;
  is_potentially_hazardous_asteroid: boolean;
  estimated_diameter?: {
    kilometers?: {
      estimated_diameter_min?: number;
      estimated_diameter_max?: number;
    };
  };
  close_approach_data?: Array<{
    close_approach_date?: string;
    relative_velocity?: { kilometers_per_hour?: string };
    miss_distance?: { kilometers?: string };
  }>;
};

export type NasaNeoFeed = {
  element_count?: number | null;
  near_earth_objects?: Record<string, NasaNeoObject[]> | null;
};