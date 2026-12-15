import { parse } from 'graphql';
import { executorWithHeaders } from '../executor';
import feedFixture from '../fixtures/nasaNeoFeed.json';

// Mock the generated Mesh SDK so tests never call the real NASA API.
const mockGetNeoFeed = jest.fn();

jest.mock('../../.mesh', () => ({
  getMeshSDK: () => ({ GetNeoFeed: mockGetNeoFeed }),
}));

const executor = executorWithHeaders({ client: 'test-client' });

const query = `
  query NearEarthObjects($startDate: String!, $endDate: String!) {
    nearEarthObjects(startDate: $startDate, endDate: $endDate) {
      elementCount
      objects {
        id
        name
        isPotentiallyHazardousAsteroid
        estimatedDiameterMinKm
        estimatedDiameterMaxKm
        closeApproachDate
        relativeVelocityKph
        missDistanceKm
      }
    }
  }
`;

const variables = {
  startDate: '2015-09-07',
  endDate: '2015-09-08'
};

describe('nearEarthObjects', () => {
  beforeEach(() => mockGetNeoFeed.mockReset());

  test('Calls the Mesh SDK with the query args', async () => {
    mockGetNeoFeed.mockResolvedValue({
      getNeoFeed: feedFixture
    });

    await executor({ document: parse(query), variables });

    expect(mockGetNeoFeed).toHaveBeenCalledWith({
      startDate: '2015-09-07',
      endDate: '2015-09-08'
    });
  });

  test('Flattens objects across all dates and maps fields', async () => {
    mockGetNeoFeed.mockResolvedValue({
      getNeoFeed: feedFixture
    });

    const result: any = await executor({
      document: parse(query),
      variables
    });

    expect(result.errors).toBeUndefined();
    expect(result.data.nearEarthObjects.elementCount).toBe(3);

    expect(result.data.nearEarthObjects.objects).toEqual([
      {
        id: '123',
        name: 'Asteroid1',
        isPotentiallyHazardousAsteroid: true,
        estimatedDiameterMinKm: 0.1,
        estimatedDiameterMaxKm: 0.5,
        closeApproachDate: '2015-09-07',
        relativeVelocityKph: '50000',
        missDistanceKm: '7000000',
      },
      {
        id: '456',
        name: 'Asteroid2',
        isPotentiallyHazardousAsteroid: false,
        estimatedDiameterMinKm: 0.2,
        estimatedDiameterMaxKm: 0.6,
        closeApproachDate: '2015-09-08',
        relativeVelocityKph: '60000',
        missDistanceKm: '8000000',
      },
      {
        id: '789',
        name: 'Asteroid3',
        isPotentiallyHazardousAsteroid: false,
        estimatedDiameterMinKm: null,
        estimatedDiameterMaxKm: null,
        closeApproachDate: null,
        relativeVelocityKph: null,
        missDistanceKm: null,
      },
    ]);

    expect(result.metadata.requestId).toBeDefined();
  });

  test('Does not expose raw NASA fields', async () => {
    const badQuery = `query { nearEarthObjects(startDate: "a", endDate: "b") { objects { nasa_jpl_url } } }`;

    const result: any = await executor({
      document: parse(badQuery)
    });

    expect(result.errors[0].message).toContain(
      'Cannot query field "nasa_jpl_url"'
    );

    expect(mockGetNeoFeed).not.toHaveBeenCalled();
  });

  test('Returns an empty list when NASA has no objects', async () => {
    mockGetNeoFeed.mockResolvedValue({
      getNeoFeed: {
        element_count: 0,
        near_earth_objects: {}
      }
    });

    const result: any = await executor({
      document: parse(query),
      variables
    });

    expect(result.data.nearEarthObjects).toEqual({
      elementCount: 0,
      objects: []
    });
  });

  test('Returns a friendly error when the Mesh call fails', async () => {
    mockGetNeoFeed.mockRejectedValue(
      new Error('HTTP Error: 429 Too Many Requests')
    );

    const result: any = await executor({
      document: parse(query),
      variables
    });

    expect(result.errors[0].message).toBe(
      'Unable to fetch near earth objects in getNearEarthObjects resolver'
    );

    expect(result.data.nearEarthObjects).toBeNull();
  });
});