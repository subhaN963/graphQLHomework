import type { Plugin } from '@envelop/core';
import { getOperationAST } from 'graphql';
import { GraphQLError } from 'graphql/error';
import { v4 as uuid } from 'uuid';
import { ContextType } from '../types';

export const buildHeaders = (): Plugin<ContextType> => {
  return {
    onExecute({ args, extendContext }) {

      const request = (args.contextValue as any).request;
      const client = request?.headers?.get('client');

      if(!client){
        throw new GraphQLError('Missing required header: client');
      }
      // The operation that will actually run (a document can hold several; operationName picks one).
      const operation = getOperationAST(args.document, args.operationName);
      if(client === 'strata' && operation?.operation === 'mutation'){
        throw new GraphQLError('Client strata is not allowed to perform mutations');
      }

      const requestId = uuid();
      extendContext({ requestId, client });
    },
  };
};