import {
  AssignDealersResultDtoSchema,
  DealerDetailDtoSchema,
  DealerFacetsDtoSchema,
  DealerFileUploadDtoSchema,
  DealerFileUrlDtoSchema,
  DealerImportDtoSchema,
  DealerImportPreviewDtoSchema,
  DealerPortalMeDtoSchema,
  DealerTeamMemberDtoSchema,
  PaginatedDealersSchema,
  UndoDealerImportResultDtoSchema,
  type AddDealerLinkBody,
  type AssignDealersBody,
  type CreateDealerBody,
  type CreateDealerFileBody,
  type CreateDealerTeamMemberBody,
  type DealerDetailDto,
  type DealerFilterQuery,
  type ImportDealersBody,
  type ListDealersQuery,
  type LogDealerContactBody,
  type UpdateDealerBody,
  type UpdateDealerTeamMemberBody,
} from '@sellox/contracts';
import { z } from 'zod';
import type { AdminApiClient } from './apiClient';

const BASE = '/v1/admin/dealers';

type Query = Record<string, string | number | boolean | undefined>;

/** Every dealer portal call. Errors are `AdminApiHttpError`, as for the rest of the console. */
export function createDealersApi(client: AdminApiClient) {
  const call = <S extends z.ZodTypeAny>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    schema: S,
    options: { readonly body?: unknown; readonly query?: Query } = {},
  ): Promise<z.output<S>> =>
    client.requestJson({
      method,
      path: `${BASE}${path}`,
      ...options,
      parse: (raw) =>
        z.object({ data: z.unknown() }).transform(({ data }) => schema.parse(data) as z.output<S>).parse(raw),
    });

  return {
    me: () => call('GET', '/me', DealerPortalMeDtoSchema),

    list: (query: Omit<ListDealersQuery, 'callbackDue' | 'includeMapFinds'> & Partial<DealerFilterQuery>) =>
      client.requestJson({
        method: 'GET',
        path: BASE,
        query: query as Query,
        parse: (raw) => PaginatedDealersSchema.parse(raw),
      }),
    facets: (query: DealerFilterQuery) =>
      call('GET', '/facets', DealerFacetsDtoSchema, { query: query as Query }),
    get: (id: string): Promise<DealerDetailDto> => call('GET', `/${id}`, DealerDetailDtoSchema),
    create: (body: CreateDealerBody) => call('POST', '', DealerDetailDtoSchema, { body }),
    update: (id: string, body: UpdateDealerBody) =>
      call('PATCH', `/${id}`, DealerDetailDtoSchema, { body }),
    logContact: (id: string, body: LogDealerContactBody) =>
      call('POST', `/${id}/contacts`, DealerDetailDtoSchema, { body }),
    assign: (body: AssignDealersBody) =>
      call('POST', '/assign', AssignDealersResultDtoSchema, { body }),

    createFile: (id: string, body: CreateDealerFileBody) =>
      call('POST', `/${id}/files`, DealerFileUploadDtoSchema, { body }),
    completeFile: (id: string, fileId: string) =>
      call('POST', `/${id}/files/${fileId}/complete`, DealerDetailDtoSchema),
    addLink: (id: string, body: AddDealerLinkBody) =>
      call('POST', `/${id}/links`, DealerDetailDtoSchema, { body }),
    fileUrl: (id: string, fileId: string) =>
      call('GET', `/${id}/files/${fileId}/url`, DealerFileUrlDtoSchema),
    removeFile: (id: string, fileId: string) =>
      call('DELETE', `/${id}/files/${fileId}`, DealerDetailDtoSchema),

    previewImport: (body: ImportDealersBody) =>
      call('POST', '/imports/preview', DealerImportPreviewDtoSchema, { body }),
    runImport: (body: ImportDealersBody) =>
      call('POST', '/imports', DealerImportDtoSchema, { body }),
    listImports: () => call('GET', '/imports', z.array(DealerImportDtoSchema)),
    undoImport: (id: string) =>
      call('POST', `/imports/${id}/undo`, UndoDealerImportResultDtoSchema),

    team: () => call('GET', '/team', z.array(DealerTeamMemberDtoSchema)),
    addTeamMember: (body: CreateDealerTeamMemberBody) =>
      call('POST', '/team', DealerTeamMemberDtoSchema, { body }),
    updateTeamMember: (id: string, body: UpdateDealerTeamMemberBody) =>
      call('PATCH', `/team/${id}`, DealerTeamMemberDtoSchema, { body }),
  };
}

export type DealersApi = ReturnType<typeof createDealersApi>;
