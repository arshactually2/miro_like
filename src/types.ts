export interface Variable {
  id: string;
  name: string;
  dependencies: string[];
  x: number;
  y: number;
  level: number;
  type?: string;
  category?: 'inputs' | 'constants' | 'database' | 'tree';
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

export interface Category {
  name: 'inputs' | 'constants' | 'database';
  variables: Variable[];
  x: number;
  y: number;
  width: number;
  height: number;
}