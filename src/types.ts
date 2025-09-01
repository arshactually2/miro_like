export interface Variable {
  id: string;
  name: string;
  dependencies: string[];
  x: number;
  y: number;
  level: number;
  type?: string;
}

export interface Connection {
  from: string;
  to: string;
  type?: string;
}

export interface ViewBox {
  x: number;
  y: number;
  scale: number;
}