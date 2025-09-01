import React from 'react';
import { Variable } from '../types';

interface VariableNodeProps {
  variable: Variable;
  isDirectDependency: boolean;
  isIndirectDependency: boolean;
  isDirectChild: boolean;
  isIndirectChild: boolean;
  onHover: (variableId: string | null) => void;
  onClick: (variableId: string) => void;
}

export const VariableNode: React.FC<VariableNodeProps> = ({ 
  variable, 
  isDirectDependency,
  isIndirectDependency,
  isDirectChild,
  isIndirectChild,
  onHover,
  onClick
}) => {
  const getNodeColor = () => {
    if (isDirectDependency) return '#ef4444'; // red-500 (bright red)
    if (isIndirectDependency) return '#22c55e'; // green-500 (bright green)
    if (isDirectChild) return '#eab308'; // yellow-500 (bright yellow)
    if (isIndirectChild) return '#ec4899'; // pink-500 (light pink)
    return '#4b5563'; // gray-600
  };

  const getBorderColor = () => {
    if (isDirectDependency) return '#f87171'; // red-400
    if (isIndirectDependency) return '#4ade80'; // green-400 (lighter green border)
    if (isDirectChild) return '#fbbf24'; // yellow-400 (lighter yellow border)
    if (isIndirectChild) return '#f472b6'; // pink-400 (lighter pink border)
    return '#9ca3af'; // gray-400
  };


  return (
    <g
      onMouseEnter={() => onHover(variable.id)}
      onMouseLeave={() => onHover(null)}
      onClick={() => onClick(variable.id)}
      className="cursor-pointer transition-all duration-300"
    >
      <defs>
        <filter id={`shadow-${variable.id}`}>
          <feDropShadow dx="2" dy="2" stdDeviation="3" floodOpacity="0.3"/>
        </filter>
        {(isDirectDependency || isIndirectDependency || isDirectChild || isIndirectChild) && (
          <filter id={`glow-${variable.id}`}>
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        )}
      </defs>
      
      <rect
        x={variable.x - 120}
        y={variable.y - 30}
        width="240"
        height="60"
        rx="30"
        ry="30"
        fill={getNodeColor()}
        stroke={getBorderColor()}
        strokeWidth="2"
        className="transition-all duration-300"
        style={{
          filter: (isDirectDependency || isIndirectDependency || isDirectChild || isIndirectChild) ? `url(#glow-${variable.id}) url(#shadow-${variable.id})` : `url(#shadow-${variable.id})`
        }}
      />
      
      <text
        x={variable.x}
        y={variable.y - 5}
        textAnchor="middle"
        className="fill-white text-sm font-semibold pointer-events-none"
        style={{ fontSize: '13px' }}
      >
        {variable.name.replace('var', '')}
      </text>
      
      <text
        x={variable.x}
        y={variable.y + 12}
        textAnchor="middle"
        className="fill-white text-xs opacity-80 pointer-events-none"
        style={{ fontSize: '10px' }}
      >
        Level {variable.level}
      </text>
    </g>
  );
};