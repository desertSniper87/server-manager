export type ConnectionType = 'network' | 'dependency' | 'data_flow';
export type Protocol = 'tcp' | 'udp' | 'http' | 'https';

export interface Connection {
  id: number;
  sourceServerId: number;
  targetServerId: number;
  connectionType?: ConnectionType;
  port?: number;
  protocol?: Protocol;
  description?: string;
  createdAt: Date;
}

export interface CreateConnectionRequest {
  sourceServerId: number;
  targetServerId: number;
  connectionType?: ConnectionType;
  port?: number;
  protocol?: Protocol;
  description?: string;
}

export interface UpdateConnectionRequest {
  connectionType?: ConnectionType;
  port?: number;
  protocol?: Protocol;
  description?: string;
}

export interface ConnectionWithServers extends Connection {
  sourceServer: {
    id: number;
    name: string;
    stack: string;
  };
  targetServer: {
    id: number;
    name: string;
    stack: string;
  };
}