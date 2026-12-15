import { GraphQLError } from 'graphql';
import { fetchNeoFeed } from './meshClient';
import { toNearEarthObjectFeed } from './neoMapper';
import { NearEarthObjectFeed, NeoArgs } from './types';

export const getNearEarthObjects = async (
  _: any,
  args: NeoArgs,
  context: any
): Promise<NearEarthObjectFeed> => {
  context.logger.info('getNearEarthObjects', { detail: 'Enter resolver' });

  let raw;
  try {
    raw = await fetchNeoFeed(args.startDate, args.endDate);
  } catch (error: any) {
    context.logger.error('getNearEarthObjects', { detail: error?.message ?? String(error) });
    throw new GraphQLError('Unable to fetch near earth objects in getNearEarthObjects resolver');
  }

  const feed = toNearEarthObjectFeed(raw);
  context.logger.info('getNearEarthObjects', { detail: `Returning ${feed.objects.length} objects` });
  return feed;
};