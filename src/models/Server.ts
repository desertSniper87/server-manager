export type ServerType = 'physical' | 'virtual' | 'container';
export type ServerStatus = 'active' | 'inactive' | 'maintenance';
export type StackEnvironment = 'prod' | 'staging' | 'test';

export interface Server {
  id: number;
  name: string;
  hostname?: string;
  ipAddress?: string;
  operatingSystem?: string;
  serverType?: ServerType;
  stack: StackEnvironment;
  description?: string;
  status: ServerStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateServerRequest {
  name: string;
  hostname?: string;
  ipAddress?: string;
  operatingSystem?: string;
  serverType?: ServerType;
  stack: StackEnvironment;
  description?: string;
  status?: ServerStatus;
}

export interface UpdateServerRequest {
  name?: string;
  hostname?: string;
  ipAddress?: string;
  operatingSystem?: string;
  serverType?: ServerType;
  stack?: StackEnvironment;
  description?: string;
  status?: ServerStatus;
}

export interface ServerSearchParams {
  search?: string;
  stack?: StackEnvironment;
  status?: ServerStatus;
  serverType?: ServerType;
  sortBy?: keyof Server;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}