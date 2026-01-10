export interface Station {
  id: number;
  x: number;
  y: number;
  transportTypes: BoardTransportType[];
}

export interface Connection {
  from: number;
  to: number;
  transportType: BoardTransportType;
}

export type BoardTransportType = "taxi" | "bus" | "underground" | "water";

export interface BoardGraph {
  stations: Map<number, Station>;
  connections: Map<number, Connection[]>;
  adjacencyList: Map<number, Map<BoardTransportType, number[]>>;
}

export interface MoveValidation {
  isValid: boolean;
  reason?: string;
  availableTransportTypes?: BoardTransportType[];
}
