import { parse } from 'graphql';
import { executor, executorWithHeaders } from '../executor';

// Usernames used in these tests.
const EXISTING_USER = 'jack'; // exists in data/addresses.json
const BLOCKED_USER = 'sneaky'; // must never be created by strata

describe('Client header validation', () => {
  const query = `query { address(username: "${EXISTING_USER}") { street } }`;

  test('Rejects missing client header', async () => {
    const result: any = await executor({
      document: parse(query)
    });

    expect(result.errors[0].message).toBe(
      'Missing required header: client'
    );
  });

  test('Allows queries for strata client', async () => {
    const strataExec = executorWithHeaders({
      client: 'strata'
    });

    const result: any = await strataExec({
      document: parse(query)
    });

    expect(result.errors).toBeUndefined();
    expect(result.data.address.street).toBe('123 Street St.');
  });

  test('Rejects mutations for strata client', async () => {
    const strataExec = executorWithHeaders({
      client: 'strata'
    });

    const mutation = `mutation {
      createAddress(username: "x", address: {
        street: "1",
        city: "c",
        state: "s",
        zipcode: "z"
      }) {
        street
      }
    }`;

    const result: any = await strataExec({
      document: parse(mutation)
    });

    expect(result.errors[0].message).toBe(
      'Client strata is not allowed to perform mutations'
    );
  });

  describe('Documents with multiple operations', () => {
    const multiOpDocument = `
      query GetExistingUser {
        address(username: "${EXISTING_USER}") {
          street
        }
      }

      mutation SneakyCreate {
        createAddress(username: "${BLOCKED_USER}", address: {
          street: "1", city: "c", state: "s", zipcode: "z"
        }) {
          street
        }
      }
    `;

    test('Rejects strata mutation even when a query comes first', async () => {
      const strataExec = executorWithHeaders({
        client: 'strata'
      });

      const result: any = await strataExec({
        document: parse(multiOpDocument),
        operationName: 'SneakyCreate',
      });

      expect(result.errors[0].message).toBe(
        'Client strata is not allowed to perform mutations'
      );

      // Prove nothing was saved
      // (no file backup/restore: Jest runs test files in parallel).
      const lookup: any = await executorWithHeaders({
        client: 'test-client'
      })({
        document: parse(
          `query { address(username: "${BLOCKED_USER}") { street } }`
        ),
      });

      expect(lookup.errors[0].message).toBe(
        'No address found in getAddress resolver'
      );
    });

    test('Allows strata to run the query from the same document', async () => {
      const strataExec = executorWithHeaders({
        client: 'strata'
      });

      const result: any = await strataExec({
        document: parse(multiOpDocument),
        operationName: 'GetExistingUser',
      });

      expect(result.errors).toBeUndefined();
      expect(result.data.address.street).toBe('123 Street St.');
    });
  });
});